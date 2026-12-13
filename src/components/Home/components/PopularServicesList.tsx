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
        <div className="-mx-4 flex flex-row items-stretch gap-3 overflow-x-auto scrollbar-hide snap-x px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-1 lg:px-1">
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
