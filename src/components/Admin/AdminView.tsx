import {
  Suspense,
  useEffect,
  useState,
} from "react";
import TimeSeriesChart from "./TimeSeriesChart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import {
  BadgePercent,
  BarChart3,
  Eye,
  Scale,
  Search,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { AnalyticsSummary } from "@/types/analytics";
import ErrorBoundary from "../ErrorBoundary";
import AdminDataQueryError from "../ErrorViews/AdminDataQueryError";
import { ServiceManagement } from "./ServiceManagement";
import { UserManagement } from "./UserManagement";
import { Json } from "@/integrations/supabase/types";
import { Service } from "@/hooks/useAdminFunctionality";
import { ServiceEditModal } from "./ServiceEditModal";
import CouponsManagement from "./CouponsManagement";
import PendingServicesManagement from "./PendingServicesManagement";
import WebAnalytics from "./WebAnalytics";
import LegalManagement from "./LegalManagement";
import { useTranslation } from "react-i18next";
import useWebAnalytics from "@/hooks/useWebAnalytics";

interface Props {
  analyticsSummary: AnalyticsSummary;

  stats: {
    publishedServices: number;
    serviceProviders: number;
    totalServices: number;
    totalUsers: number;
    todaySignups: number;
    couponsCount: number;
    pendingServicesCount: number
  };
  loginStats: Json;
  dailyStats: {
    day: string;
    user_count: number;
  }[];
  monthlyStats: {
    month: string;
    user_count: number;
  }[];
  yearlyStats: {
    year: string;
    user_count: number;
  }[];
}

