-- Editable legal content for the admin panel's "Legal" tab.
--
--   company_info             one row: legal name, address, phone, email shown in
--                            the footer, contact page and legal pages.
--   legal_documents          one row per document and language (privacy/terms × en/ar).
--                            If a row is missing, the site shows the text bundled
--                            in src/i18n/locales/<lang>/legal.json.
--   legal_document_versions  every saved version (filled by a trigger), so you can
--                            see and restore what the terms said on a given date.
--
-- Everyone can read the company info and documents; only admins
-- (public.is_admin) can change them. Version history is admin-only.

-- ---------------------------------------------------------------------------
-- company_info (single row)
-- ---------------------------------------------------------------------------
create table if not exists public.company_info (
  id boolean primary key default true check (id),   -- guarantees a single row
  legal_name text not null,
  address text not null default '',                 -- one line per address line
  show_address boolean not null default true,
  phone text not null default '',
  email text not null default '',
  office_en text not null default '',
  office_ar text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- ---------------------------------------------------------------------------
-- legal_documents
-- ---------------------------------------------------------------------------
create table if not exists public.legal_documents (
  slug text not null check (slug in ('privacy', 'terms')),
  lang text not null check (lang in ('en', 'ar')),
  title text not null check (char_length(title) between 1 and 200),
  content text not null check (char_length(content) <= 200000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (slug, lang)
);

create table if not exists public.legal_document_versions (
  id bigint generated always as identity primary key,
  slug text not null,
  lang text not null,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create index if not exists legal_document_versions_doc_idx
  on public.legal_document_versions (slug, lang, created_at desc);

-- ---------------------------------------------------------------------------
-- Triggers: stamp updated_at / updated_by, and record every saved version
-- ---------------------------------------------------------------------------
create or replace function public.legal_stamp_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

drop trigger if exists company_info_stamp on public.company_info;
create trigger company_info_stamp
  before insert or update on public.company_info
  for each row execute function public.legal_stamp_update();

drop trigger if exists legal_documents_stamp on public.legal_documents;
create trigger legal_documents_stamp
  before insert or update on public.legal_documents
  for each row execute function public.legal_stamp_update();

-- security definer so the history row is written even though admins
-- have no insert policy on the history table (it stays append-only).
create or replace function public.legal_record_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.title = old.title
     and new.content = old.content then
    return new;   -- nothing changed, no new version
  end if;

  insert into public.legal_document_versions (slug, lang, title, content, created_by)
  values (new.slug, new.lang, new.title, new.content, auth.uid());
  return new;
end;
$$;

revoke all on function public.legal_record_version() from public, anon, authenticated;

drop trigger if exists legal_documents_version on public.legal_documents;
create trigger legal_documents_version
  after insert or update on public.legal_documents
  for each row execute function public.legal_record_version();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.company_info enable row level security;
alter table public.legal_documents enable row level security;
alter table public.legal_document_versions enable row level security;

drop policy if exists "Anyone can read company info" on public.company_info;
create policy "Anyone can read company info" on public.company_info
  for select to anon, authenticated using (true);

drop policy if exists "Admins can insert company info" on public.company_info;
create policy "Admins can insert company info" on public.company_info
  for insert to authenticated with check (public.is_admin(auth.uid()));

drop policy if exists "Admins can update company info" on public.company_info;
create policy "Admins can update company info" on public.company_info
  for update to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "Anyone can read legal documents" on public.legal_documents;
create policy "Anyone can read legal documents" on public.legal_documents
  for select to anon, authenticated using (true);

drop policy if exists "Admins can insert legal documents" on public.legal_documents;
create policy "Admins can insert legal documents" on public.legal_documents
  for insert to authenticated with check (public.is_admin(auth.uid()));

drop policy if exists "Admins can update legal documents" on public.legal_documents;
create policy "Admins can update legal documents" on public.legal_documents
  for update to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "Admins can delete legal documents" on public.legal_documents;
create policy "Admins can delete legal documents" on public.legal_documents
  for delete to authenticated using (public.is_admin(auth.uid()));

drop policy if exists "Admins can read legal history" on public.legal_document_versions;
create policy "Admins can read legal history" on public.legal_document_versions
  for select to authenticated using (public.is_admin(auth.uid()));

grant select on public.company_info, public.legal_documents to anon, authenticated;
grant insert, update on public.company_info to authenticated;
grant insert, update, delete on public.legal_documents to authenticated;
grant select on public.legal_document_versions to authenticated;

-- ---------------------------------------------------------------------------
-- Seed the company row (edit it afterwards from the admin panel).
-- Documents are not seeded: until an admin saves one, the site shows the
-- bundled default text.
-- ---------------------------------------------------------------------------
insert into public.company_info (legal_name, address, show_address, phone, email, office_en, office_ar)
values ('Khedemtak, LLC', '', false, '+16507403416', 'support@khedemtak.com', '', '')
on conflict (id) do nothing;
