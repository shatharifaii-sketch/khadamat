import { useProviderProfiles } from "@/hooks/useProfile";
import { useTranslation } from "react-i18next";
import TopProviderCardComponent from "./TopProviderCardComponent";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

export const ProvidersLoadingSkeleton = (_props: { lang?: string; isMobile?: boolean }) => (
  <div className="-mx-4 flex flex-row items-stretch gap-3 overflow-x-auto scrollbar-hide snap-x px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-1 lg:px-1">
    {[...Array(5)].map((_, index) => (
      <Skeleton key={index} className="h-64 w-52 shrink-0 rounded-xl" />
    ))}
  </div>
);

const ProvidersList = () => {
  const { t } = useTranslation("home");
  const lang = localStorage.getItem("language") || "en";

  const isMobile = useIsMobile();

  const { providers, isLoading, isError } = useProviderProfiles();

  if (isLoading) {
    return <ProvidersLoadingSkeleton lang={lang} isMobile={isMobile} />;
  }

  if (isError) {
    return <p className="py-6 text-sm text-muted-foreground">{t("active_providers.error")}</p>;
  }
  return (
    <div className="-mx-4 flex flex-row items-stretch gap-3 overflow-x-auto scrollbar-hide snap-x px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-1 lg:px-1">
      {providers && providers.length > 0 ? (
        providers?.map((provider) => (
          <TopProviderCardComponent key={provider.id} provider={provider} />
        ))
      ) : (
        <p className="py-6 text-sm text-muted-foreground">{t("active_providers.no_providers_yet")}</p>
      )}
    </div>
  );
};

export default ProvidersList;
