import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Building2, ExternalLink, FileText, History, RotateCcw, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Switch } from "../ui/switch";
import { Badge } from "../ui/badge";
import { Skeleton } from "../ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import LegalContent from "../LegalContent";
import {
  LEGAL_PLACEHOLDERS,
  bundledToText,
  parseLegalText,
  type BundledLegalDoc,
} from "@/lib/legalText";
import {
  legalPlaceholderValues,
  useCompanyInfo,
  useLegalDocument,
  useLegalVersions,
  useSaveCompanyInfo,
  useSaveLegalDocument,
  type CompanyInfo,
  type LegalLang,
  type LegalSlug,
} from "@/hooks/useLegalContent";

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

const formatDate = (iso: string | null | undefined, lang: string) =>
  iso ? new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "";

/* -------------------------------------------------------------------------- */
/* Company details                                                            */
/* -------------------------------------------------------------------------- */

const CompanyInfoForm = ({ info }: { info: CompanyInfo }) => {
  const { t, i18n } = useTranslation("admin");
  const save = useSaveCompanyInfo();
  const [form, setForm] = useState({
    legalName: info.legalName,
    address: info.addressLines.join("\n"),
    showAddress: info.showAddress,
    phone: info.phone,
    email: info.email,
    officeEn: info.office.en,
    officeAr: info.office.ar,
  });
  const set = (field: keyof typeof form) => (value: string | boolean) =>
    setForm((f) => ({ ...f, [field]: value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.legalName.trim()) return toast.error(t("legal.company.name_required"));
    try {
      await save.mutateAsync(form);
      toast.success(t("legal.company.saved"));
    } catch (err) {
      toast.error(t("legal.save_failed"), { description: errorMessage(err) });
    }
  };

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Building2 className="size-5 text-primary-ink" />
          {t("legal.company.title")}
        </CardTitle>
        <CardDescription className="text-start">{t("legal.company.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="legal-name">{t("legal.company.legal_name")}</Label>
              <Input
                id="legal-name"
                dir="ltr"
                value={form.legalName}
                onChange={(e) => set("legalName")(e.target.value)}
                placeholder="Khedemtak LLC"
              />
              <p className="text-xs text-muted-foreground">{t("legal.company.legal_name_hint")}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-phone">{t("legal.company.phone")}</Label>
              <Input
                id="legal-phone"
                dir="ltr"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
                placeholder="+1…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-email">{t("legal.company.email")}</Label>
              <Input
                id="legal-email"
                dir="ltr"
                type="email"
                value={form.email}
                onChange={(e) => set("email")(e.target.value)}
                placeholder="support@khedemtak.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-office-en">{t("legal.company.office_en")}</Label>
              <Input
                id="legal-office-en"
                dir="ltr"
                value={form.officeEn}
                onChange={(e) => set("officeEn")(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-office-ar">{t("legal.company.office_ar")}</Label>
              <Input
                id="legal-office-ar"
                dir="rtl"
                value={form.officeAr}
                onChange={(e) => set("officeAr")(e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="legal-address">{t("legal.company.address")}</Label>
              <Textarea
                id="legal-address"
                dir="ltr"
                rows={3}
                value={form.address}
                onChange={(e) => set("address")(e.target.value)}
                placeholder={"Street address, suite\nCity, State ZIP\nUnited States"}
              />
              <p className="text-xs text-muted-foreground">{t("legal.company.address_hint")}</p>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3 md:col-span-2">
              <div>
                <Label htmlFor="legal-show-address">{t("legal.company.show_address")}</Label>
                <p className="text-xs text-muted-foreground">{t("legal.company.show_address_hint")}</p>
              </div>
              <Switch
                id="legal-show-address"
                checked={form.showAddress}
                onCheckedChange={(v) => set("showAddress")(v)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {info.updatedAt && t("legal.last_saved", { date: formatDate(info.updatedAt, i18n.language) })}
            </p>
            <Button type="submit" disabled={save.isPending} className="gap-2">
              <Save className="size-4" />
              {save.isPending ? t("legal.saving") : t("legal.save")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

/* -------------------------------------------------------------------------- */
/* Document editor                                                            */
/* -------------------------------------------------------------------------- */

interface EditorProps {
  slug: LegalSlug;
  lang: LegalLang;
  initialTitle: string;
  initialContent: string;
  isDefault: boolean;
  savedAt: string | null;
  defaults: { title: string; content: string };
  info: CompanyInfo;
}

const DocumentEditor = ({
  slug,
  lang,
  initialTitle,
  initialContent,
  isDefault,
  savedAt,
  defaults,
  info,
}: EditorProps) => {
  const { t, i18n } = useTranslation("admin");
  const save = useSaveLegalDocument();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [historyOpen, setHistoryOpen] = useState(false);
  const versions = useLegalVersions(slug, lang, historyOpen);

  const dirty = title !== initialTitle || content !== initialContent;
  const parsed = useMemo(() => parseLegalText(content), [content]);
  const dir = lang === "ar" ? "rtl" : "ltr";

  const onSave = async () => {
    if (!title.trim() || !content.trim()) return toast.error(t("legal.documents.empty"));
    if (parsed.sections.length === 0) return toast.error(t("legal.documents.no_sections"));
    try {
      await save.mutateAsync({ slug, lang, title, content });
      toast.success(t("legal.documents.saved"));
    } catch (err) {
      toast.error(t("legal.save_failed"), { description: errorMessage(err) });
    }
  };

  const loadVersion = (v: { title: string; content: string }) => {
    setTitle(v.title);
    setContent(v.content);
    setHistoryOpen(false);
    toast.info(t("legal.documents.version_loaded"));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {isDefault ? (
          <Badge variant="secondary">{t("legal.documents.using_default")}</Badge>
        ) : (
          <Badge variant="outline">
            {t("legal.last_saved", { date: formatDate(savedAt, i18n.language) })}
          </Badge>
        )}
        {dirty && <Badge>{t("legal.documents.unsaved")}</Badge>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="legal-doc-title">{t("legal.documents.doc_title")}</Label>
        <Input id="legal-doc-title" dir={dir} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <Tabs defaultValue="edit" className="space-y-3">
        <TabsList>
          <TabsTrigger value="edit">{t("legal.documents.edit")}</TabsTrigger>
          <TabsTrigger value="preview">{t("legal.documents.preview")}</TabsTrigger>
        </TabsList>

        <TabsContent value="edit" className="space-y-3">
          <Textarea
            dir={dir}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[28rem] font-mono text-sm leading-relaxed"
            aria-label={t("legal.documents.content")}
          />
          <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{t("legal.documents.format_title")}</p>
            <p dir="ltr" className="text-start font-mono">
              ## Heading {"{#anchor}"} · - bullet · {t("legal.documents.format_blank_line")}
            </p>
            <p>
              {t("legal.documents.placeholders")}{" "}
              <span dir="ltr" className="font-mono">
                {LEGAL_PLACEHOLDERS.map((p) => `{{${p}}}`).join(" ")}
              </span>
            </p>
            {slug === "privacy" && <p>{t("legal.documents.deletion_anchor_hint")}</p>}
          </div>
        </TabsContent>

        <TabsContent value="preview">
          <div dir={dir} className="rounded-xl border bg-background p-5 sm:p-8">
            <h1 className="mb-6 text-3xl font-bold">{title}</h1>
            <LegalContent doc={parsed} values={legalPlaceholderValues(info, lang)} showContents={false} />
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" className="gap-2">
                <History className="size-4" />
                {t("legal.documents.history")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{t("legal.documents.history")}</DialogTitle>
                <DialogDescription>{t("legal.documents.history_description")}</DialogDescription>
              </DialogHeader>
              {versions.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : versions.data?.length ? (
                <ul className="divide-y">
                  {versions.data.map((v, i) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{v.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(v.created_at, i18n.language)}
                          {i === 0 && ` · ${t("legal.documents.current")}`}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => loadVersion(v)}>
                        {t("legal.documents.load")}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {t("legal.documents.no_history")}
                </p>
              )}
            </DialogContent>
          </Dialog>
          <Button
            type="button"
            variant="ghost"
            className="gap-2"
            onClick={() => {
              setTitle(defaults.title);
              setContent(defaults.content);
              toast.info(t("legal.documents.default_loaded"));
            }}
          >
            <RotateCcw className="size-4" />
            {t("legal.documents.load_default")}
          </Button>
        </div>
        <Button type="button" onClick={onSave} disabled={save.isPending || !dirty} className="gap-2">
          <Save className="size-4" />
          {save.isPending ? t("legal.saving") : t("legal.documents.publish")}
        </Button>
      </div>
    </div>
  );
};

const LegalDocumentsCard = ({ info }: { info: CompanyInfo }) => {
  const { t, i18n } = useTranslation("admin");
  const [slug, setSlug] = useState<LegalSlug>("terms");
  const [lang, setLang] = useState<LegalLang>(i18n.language === "ar" ? "ar" : "en");
  const { data: saved, isLoading } = useLegalDocument(slug, lang);

  const defaults = useMemo(() => {
    const bundled = i18n.getResourceBundle(lang, "legal")?.[slug] as BundledLegalDoc;
    return { title: bundled.title, content: bundledToText(bundled) };
  }, [i18n, lang, slug]);

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <FileText className="size-5 text-primary-ink" />
          {t("legal.documents.title")}
        </CardTitle>
        <CardDescription className="text-start">{t("legal.documents.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label>{t("legal.documents.document")}</Label>
            <Select value={slug} onValueChange={(v) => setSlug(v as LegalSlug)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="terms">{t("legal.documents.terms")}</SelectItem>
                <SelectItem value="privacy">{t("legal.documents.privacy")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("legal.documents.language")}</Label>
            <Tabs value={lang} onValueChange={(v) => setLang(v as LegalLang)}>
              <TabsList>
                <TabsTrigger value="en">English</TabsTrigger>
                <TabsTrigger value="ar">العربية</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <Button asChild variant="link" className="ms-auto gap-1 px-0">
            <Link to={`/${slug}`} target="_blank" rel="noopener noreferrer">
              {t("legal.documents.view_page")}
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("legal.documents.switch_warning")}</p>

        {isLoading ? (
          <Skeleton className="h-[32rem] w-full" />
        ) : (
          <DocumentEditor
            // Remount when the document, language or saved version changes,
            // so the editor starts from that text.
            key={`${slug}-${lang}-${saved?.updated_at ?? "default"}`}
            slug={slug}
            lang={lang}
            initialTitle={saved?.title ?? defaults.title}
            initialContent={saved?.content ?? defaults.content}
            isDefault={!saved}
            savedAt={saved?.updated_at ?? null}
            defaults={defaults}
            info={info}
          />
        )}
      </CardContent>
    </Card>
  );
};

/* -------------------------------------------------------------------------- */

const LegalManagement = () => {
  const info = useCompanyInfo();
  return (
    <div className="space-y-6">
      {/* Remount the form once the saved values arrive from the database */}
      <CompanyInfoForm key={info.updatedAt ?? "default"} info={info} />
      <LegalDocumentsCard info={info} />
    </div>
  );
};

export default LegalManagement;
