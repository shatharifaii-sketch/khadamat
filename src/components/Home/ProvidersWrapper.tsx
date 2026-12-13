import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import ErrorBoundary from "../ErrorBoundary";
import ProvidersList, { ProvidersLoadingSkeleton } from "./components/ProvidersList";
import HomeSection from "./HomeSection";

const ProvidersWrapper = () => {
  const { t } = useTranslation("home");
  return (
    <HomeSection
      title={t("active_providers.title")}
      description={t("active_providers.description")}
    >
      <Suspense fallback={<ProvidersLoadingSkeleton />}>
        <ErrorBoundary>
          <ProvidersList />
        </ErrorBoundary>
      </Suspense>
    </HomeSection>
  );
};

export default ProvidersWrapper;
