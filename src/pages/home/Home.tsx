import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import HomeSearch from "@/components/Home/HomeSearch";
import { categories } from "@/components/FindService/ServiceCategories";
import { Plus, Search } from "lucide-react";

import { useHomeStats } from "@/hooks/useHomeStats";
import StatsSection from "@/components/Home/StatsSection";
import ServicesGrid from "@/components/Home/ServicesGrid";
import { useAuth } from "@/contexts/AuthContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useSubscription } from "@/hooks/useSubscription";
import React, { Suspense } from "react";
import { useTranslation } from "react-i18next";
import SubscriptionsModal from "@/components/PostService/SubscriptionsModal";

const Home = () => {
  const { t } = useTranslation("home");
  const lang = localStorage.getItem("language") || "en";
  const { data: homeStats, isLoading, error } = useHomeStats();
  const { user } = useAuth();
  const { hasSubscription } = useSubscription();

  if (error) {
    console.error("Error loading home stats:", error);
  }

  const seekerSteps = [1, 2, 3].map((n) => ({
    title: t(`how_it_works.step_${n}`),
    desc: t(`how_it_works.step_${n}_desc`),
  }));
  const providerSteps = [1, 2, 3].map((n) => ({
    title: t(`how_it_works.provider_step_${n}`),
    desc: t(`how_it_works.provider_step_${n}_desc`),
  }));

  return (
    <>
      {/* Hero */}
      <section className="hero-backdrop px-4 pb-10 pt-12 md:pb-12 md:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">
            {t("hero.title")}
            <span className="mt-1 block text-primary-ink">{t("hero.subtitle")}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            {t("hero.description")}
          </p>

          <HomeSearch className="mx-auto mt-8 max-w-xl" />

          {/* Quick category links */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {categories
              .filter((c) => c.value !== "other")
              .map((c) => (
                <Link
                  key={c.value}
                  to={`/find-service?category=${c.value}`}
                  className="flex h-8 items-center gap-1.5 rounded-full border bg-card/80 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-accent/60"
                >
                  <c.icon className="size-3.5 text-primary-ink" />
                  {t(c.label, { ns: "services" })}
                </Link>
              ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Button asChild variant="outline" size="lg" className="h-11">
              <Link to="/post-service">
                <Plus />
                {t("hero.post_service")}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <StatsSection
        serviceProvidersCount={homeStats?.serviceProvidersCount || 0}
        publishedServicesCount={homeStats?.publishedServicesCount || 0}
        isLoading={isLoading}
      />

      {/* Services Grid */}
      <ServicesGrid
        categoriesWithServices={homeStats?.categoriesWithServices || []}
        isLoading={isLoading}
      />

      {/* How it Works */}
      <section className="bg-muted/50 px-4 py-12 md:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 text-center md:mb-10">
            <h2 className="text-2xl font-bold md:text-3xl">{t("how_it_works.title")}</h2>
            <p className="mt-2 text-muted-foreground md:text-lg">
              {t("how_it_works.description")}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {[
              { icon: Search, title: t("how_it_works.for_seekers"), steps: seekerSteps },
              { icon: Plus, title: t("how_it_works.for_providers"), steps: providerSteps },
            ].map((col) => (
              <Card key={col.title} className="p-5 shadow-sm md:p-7">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <col.icon className="size-5" />
                  </span>
                  <h3 className="text-lg font-semibold md:text-xl">{col.title}</h3>
                </div>
                <ol className="space-y-4">
                  {col.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">{step.title}</p>
                        <p className="text-sm text-muted-foreground">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {/* Orange call-to-action for subscribers; the plans get a light
          background so the plan cards and prices stay easy to read. */}
      <section
        className={
          user && hasSubscription
            ? "px-4 py-12 md:py-16 bg-primary text-primary-foreground"
            : "px-4 py-12 md:py-16 bg-brand-soft text-foreground"
        }
      >
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-3 text-2xl font-bold md:text-4xl">
            {t("cta.title")}
          </h2>
          <p
            className={
              user && hasSubscription
                ? "mb-6 text-lg opacity-90 md:mb-8"
                : "mb-6 text-lg text-muted-foreground md:mb-8"
            }
          >
            {homeStats?.serviceProvidersCount &&
            homeStats.serviceProvidersCount > 0
              ? t("cta.subtitle_1", { count: homeStats.serviceProvidersCount })
              : t("cta.subtitle_2")}
          </p>
          {user && hasSubscription ? (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary" className="h-12 px-6">
                <Link to="/post-service">{t("cta.post_service")}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-primary-foreground bg-transparent px-6 text-primary-foreground hover:bg-primary-foreground hover:text-primary-ink"
              >
                <Link to="/find-service">{t("cta.find_service")}</Link>
              </Button>
            </div>
          ) : (
            <div>
              <Suspense fallback={<div>Loading...</div>}>
                <ErrorBoundary fallback={<div>Something went wrong</div>}>
                  <SubscriptionsModal
                    user={user}
                    cardClassName="shadow-xl"
                    asDrawer={false}
                    switchClassName="transition-all bg-secondary text-muted-foreground px-4 py-2 rounded-full"
                  />
                </ErrorBoundary>
              </Suspense>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Home;
