import { Users, Briefcase, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import StatCard from "./components/StatCard";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsSectionProps {
  serviceProvidersCount: number;
  publishedServicesCount: number;
  isLoading: boolean;
}

const StatsSection = ({
  serviceProvidersCount,
  publishedServicesCount,
  isLoading,
}: StatsSectionProps) => {
  const { t } = useTranslation("home");

  // Show an encouraging note while the platform is still small
  const showEncouragingMessage =
    !isLoading && serviceProvidersCount < 10 && publishedServicesCount < 20;

  return (
    <section className="px-4 pb-10 pt-2 md:pb-12">
      <div className="mx-auto max-w-3xl space-y-6">
        {showEncouragingMessage && (
          <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-brand-soft p-4 text-brand-soft-foreground">
            <Sparkles className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">{t("stats.encouraging_message.title")}</p>
              <p className="text-sm opacity-90">{t("stats.encouraging_message.description")}</p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {isLoading ? (
            <>
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
            </>
          ) : (
            <>
              <StatCard icon={Users} value={serviceProvidersCount} label={t("stats.service_providers")} />
              <StatCard icon={Briefcase} value={publishedServicesCount} label={t("stats.published_services")} />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
