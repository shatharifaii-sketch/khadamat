import { Suspense } from "react";
import ErrorBoundary from "../ErrorBoundary";
import PopularServicesList from "./components/PopularServicesList";
import ServiceCardSkeleton from "../FindService/ServiceCardSkeleton";
import HomeSection from "./HomeSection";
import { useTranslation } from "react-i18next";

const PopularServicesWrapper = () => {
  const { t } = useTranslation("home");

  return (
    <HomeSection
      title={t("popular_services.title")}
      description={t("popular_services.description")}
      href="/find-service"
    >
      <Suspense
        fallback={
          <div className="flex gap-4 overflow-hidden py-2" role="status" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <ServiceCardSkeleton key={i} className="w-72 shrink-0" />
            ))}
          </div>
        }
      >
        <ErrorBoundary
          fallback={
            <p className="py-8 text-center text-sm text-muted-foreground">
              {t("popular_services.error")}
            </p>
          }
        >
          <PopularServicesList />
        </ErrorBoundary>
      </Suspense>
    </HomeSection>
  );
};

export default PopularServicesWrapper;
