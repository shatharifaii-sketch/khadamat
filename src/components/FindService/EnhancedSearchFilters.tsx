import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowUpDown, LayoutGrid, MapPin, Search, X } from "lucide-react";
import type { PublicServiceSort } from "@/hooks/usePublicServices";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categories } from "@/components/FindService/ServiceCategories";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

interface EnhancedSearchFiltersProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  selectedLocation: string;
  setSelectedLocation: (location: string) => void;
  onClearFilters?: () => void;
  resultsCount?: number;
  handleSearchSubmit?: () => void;
  submittedSearchTerm?: string;
  setSubmittedSearchTerm?: (term: string) => void;
  sort?: PublicServiceSort;
  onSortChange?: (sort: PublicServiceSort) => void;
}

const locations = [
  "رام الله", "القدس", "بيت لحم", "الخليل", "نابلس", "جنين", "طولكرم", "قلقيلية",
  "سلفيت", "أريحا", "طوباس", "غزة", "رفح", "خان يونس", "دير البلح",
];

const Chip = ({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-xs"
        : "border-border bg-card text-foreground hover:border-primary/30 hover:bg-accent/50",
    )}
  >
    <Icon className="size-4" />
    {children}
  </button>
);

const EnhancedSearchFilters = ({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
  selectedLocation,
  setSelectedLocation,
  onClearFilters,
  resultsCount,
  handleSearchSubmit,
  setSubmittedSearchTerm,
  sort,
  onSortChange,
}: EnhancedSearchFiltersProps) => {
  const { t } = useTranslation("services");

  const hasActiveFilters =
    selectedCategory !== "all" || selectedLocation !== "all" || !!searchTerm;

  return (
    <div className="mb-6 space-y-4 md:mb-8">
      {/* Search + location */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          handleSearchSubmit?.();
        }}
        className="flex flex-col gap-2 rounded-xl border bg-card p-2 shadow-sm sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t("find_service.search_placeholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={t("find_service.search_placeholder")}
            className="h-12 border-0 bg-transparent ps-11 pe-10 text-base shadow-none focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label={t("find_service.clear_filters")}
              className="absolute end-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => {
                setSearchTerm("");
                setSubmittedSearchTerm?.("");
              }}
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="hidden w-px self-stretch bg-border sm:block" />

        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger
            aria-label={t("find_service.location")}
            className="h-12 border-0 bg-muted/60 shadow-none sm:w-52 sm:bg-transparent"
          >
            <div className="flex min-w-0 items-center gap-2">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <SelectValue className="min-w-0 truncate" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("find_service.all_locations")}</SelectItem>
            {locations.map((location) => (
              <SelectItem key={location} value={location}>
                {t(location)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button type="submit" size="lg" className="h-12 sm:px-6">
          <Search className="sm:hidden" />
          {t("find_service.search")}
        </Button>
      </form>

      {/* Category chips */}
      <div
        className="-mx-4 flex gap-2 overflow-x-auto scrollbar-hide px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label={t("find_service.category")}
      >
        <Chip
          active={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          icon={LayoutGrid}
        >
          {t("find_service.all_categories")}
        </Chip>
        {categories.map((category) => (
          <Chip
            key={category.value}
            active={selectedCategory === category.value}
            onClick={() =>
              setSelectedCategory(
                selectedCategory === category.value ? "all" : category.value,
              )
            }
            icon={category.icon}
          >
            {t(category.label)}
          </Chip>
        ))}
      </div>

      {/* Result count + clear + sort */}
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2">
          {resultsCount !== undefined && (
            <span className="text-muted-foreground">
              {t("find_service.results_count", { count: resultsCount })}
            </span>
          )}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                onClearFilters?.();
                setSubmittedSearchTerm?.("");
              }}
            >
              <X />
              {t("find_service.clear_filters")}
            </Button>
          )}
        </div>
        {sort && onSortChange && (
          <Select value={sort} onValueChange={(v) => onSortChange(v as PublicServiceSort)}>
            <SelectTrigger
              aria-label={t("find_service.sort.label")}
              className="h-9 w-auto min-w-44 gap-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
                <SelectValue className="min-w-0 truncate" />
              </div>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="recommended">{t("find_service.sort.recommended")}</SelectItem>
              <SelectItem value="newest">{t("find_service.sort.newest")}</SelectItem>
              <SelectItem value="most_viewed">{t("find_service.sort.most_viewed")}</SelectItem>
              <SelectItem value="top_rated">{t("find_service.sort.top_rated")}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
};

export default EnhancedSearchFilters;
