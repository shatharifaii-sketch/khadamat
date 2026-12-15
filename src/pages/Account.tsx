import { useEffect, Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Bookmark,
  CreditCard,
  Eye,
  LayoutGrid,
  Plus,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useServices } from "@/hooks/useServices";
import { useSubscription } from "@/hooks/useSubscription";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import ServiceManagementCard from "@/components/Account/ServiceManagementCard";
import PaymentSuccessCard from "@/components/Account/PaymentSuccessCard";
import MainUserDetails from "@/components/Account/MainUserDetails";
import UploadProfileImage from "@/components/Account/UploadProfileImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import SubscriptionsLoading from "@/components/Account/SubscriptionsLoading";
import UserSubscriptions from "@/components/Account/UserSubscriptions";
import UserTransactions from "@/components/Account/UserTransactions";
import ChangeEmailComponent from "@/components/Account/ChangeEmailComponent";
import ChangePasswordComponent from "@/components/Account/ChangePasswordComponent";
import { useTranslation } from "react-i18next";
import DeleteProfileComponent from "@/components/Account/DeleteProfileComponent";
import UpdateUserDetails from "@/components/Account/UpdateUserDetails";
import SavedServices from "@/components/Account/SavedServices";

const TABS = ["services", "billing", "settings"] as const;
type Tab = (typeof TABS)[number];

/** Old in-page anchors still land on the right tab. */
const HASH_TO_TAB: Record<string, Tab> = {
  "#my-services": "services",
  "#saved-services": "services",
  "#subscriptions": "billing",
  "#transaction-history": "billing",
  "#login-data": "settings",
};

const SectionCard = ({
  icon: Icon,
  title,
  description,
  action,
  children,
  id,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
}) => (
  <Card id={id} className="scroll-mt-24">
    <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 p-5 md:p-6">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </div>
      {action}
    </CardHeader>
    <CardContent className="p-5 pt-0 md:p-6 md:pt-0">{children}</CardContent>
  </Card>
);

