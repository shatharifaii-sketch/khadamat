import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaFacebook, FaInstagram } from "react-icons/fa6";
import { Mail, MapPin, Phone } from "lucide-react";
import { useCompanyInfo } from "@/hooks/useLegalContent";

const Footer = () => {
  const { t } = useTranslation("footer");
  const year = new Date().getFullYear();
  const info = useCompanyInfo();

  const links = [
    { to: "/about", label: t("about") },
    { to: "/contact", label: t("contact") },
    { to: "/faq", label: t("faqs") },
    { to: "/privacy", label: t("privacy") },
    { to: "/terms", label: t("terms") },
  ];

  return (
    <footer className="border-t border-border bg-card px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <img src="/application_logo_cut.png" className="h-10" alt={info.legalName} />
            <p className="text-sm text-muted-foreground">{t("description")}</p>
            <div className="flex gap-3">
              <a
                href="https://www.facebook.com/profile.php?id=61578182502625"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground transition-colors hover:text-primary-ink"
                aria-label="Facebook"
              >
                <FaFacebook size={20} />
              </a>
              <a
                href="https://www.instagram.com/khedemtak/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground transition-colors hover:text-primary-ink"
                aria-label="Instagram"
              >
                <FaInstagram size={20} />
              </a>
            </div>
          </div>

          {/* Links */}
          <nav aria-label={t("links")} className="space-y-3">
            <p className="text-sm font-semibold">{t("links")}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-muted-foreground transition-colors hover:text-primary-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company details (must match the official documents) */}
          <address className="space-y-2 text-sm not-italic text-muted-foreground">
            <p className="font-semibold text-foreground">{info.legalName}</p>
            {/* Shown only when "Show address" is on in Admin → Legal */}
            {info.addressLine && (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                <span dir="ltr" className="text-start">{info.addressLine}</span>
              </p>
            )}
            <p className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" />
              <a href={`tel:${info.phone}`} dir="ltr" className="hover:text-primary-ink">
                {info.phone}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-4 shrink-0" />
              <a href={`mailto:${info.email}`} dir="ltr" className="hover:text-primary-ink">
                {info.email}
              </a>
            </p>
          </address>
        </div>

        <div className="flex flex-col gap-1 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          <span>{t("rights", { year, name: info.legalName })}</span>
          <span>{t("operated_by", { brand: t("brand"), name: info.legalName })}</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
