import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { company as defaults } from "@/config/company";

export type LegalSlug = "privacy" | "terms";
export type LegalLang = "en" | "ar";

export interface CompanyInfo {
  legalName: string;
  /** One entry per address line, as typed in the admin panel. */
  addressLines: string[];
  showAddress: boolean;
  /** "line 1, line 2…" or null when the address is empty or hidden. */
  addressLine: string | null;
  phone: string;
  email: string;
  office: Record<LegalLang, string>;
  updatedAt: string | null;
}

export interface LegalDocumentRow {
  slug: LegalSlug;
  lang: LegalLang;
  title: string;
  content: string;
  updated_at: string;
}

export interface LegalVersionRow {
  id: number;
  title: string;
  content: string;
  created_at: string;
}

const withAddressLine = (c: Omit<CompanyInfo, "addressLine">): CompanyInfo => ({
  ...c,
  addressLine: c.showAddress && c.addressLines.length ? c.addressLines.join(", ") : null,
});

/** Used until the database answers, or if it can't be reached. */
export const fallbackCompanyInfo: CompanyInfo = withAddressLine({
  legalName: defaults.legalName,
  addressLines: [...defaults.registeredAddress],
  showAddress: defaults.registeredAddress.length > 0,
  phone: defaults.phone,
  email: defaults.email,
  office: { ...defaults.office },
  updatedAt: null,
});

/** Values for {{legalName}}, {{email}}… in the legal texts. */
export const legalPlaceholderValues = (info: CompanyInfo, lang: LegalLang): Record<string, string> => ({
  legalName: info.legalName,
  brand: defaults.brand[lang],
  email: info.email,
  phone: info.phone,
  address: info.addressLine ?? "",
  website: defaults.website,
  jurisdiction: defaults.jurisdiction,
});

const keys = {
  company: ["company-info"] as const,
  doc: (slug: LegalSlug, lang: LegalLang) => ["legal-document", slug, lang] as const,
  versions: (slug: LegalSlug, lang: LegalLang) => ["legal-document-versions", slug, lang] as const,
};

/** Company details for the footer, contact page and legal pages. */
export function useCompanyInfo(): CompanyInfo {
  const { data } = useQuery({
    queryKey: keys.company,
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<CompanyInfo> => {
      const { data, error } = await supabase.from("company_info").select("*").maybeSingle();
      if (error) throw error;
      if (!data) return fallbackCompanyInfo;
      return withAddressLine({
        legalName: data.legal_name,
        addressLines: data.address
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
        showAddress: data.show_address,
        phone: data.phone,
        email: data.email,
        office: { en: data.office_en, ar: data.office_ar },
        updatedAt: data.updated_at,
      });
    },
  });
  return data ?? fallbackCompanyInfo;
}

/** The saved document, or null when the site should use the bundled default text. */
export function useLegalDocument(slug: LegalSlug, lang: LegalLang) {
  return useQuery({
    queryKey: keys.doc(slug, lang),
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<LegalDocumentRow | null> => {
      const { data, error } = await supabase
        .from("legal_documents")
        .select("slug, lang, title, content, updated_at")
        .eq("slug", slug)
        .eq("lang", lang)
        .maybeSingle();
      if (error) throw error;
      return (data as LegalDocumentRow | null) ?? null;
    },
  });
}

/** Saved versions of a document, newest first (admins only). */
export function useLegalVersions(slug: LegalSlug, lang: LegalLang, enabled: boolean) {
  return useQuery({
    queryKey: keys.versions(slug, lang),
    enabled,
    queryFn: async (): Promise<LegalVersionRow[]> => {
      const { data, error } = await supabase
        .from("legal_document_versions")
        .select("id, title, content, created_at")
        .eq("slug", slug)
        .eq("lang", lang)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface CompanyInfoInput {
  legalName: string;
  address: string;
  showAddress: boolean;
  phone: string;
  email: string;
  officeEn: string;
  officeAr: string;
}

export function useSaveCompanyInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CompanyInfoInput) => {
      const { error } = await supabase.from("company_info").upsert({
        id: true,
        legal_name: input.legalName.trim(),
        address: input.address.trim(),
        show_address: input.showAddress,
        phone: input.phone.trim(),
        email: input.email.trim(),
        office_en: input.officeEn.trim(),
        office_ar: input.officeAr.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.company }),
  });
}

export function useSaveLegalDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (doc: { slug: LegalSlug; lang: LegalLang; title: string; content: string }) => {
      const { error } = await supabase
        .from("legal_documents")
        .upsert({ ...doc, title: doc.title.trim() }, { onConflict: "slug,lang" });
      if (error) throw error;
    },
    onSuccess: (_d, doc) => {
      queryClient.invalidateQueries({ queryKey: keys.doc(doc.slug, doc.lang) });
      queryClient.invalidateQueries({ queryKey: keys.versions(doc.slug, doc.lang) });
    },
  });
}
