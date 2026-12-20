import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { company } from "@/config/company";
import LegalContent from "@/components/LegalContent";
import { Skeleton } from "@/components/ui/skeleton";
import { bundledToText, parseLegalText, type BundledLegalDoc } from "@/lib/legalText";
import {
  legalPlaceholderValues,
  useCompanyInfo,
  useLegalDocument,
  type LegalLang,
  type LegalSlug,
} from "@/hooks/useLegalContent";

/**
 * Privacy Policy / Terms page. Shows the text an admin saved in the
 * "Legal" admin tab, or the default text bundled with the app.
 */
const LegalPage = ({ doc }: { doc: LegalSlug }) => {
  const { t, i18n } = useTranslation("legal");
  const { hash } = useLocation();
  const lang: LegalLang = i18n.language === "ar" ? "ar" : "en";
  const info = useCompanyInfo();
  const { data: saved, isLoading } = useLegalDocument(doc, lang);

  const { title, parsed, updated } = useMemo(() => {
    if (saved) {
      return { title: saved.title, parsed: parseLegalText(saved.content), updated: saved.updated_at };
    }
    const bundled = i18n.getResourceBundle(lang, "legal")?.[doc] as BundledLegalDoc;
    return {
      title: bundled.title,
      parsed: parseLegalText(bundledToText(bundled)),
      updated: company.legalLastUpdated,
    };
  }, [saved, i18n, lang, doc]);

  const updatedLabel = new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date(updated));

  // Support links like /privacy#data-deletion once the content is on the page.
  useEffect(() => {
    if (!hash || isLoading) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" });
  }, [hash, isLoading]);

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-12">
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-40" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (
        <>
          <header className="mb-8 space-y-2 border-b pb-6">
            <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
            <p className="text-sm text-muted-foreground">{t("last_updated", { date: updatedLabel })}</p>
          </header>

          <LegalContent doc={parsed} values={legalPlaceholderValues(info, lang)} />
        </>
      )}

      {/* Contact block */}
      <footer className="mt-10 space-y-1 rounded-xl bg-muted/50 p-5 text-sm">
        <p className="font-semibold">{info.legalName}</p>
        {info.addressLine && (
          <p dir="ltr" className="text-start">
            {info.addressLine}
          </p>
        )}
        <p>
          <a href={`mailto:${info.email}`} dir="ltr" className="text-primary-ink hover:underline">
            {info.email}
          </a>
          {info.phone && (
            <>
              {" · "}
              <a href={`tel:${info.phone}`} dir="ltr" className="text-primary-ink hover:underline">
                {info.phone}
              </a>
            </>
          )}
        </p>
        <p className="pt-2 text-muted-foreground">
          <Link to={doc === "privacy" ? "/terms" : "/privacy"} className="hover:underline">
            {doc === "privacy" ? t("see_terms") : t("see_privacy")}
          </Link>
        </p>
      </footer>
    </article>
  );
};

export default LegalPage;
