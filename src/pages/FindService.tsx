import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { usePublicServices } from "@/hooks/usePublicServices";
import EnhancedSearchFilters from "@/components/FindService/EnhancedSearchFilters";
import EnhancedServiceCard from "@/components/FindService/EnhancedServiceCard";
import EmptyState from "@/components/FindService/EmptyState";
import LoadingGrid from "@/components/FindService/LoadingGrid";
import { categories } from "@/components/FindService/ServiceCategories";
import { useAnalytics } from "@/hooks/useAnalytics";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useTranslation } from "react-i18next";
import PaginationComponent from "@/components/PaginationComponent";
import { useDebounce } from "@/hooks/useDebounce";

const FindService = () => {
  const { t } = useTranslation("services");
  const [searchParams] = useSearchParams();

  const [searchTerm, setSearchTerm] = useState<string>("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");

  const [submittedSearchTerm, setSubmittedSearchTerm] = useState("");

  const [page, setPage] = useState(1);
  const [cursorHistory, setCursorHistory] = useState<number[]>([0]);
  const cursor = cursorHistory[page - 1];

  const filterKey = `${selectedLocation}|${selectedCategory}|${debouncedSearch}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
    setCursorHistory([null]);
  }

  const {
    data: {
      services = [],
      hasNextPage = false,
      nextCursor = null,
      count = 0,
    } = {},
    error,
    isLoading,
  } = usePublicServices({
    servicesCursor: cursor,
    search: debouncedSearch,
    location: selectedLocation,
    category: selectedCategory
  });

  const { trackSearch } = useAnalytics();

  // Set initial category from URL parameters
  useEffect(() => {
    const categoryFromUrl = searchParams.get("category");
    if (categoryFromUrl) {
      setSelectedCategory(categoryFromUrl);
    }
    // ?q= comes from the home page search box
    const queryFromUrl = searchParams.get("q");
    if (queryFromUrl) {
      setSearchTerm(queryFromUrl);
    }
  }, [searchParams]);

  const filteredServices = useMemo(() => {
    if (!services) return [];

    return services.filter((service) => {
      // Enhanced search that includes category labels and handles bilingual search
      const matchesSearch =
        searchTerm === "" ||
        (() => {
          const searchLower = searchTerm.toLowerCase();

          // Find category label for current service
          const categoryData = categories.find(
            (cat) => cat.value === service.category,
          );
          const categoryLabel = categoryData?.label || "";

          // Search in title, description, category value, and category label
          return (
            service.title.toLowerCase().includes(searchLower) ||
            service.description.toLowerCase().includes(searchLower) ||
            service.category.toLowerCase().includes(searchLower) ||
            categoryLabel.includes(searchTerm) || // Arabic search
            // Handle common English terms for categories
            (searchLower === "photography" &&
              service.category === "photography") ||
            (searchLower === "plumbing" && service.category === "plumbing") ||
            (searchLower === "marketing" &&
              service.category === "digital-marketing") ||
            (searchLower === "design" &&
              service.category === "graphic-design") ||
            (searchLower === "development" &&
              service.category === "web-development") ||
            (searchLower === "printing" && service.category === "printing") ||
            (searchLower === "nanny" && service.category === "nanny") ||
            (searchLower === "dj" && service.category === "dj") ||
            (searchLower === "hauling" && service.category === "hauling")
          );
        })();

      const matchesCategory =
        selectedCategory === "all" || service.category === selectedCategory;

      const matchesLocation =
        selectedLocation === "all" ||
        service.location.toLowerCase().includes(selectedLocation.toLowerCase());

      return matchesSearch && matchesCategory && matchesLocation;
    });
  }, [services, searchTerm, selectedCategory, selectedLocation]);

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
      resultsCount: filteredServices.length, // number of matches
    });
  };

  if (error) {
    return (
      <div className="max-w-6xl mx-auto py-12 px-4">
        <Alert className="max-w-2xl mx-auto">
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

      {/* Enhanced Search and Filters */}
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
      />

      {/* Results */}
      {isLoading ? (
        <LoadingGrid />
      ) : filteredServices.length === 0 ? (
        <EmptyState onClearFilters={clearFilters} />
      ) : (
        <Suspense fallback={<LoadingGrid />}>
          <ErrorBoundary>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
              {filteredServices.map((service) => (
                <EnhancedServiceCard key={service.id} service={service} />
              ))}
            </div>
          </ErrorBoundary>
        </Suspense>
      )}

      <PaginationComponent
        cursor={nextCursor}
        page={page}
        setPage={setPage}
        setCursorHistory={setCursorHistory}
        hasNextPage={hasNextPage}
        count={count}
        cursorHistory={cursorHistory}
      />
    </div>
  );
};

export default FindService;