const Stat = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) => (
  <div className="rounded-lg border bg-card px-4 py-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-xl font-bold">{value}</p>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const AccountLoading = () => (
  <div className="mx-auto max-w-5xl space-y-6 px-4 py-8" role="status" aria-busy="true">
    <div className="flex items-center gap-4">
      <Skeleton className="size-20 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    </div>
    <Skeleton className="h-10 w-full max-w-md rounded-lg" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

const Account = () => {
  const { t } = useTranslation("account");
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const servicePending = (location.state?.servicePending as boolean) ?? false;

  useEffect(() => {
    if (servicePending) {
      toast.success(t("service_pending"));
    }
  }, [servicePending, t]);

  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const {
    profile,
    updateProfile,
    isLoading: profileLoading,
    deleteProfile,
    isDeleting,
  } = useProfile();
  const { getUserServices } = useServices();
  const { getUserSubscription, getUserSubscriptions } = useSubscription();

  const { data: services = [], isLoading: servicesLoading } = getUserServices;
  const { data: subscription } = getUserSubscription;

  const fromParam = searchParams.get("tab") as Tab | null;
  const tab: Tab =
    fromParam && TABS.includes(fromParam)
      ? fromParam
      : HASH_TO_TAB[location.hash] ?? "services";

  const setTab = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", value);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [loading, user, navigate]);

  if (loading || profileLoading || !profile) {
    return <AccountLoading />;
  }
  if (!user) return null;

  const activeServices =
    services?.filter((service) => service.status === "published").length || 0;
  const isServiceProvider = activeServices > 0;
  const totalViews =
    services?.reduce((sum, s) => sum + (s.views ?? 0), 0) ?? 0;
  const canPost = subscription?.status === "active";

  const postLabel = (
    <>
      <Plus />
      <span className="hidden sm:inline">{t("post_new_service")}</span>
    </>
  );
  const postButton = canPost ? (
    <Button asChild size="sm" className="shrink-0">
      <Link to="/post-service">{postLabel}</Link>
    </Button>
  ) : (
    <Button size="sm" className="shrink-0" disabled>
      {postLabel}
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 md:py-10">
      {/* Profile header */}
      <section className="space-y-5">
        <MainUserDetails user={profile} onEdit={() => setTab("settings")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat
            label={t("my_services")}
            value={activeServices}
            hint={t("of_total_services", { count: services?.length || 0 })}
          />
          <Stat
            label={t("subscription")}
            value={subscription?.services_allowed || 0}
            hint={t("available_services")}
          />
          <div className="col-span-2 sm:col-span-1">
            <Stat
              label={t("total_views")}
              value={
                <span className="flex items-center gap-1.5">
                  <Eye className="size-4 text-muted-foreground" />
                  {totalViews}
                </span>
              }
            />
          </div>
        </div>
      </section>

      <PaymentSuccessCard />

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="h-11 w-full justify-start overflow-x-auto scrollbar-hide sm:w-fit">
          <TabsTrigger value="services" className="h-9 gap-2 px-4">
            <LayoutGrid className="size-4" />
            {t("tab_services")}
          </TabsTrigger>
          <TabsTrigger value="billing" className="h-9 gap-2 px-4">
            <CreditCard className="size-4" />
            {t("tab_billing")}
          </TabsTrigger>
          <TabsTrigger value="settings" className="h-9 gap-2 px-4">
            <Settings className="size-4" />
            {t("tab_settings")}
          </TabsTrigger>
        </TabsList>

        {/* Services */}
        <TabsContent value="services" className="mt-0 space-y-6">
          <SectionCard
            id="my-services"
            icon={LayoutGrid}
            title={t("my_published_services")}
            description={t("manage_your_services")}
            action={postButton}
          >
            {servicesLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Skeleton className="h-56 rounded-xl" />
                <Skeleton className="h-56 rounded-xl" />
              </div>
            ) : services && services.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {services.map((service) => (
                  <ServiceManagementCard
                    key={service.id}
                    service={service}
                    canPost={canPost}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                size="inline"
                icon={LayoutGrid}
                title={t("no_published_services")}
                description={t("start_publishing_services")}
                action={
                  <Button asChild>
                    <Link to="/post-service">{t("post_new_service")}</Link>
                  </Button>
                }
              />
            )}
          </SectionCard>

          <SectionCard id="saved-services" icon={Bookmark} title={t("saved_services")}>
            <SavedServices userId={user?.id} />
          </SectionCard>
        </TabsContent>

        {/* Subscription & billing */}
        <TabsContent value="billing" className="mt-0 space-y-6">
          {getUserSubscriptions.data && (
            <div id="subscriptions" className="scroll-mt-24">
              <Suspense fallback={<SubscriptionsLoading />}>
                <ErrorBoundary
                  fallback={
                    <p className="text-sm text-destructive">
                      {t("error_loading_subscriptions")}
                    </p>
                  }
                >
                  <UserSubscriptions user={user} />
                </ErrorBoundary>
              </Suspense>
            </div>
          )}
          <div id="transaction-history" className="scroll-mt-24">
            <Suspense fallback={<SubscriptionsLoading />}>
              <ErrorBoundary
                fallback={
                  <p className="text-sm text-destructive">
                    {t("error_loading_transactions")}
                  </p>
                }
              >
                <UserTransactions />
              </ErrorBoundary>
            </Suspense>
          </div>
        </TabsContent>

        {/* Settings */}
        <TabsContent value="settings" className="mt-0 space-y-6">
          <SectionCard
            icon={UserRound}
            title={t("profile_settings")}
            description={t("update_profile_info")}
          >
            <div className="space-y-6">
              <UploadProfileImage
                userId={profile?.id}
                userName={profile?.full_name}
                userImage={profile?.profile_image_url}
              />
              <UpdateUserDetails
                isServiceProvider={isServiceProvider}
                profile={profile}
                rawPhone={profile?.phone}
                updateProfile={updateProfile}
              />
            </div>
          </SectionCard>

          <SectionCard
            id="login-data"
            icon={ShieldCheck}
            title={t("account_settings")}
            description={t("manage_account_info")}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <ChangeEmailComponent user={user} />
              <ChangePasswordComponent />
            </div>
          </SectionCard>

          <div className="flex justify-end border-t pt-4">
            <DeleteProfileComponent
              deleteProfile={deleteProfile}
              isDeleting={isDeleting}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Account;
