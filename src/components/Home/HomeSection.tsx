import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  description?: string;
  /** Optional "see all" link. */
  href?: string;
  className?: string;
  children: React.ReactNode;
}

/** Shared header + container for the home page rows. */
const HomeSection = ({ title, description, href, className, children }: Props) => {
  const { t } = useTranslation("home");
  return (
    <section className={cn("mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8", className)}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2 className="text-xl font-bold md:text-2xl">{title}</h2>
          {description && (
            <p className="text-sm text-muted-foreground md:text-base">{description}</p>
          )}
        </div>
        {href && (
          <Link
            to={href}
            className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary-ink hover:underline"
          >
            {t("see_all")}
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
};

export default HomeSection;
