import ErrorBoundary from "@/components/ErrorBoundary";
import PopularServicesWrapper from "@/components/Home/PopularServicesWrapper";
import ProvidersWrapper from "@/components/Home/ProvidersWrapper";
import TopCategoriesWrapper from "@/components/Home/TopCategoriesWrapper";
import SubscriptionsModal from "@/components/PostService/SubscriptionsModal";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import HomeSearch from "@/components/Home/HomeSearch";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";
import React, { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";

const AuthHome = () => {
  const { t } = useTranslation("home");
  const lang = localStorage.getItem("language") || "en";
  const isMobile = useIsMobile();

  const { user } = useAuth();
  const { hasSubscription } = useSubscription();
  const { profile } = useProfile();

  const [openSubscribeModal, setOpenSubscribeModal] = useState(false);

  return (
    <>
      {!hasSubscription && (
        <div className="border-b border-primary/15 bg-brand-soft text-brand-soft-foreground">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <p className="min-w-0 truncate text-sm">
              <span className="font-semibold">{t("auth.welcome_message")}</span>{" "}
              <span className="hidden md:inline">{t("auth.description")}</span>
            </p>
            <Button
              size="sm"
              className="shrink-0"
              onClick={() => setOpenSubscribeModal(true)}
            >
              <Star className="size-4" />
              {t("auth.become_member")}
            </Button>
          </div>
        </div>
      )}

      {/* Greeting + search */}
      <section className="hero-backdrop">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 md:pt-12 lg:px-8">
          <h1 className="text-2xl font-bold md:text-3xl">
            {profile?.full_name
              ? t("auth.greeting", { name: profile.full_name.split(" ")[0] })
              : t("auth.welcome_message")}
          </h1>
          <p className="mt-1 text-muted-foreground">{t("auth.what_looking")}</p>
          <HomeSearch className="mt-5 max-w-2xl" />
        </div>
      </section>

      <PopularServicesWrapper />
      <TopCategoriesWrapper />
      <ProvidersWrapper />

      <Drawer
        direction={lang === "ar" ? "right" : "left"}
        open={openSubscribeModal}
        onOpenChange={() => setOpenSubscribeModal(false)}
      >
        <DrawerContent className="h-screen w-full sm:w-4/5 lg:w-2/5 transition-all rounded-none">
          <DrawerDescription className="flex flex-col gap-4 px-5 overflow-y-auto">
            <Suspense fallback={<div>Loading...</div>}>
              <ErrorBoundary fallback={<div>Something went wrong</div>}>
                <SubscriptionsModal
                  setDrawerOpen={() => setOpenSubscribeModal(false)}
                  user={user}
                />
              </ErrorBoundary>
            </Suspense>
          </DrawerDescription>
          <DrawerFooter>
            <DrawerClose className="flex">
              <Button variant="ghost" className="flex-1">
                {t("subscriptions.drawer.close")}
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default AuthHome;
