import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import {
  PUBLIC_PAGE_SIZE,
  usePublicServices,
  type PublicServiceSort,
} from "@/hooks/usePublicServices";
import EnhancedSearchFilters from "@/components/FindService/EnhancedSearchFilters";
import EnhancedServiceCard from "@/components/FindService/EnhancedServiceCard";
import EmptyState from "@/components/FindService/EmptyState";
import LoadingGrid from "@/components/FindService/LoadingGrid";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useTranslation } from "react-i18next";
import PagePagination from "@/components/PagePagination";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

const FindService = () => {
  const { t } = useTranslation("services");
  const [searchParams] = useSearchParams();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [searchTerm, setSearchTerm] = useState<string>(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState("");

  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get("category") ?? "all",
  );
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [sort, setSort] = useState<PublicServiceSort>("recommended");
  const [page, setPage] = useState(1);

  // Links like /find-service?category=… or ?q=… (home page) while already here
  useEffect(() => {
    const category = searchParams.get("category");
    if (category) setSelectedCategory(category);
    const q = searchParams.get("q");
    if (q) setSearchTerm(q);
  }, [searchParams]);

  // Any filter change starts again from page 1
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategory, selectedLocation, sort]);

  const {
    data: { services = [], count = 0 } = {},
    error,
    isLoading,
    isPlaceholderData,
  } = usePublicServices({
    page,
    sort,
    search: debouncedSearch,
    location: selectedLocation,
    category: selectedCategory,
  });

  // Stay inside the available pages (e.g. results shrank in the background)
  useEffect(() => {
    const last = Math.max(1, Math.ceil(count / PUBLIC_PAGE_SIZE));
    if (!isLoading && page > last) setPage(last);
  }, [count, page, isLoading]);

  const { trackSearch } = useAnalytics();

  const clearFilters = () => {
    setSearchTerm("");
    setSubmittedSearchTerm("");
    setSelectedCategory("all");
    setSelectedLocation("all");
  };

  const handleSearchSubmit = () => {
    setSubmittedSearchTerm(searchTerm);
    trackSearch.mutate({
      query: searchTerm,
      category: selectedCategory !== "all" ? selectedCategory : undefined,
      location: selectedLocation !== "all" ? selectedLocation : undefined,
      resultsCount: count,
    });
  };

  const goToPage = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Alert className="mx-auto max-w-2xl">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t("find_service.error_loading_services")}</AlertTitle>
          <AlertDescription>
            {t("find_service.error_loading_services_description")}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-10 lg:px-8">
      {/* Header */}
      <div className="mb-6 space-y-1.5">
        <h1 className="text-2xl font-bold md:text-4xl">
          {t("find_service.find_the_right_service")}
        </h1>
        <p className="max-w-2xl text-muted-foreground md:text-lg">
          {t("find_service.discover_top_services")}
        </p>
      </div>

      <EnhancedSearchFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedLocation={selectedLocation}
        setSelectedLocation={setSelectedLocation}
        onClearFilters={clearFilters}
        resultsCount={isLoading ? undefined : count}
        handleSearchSubmit={handleSearchSubmit}
        submittedSearchTerm={submittedSearchTerm}
        setSubmittedSearchTerm={setSubmittedSearchTerm}
        sort={sort}
        onSortChange={setSort}
      />

      {/* Results */}
      <div ref={resultsRef} className="scroll-mt-24">
        {isLoading ? (
          <LoadingGrid count={PUBLIC_PAGE_SIZE} />
        ) : services.length === 0 ? (
          <EmptyState onClearFilters={clearFilters} />
        ) : (
          <div
            aria-busy={isPlaceholderData}
            className={cn(
              "grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4",
              isPlaceholderData && "opacity-60",
            )}
          >
            {services.map((service) => (
              <EnhancedServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}

        {count > 0 && (
          <PagePagination
            ns="services"
            page={page}
            totalCount={count}
            pageSize={PUBLIC_PAGE_SIZE}
            onPageChange={goToPage}
            className="mt-8"
          />
        )}
      </div>
    </div>
  );
};

export default FindService;
