import { Briefcase, ChevronRight, MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { categories } from "../FindService/ServiceCategories";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

interface ServicesGridProps {
  categoriesWithServices: Array<{
    category: string;
    count: number;
  }>;
  isLoading: boolean;
}

const ServicesGrid = ({ categoriesWithServices, isLoading }: ServicesGridProps) => {
  const { t } = useTranslation("home");

  return (
    <section className="px-4 pb-12 md:pb-16">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 text-center md:mb-8">
          <h2 className="text-2xl font-bold md:text-3xl">
            {categoriesWithServices.length || isLoading
              ? t("services.title")
              : t("services.available_services")}
          </h2>
          <p className="mt-2 text-muted-foreground md:text-lg">
            {isLoading
              ? t("services.loading_services")
              : categoriesWithServices.length
                ? t("services.description")
                : t("services.no_services_starting")}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : categoriesWithServices.length === 0 ? (
          <EmptyState icon={Briefcase} title={t("services.no_services_description")} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoriesWithServices.map((service) => {
              const cat = categories.find((c) => c.value === service.category);
              const Icon = cat?.icon || MoreHorizontal;
              const displayName = cat?.label || service.category;

              return (
                <Link
                  key={service.category}
                  to={`/find-service?category=${service.category}`}
                  className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition-[box-shadow,border-color,transform] hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{t(displayName, { ns: "services" })}</p>
                    <p className="text-sm text-muted-foreground">
                      {t(service.count > 1 ? "services.service_count" : "services.service_count_single", {
                        count: service.count,
                      })}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default ServicesGrid;
