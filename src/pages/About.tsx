import { Link } from "react-router-dom";
import {
  Users,
  Target,
  Heart,
  Shield,
  CheckCircle,
  Handshake,
  Lightbulb,
  Globe,
  Briefcase,
  LayoutGrid,
  Plus,
  Search,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHomeStats } from "@/hooks/useHomeStats";
import { useTranslation } from "react-i18next";

const IconTile = ({ icon: Icon }: { icon: React.ElementType }) => (
  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
    <Icon className="size-5" />
  </span>
);

const About = () => {
  const { t } = useTranslation("about");
  const { t: tHome } = useTranslation("home");
  const { data: homeStats, isLoading } = useHomeStats();

  const providers = homeStats?.serviceProvidersCount || 0;
  const published = homeStats?.publishedServicesCount || 0;
  const categoriesCount = homeStats?.categoriesWithServices?.length || 0;
  const isNewPlatform = !isLoading && providers < 10 && published < 20;

  const stats = [
    { icon: Users, value: providers, label: t("about.stats.service_provider") },
    { icon: Briefcase, value: published, label: t("about.stats.available_service") },
    { icon: LayoutGrid, value: categoriesCount, label: t("about.stats.service_category") },
  ];

  const features = [
    { icon: Shield, title: t("about.features.security.title"), description: t("about.features.security.description") },
    { icon: Users, title: t("about.features.network.title"), description: t("about.features.network.description") },
    { icon: CheckCircle, title: t("about.features.ease.title"), description: t("about.features.ease.description") },
  ];

  const values = [
    { icon: Handshake, title: t("about.values.trust.title"), description: t("about.values.trust.description") },
    { icon: Lightbulb, title: t("about.values.innovation.title"), description: t("about.values.innovation.description") },
    { icon: Globe, title: t("about.values.communication.title"), description: t("about.values.communication.description") },
  ];

  return (
    <>
      {/* Hero */}
      <section className="hero-backdrop px-4 pb-10 pt-12 md:pb-14 md:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold md:text-5xl">{t("about.hero.title")}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-xl">
            {t("about.hero.description")}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 pb-16 sm:px-6 md:space-y-20 lg:px-8">
        {/* Mission & vision */}
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {[
            { icon: Target, title: t("about.mission.title"), text: t("about.mission.description") },
            { icon: Heart, title: t("about.vision.title"), text: t("about.vision.description") },
          ].map((item) => (
            <Card key={item.title} className="space-y-3 p-6 shadow-sm md:p-7">
              <div className="flex items-center gap-3">
                <IconTile icon={item.icon} />
                <h2 className="text-xl font-semibold">{item.title}</h2>
              </div>
              <p className="leading-relaxed text-muted-foreground">{item.text}</p>
            </Card>
          ))}
        </div>

        {/* Stats */}
        <section className="space-y-6 text-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold md:text-3xl">
              {isNewPlatform ? t("about.stats.new_platform_title") : t("about.stats.stats_title")}
            </h2>
            {isNewPlatform && (
              <p className="mx-auto max-w-2xl text-muted-foreground">
                {t("about.stats.new_platform_description")}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3 md:gap-4">
            {stats.map((s) =>
              isLoading ? (
                <Skeleton key={s.label} className="h-28 rounded-xl" />
              ) : (
                <div key={s.label} className="rounded-xl border bg-card p-5 shadow-xs">
                  <s.icon className="mx-auto size-6 text-primary-ink" />
                  <p className="mt-2 text-3xl font-bold">
                    {s.value === 0 ? t("about.stats.coming_soon") : `${s.value}+`}
                  </p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              ),
            )}
          </div>
        </section>

        {/* Why us */}
        <section className="space-y-6">
          <h2 className="text-center text-2xl font-bold md:text-3xl">{t("about.features.title")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className="flex items-start gap-4 p-5 shadow-sm">
                <IconTile icon={f.icon} />
                <div className="min-w-0">
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Story */}
        <section className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-10">
          <h2 className="text-2xl font-bold md:text-3xl">{t("about.story.title")}</h2>
          <div className="space-y-4 text-base leading-relaxed text-foreground/85 md:text-lg">
            <p>{t("about.story.paragraph_1")}</p>
            <p>{t("about.story.paragraph_2")}</p>
            <p>
              {isNewPlatform
                ? t("about.story.new_platform_paragraph")
                : t("about.story.existing_platform_paragraph")}
            </p>
          </div>
        </section>

        {/* Values */}
        <section className="space-y-6">
          <h2 className="text-center text-2xl font-bold md:text-3xl">{t("about.values.title")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {values.map((v) => (
              <Card key={v.title} className="p-6 text-center shadow-sm">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <v.icon className="size-6" />
                </span>
                <h3 className="mt-3 text-lg font-semibold">{v.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{v.description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="rounded-2xl bg-brand-soft px-6 py-10 text-center md:py-12">
          <h2 className="text-2xl font-bold md:text-3xl">{tHome("cta.title")}</h2>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11">
              <Link to="/find-service">
                <Search />
                {tHome("hero.find_service")}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11">
              <Link to="/post-service">
                <Plus />
                {tHome("hero.post_service")}
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </>
  );
};

export default About;