const AdminView = ({
  analyticsSummary,

  stats,
  dailyStats,
  monthlyStats,
  yearlyStats,
}: Props) => {
  const { t } = useTranslation("admin");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);

  const {
    refreshAnalytics,
    topPaths,
    visitsPerDay,
    yearlyStats: analyticsYearlyStats,
    monthlyStats: analyticsMonthlyStats,
    dailyStats: analyticsDailyStats,
    deviceStats,
  } = useWebAnalytics();

  useEffect(() => {
    refreshAnalytics();
  }, [refreshAnalytics]);

  const kpis = [
    {
      icon: Users,
      label: t("stats.total_users"),
      value: stats.totalUsers,
      hint: `${t("table.analytics.today_signups")}: ${stats.todaySignups}`,
    },
    {
      icon: Settings,
      label: t("stats.total_services"),
      value: stats.totalServices,
      hint: `${t("table.analytics.published_services")}: ${stats.publishedServices}`,
    },
    {
      icon: TrendingUp,
      label: t("table.analytics.service_providers"),
      value: stats.serviceProviders,
    },
    {
      icon: BadgePercent,
      label: t("table.header.pending_services"),
      value: stats.pendingServicesCount,
    },
  ];

  const tabTrigger =
    "h-9 shrink-0 gap-2 px-4 data-[state=active]:shadow-xs";

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpis.map((k) => (
          <Card key={k.label} className="min-w-0 p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-muted-foreground">{k.label}</p>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <k.icon className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-2xl font-bold">{k.value ?? 0}</p>
            {k.hint && (
              <p className="truncate text-xs text-muted-foreground">{k.hint}</p>
            )}
          </Card>
        ))}
      </div>

      {/* Charts: side by side on wide screens, stacked otherwise */}
      <div className="grid gap-6 xl:grid-cols-2">
        <TimeSeriesChart
          variant="bar"
          title={t("chart.user_activity")}
          description={t("chart.user_activity_description")}
          dailyStats={dailyStats}
          monthlyStats={monthlyStats}
          yearlyStats={yearlyStats}
        />
        <TimeSeriesChart
          variant="line"
          title={t("chart.site_activity")}
          description={t("chart.site_activity_description")}
          dailyStats={analyticsDailyStats}
          monthlyStats={analyticsMonthlyStats}
          yearlyStats={analyticsYearlyStats}
        />
      </div>

      {/* Main Admin Tabs */}
      <Tabs defaultValue="analytics" className="space-y-6">
        <TabsList className="h-11 w-full justify-start overflow-x-auto scrollbar-hide">
          <TabsTrigger value="analytics" className={tabTrigger}>
            <BarChart3 className="h-4 w-4" />
            {t("table.header.analytics")}
          </TabsTrigger>
          <TabsTrigger value="users" className={tabTrigger}>
            <Users className="h-4 w-4" />
            {t("table.header.users")}
          </TabsTrigger>
          <TabsTrigger value="services" className={tabTrigger}>
            <Settings className="h-4 w-4" />
            {t("table.header.services")}
          </TabsTrigger>
          <TabsTrigger value="pending-services" className={tabTrigger}>
            <Settings className="h-4 w-4" />
            {t("table.header.pending_services")}
            {stats.pendingServicesCount > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                {stats.pendingServicesCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="coupons" className={tabTrigger}>
            <BadgePercent className="h-4 w-4" />
            {t("table.header.coupons")}
          </TabsTrigger>
          <TabsTrigger value="legal" className={tabTrigger}>
            <Scale className="h-4 w-4" />
            {t("legal.tab")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analytics">
          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("table.analytics.user_analytics")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <div className="flex justify-between rounded-md px-2 py-1.5 odd:bg-muted/50">
                  <span>{t("table.analytics.total_users")}:</span>
                  <span className="font-bold">{stats.totalUsers}</span>
                </div>
                <div className="flex justify-between rounded-md px-2 py-1.5 odd:bg-muted/50">
                  <span>{t("table.analytics.service_providers")}:</span>
                  <span className="font-bold">{stats.serviceProviders}</span>
                </div>
                <div className="flex justify-between rounded-md px-2 py-1.5 odd:bg-muted/50">
                  <span>{t("table.analytics.today_signups")}:</span>
                  <span className="font-bold">{stats.todaySignups}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("table.analytics.service_analytics")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <div className="flex justify-between rounded-md px-2 py-1.5 odd:bg-muted/50">
                  <span>{t("table.analytics.total_services")}:</span>
                  <span className="font-bold">{stats.totalServices}</span>
                </div>
                <div className="flex justify-between rounded-md px-2 py-1.5 odd:bg-muted/50">
                  <span>{t("table.analytics.published_services")}:</span>
                  <span className="font-bold">{stats.publishedServices}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-5 w-5 text-primary-ink" />
                  {t("table.analytics.top_search_terms")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {analyticsSummary?.topSearchTerms &&
                analyticsSummary.topSearchTerms.length > 0 ? (
                  <div className="space-y-3">
                    {analyticsSummary.topSearchTerms
                      .slice(0, 5)
                      .map((term, index) => (
                        <div
                          key={term.query}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="min-w-0 truncate font-medium">
                            #{index + 1} {term.query}
                          </span>
                          <Badge variant="secondary" className="shrink-0">× {term.count}</Badge>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    {t("table.analytics.no_search_terms")}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary-ink" />
                  {t("table.analytics.top_viewed_services")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {analyticsSummary?.topViewedServices &&
                analyticsSummary.topViewedServices.length > 0 ? (
                  <div className="space-y-3">
                    {analyticsSummary.topViewedServices
                      .slice(0, 5)
                      .map((service, index) => (
                        <div
                          key={service.service_id}
                          className="flex justify-between items-center"
                        >
                          <span className="min-w-0 truncate font-medium">
                            #{index + 1} {service.title}
                          </span>
                          <Badge variant="secondary" className="shrink-0">
                            {service.views} <Eye size={14} />
                          </Badge>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    {t("table.analytics.no_viewed_services")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <WebAnalytics
            topPaths={topPaths}
            visitsPerDay={visitsPerDay}
            deviceStats={deviceStats}
          />
        </TabsContent>

        <TabsContent value="users">
          {/* User Management */}
          <Suspense
            fallback={
              <div className="w-full flex items-center justify-center min-h-72">
                <Users className="size-32 animate-pulse text-primary-ink" />
              </div>
            }
          >
            <ErrorBoundary
              fallback={
                <div className="w-full flex items-center justify-center min-h-72">
                  <Users className="size-32 animate-pulse text-primary-ink" />
                </div>
              }
            >
              <UserManagement />
            </ErrorBoundary>
          </Suspense>
        </TabsContent>

        {/** Service Management */}
        <TabsContent value="services">
          <Suspense
            fallback={
              <div className="w-full flex items-center justify-center min-h-72">
                <Settings className="size-32 animate-pulse text-primary-ink" />
              </div>
            }
          >
            <ErrorBoundary
              fallback={
                <div className="w-full flex items-center justify-center min-h-72">
                  <Settings className="size-32 animate-pulse text-primary-ink" />
                </div>
              }
            >
              <ServiceManagement />
            </ErrorBoundary>
          </Suspense>
        </TabsContent>

        {/** Pending Services Management */}
        <TabsContent value="pending-services">
          <Suspense
            fallback={
              <div className="w-full flex items-center justify-center min-h-72">
                <Settings className="size-32 animate-pulse text-primary-ink" />
              </div>
            }
          >
            <ErrorBoundary
              fallback={
                <div className="w-full flex items-center justify-center min-h-72">
                  <Settings className="size-32 animate-pulse text-primary-ink" />
                </div>
              }
            >
              <PendingServicesManagement />
            </ErrorBoundary>
          </Suspense>
        </TabsContent>

        {/** Coupon Management */}
        <TabsContent value="coupons">
          <Suspense
            fallback={
              <div className="w-full min-h-72 flex items-center justify-center">
                <BadgePercent className="size-32 animate-pulse text-primary-ink" />
              </div>
            }
          >
            <ErrorBoundary
              fallback={
                <div className="w-full flex items-center justify-center">
                  <BadgePercent className="size-30 animate-pulse text-primary-ink" />
                </div>
              }
            >
              <CouponsManagement />
            </ErrorBoundary>
          </Suspense>
        </TabsContent>

        {/** Legal information */}
        <TabsContent value="legal">
          <ErrorBoundary fallback={<AdminDataQueryError />}>
            <LegalManagement />
          </ErrorBoundary>
        </TabsContent>
      </Tabs>

      {/** Service Edit Modal  */}
      <ServiceEditModal
        service={selectedService}
        isOpen={isServiceModalOpen}
        onClose={() => {
          setIsServiceModalOpen(false);
          setSelectedService(null);
        }}
        onServiceUpdated={() => {}}
      />
    </div>
  );
};

export default AdminView;
