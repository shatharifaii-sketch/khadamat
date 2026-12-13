import EnhancedServiceCard from "@/components/FindService/EnhancedServiceCard";
import { useIsMobile } from "@/hooks/use-mobile";
import { useServices } from "@/hooks/useServices";
import { cn } from "@/lib/utils";
import React from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import { Sparkles } from "lucide-react";

const PopularServicesList = () => {
  const { t } = useTranslation("home");
  const lang = localStorage.getItem("language") || "en";
  const isMobile = useIsMobile();

  const { popularServices, isPopularServicesLoading, isPopularServicesError } =
    useServices();
  return (
    <div>
      {popularServices && popularServices.length > 0 ? (
        <div
          dir={lang === "ar" ? "rtl" : "ltr"}
          className={cn(
            "flex flex-row items-stretch gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-px-5 py-5",
            lang === "ar"
              ? isMobile
                ? "px-5 gap-3"
                : "px-16"
              : isMobile
                ? "px-5 gap-3"
                : "px-16",
          )}
        >
          {popularServices.map((service) => (
            <EnhancedServiceCard
              key={service.id}
              service={service}
              className="w-72 shrink-0 snap-start"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          size="inline"
          icon={Sparkles}
          title={t("popular_services.empty")}
          className="my-5"
        />
      )}
    </div>
  );
};

export default PopularServicesList;
