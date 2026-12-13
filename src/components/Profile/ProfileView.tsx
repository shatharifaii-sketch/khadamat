import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, BadgeCheck, CalendarDays, Eye, LayoutGrid, MapPin, Star } from "lucide-react";
import ContactOptions from "../Chat/ui/ContactOptions";
import ReportDrawer from "../ReportDrawer";
import { useAuth } from "@/contexts/AuthContext";
import { validateWhatsappPhone } from "@/lib/utils";
import { UserProfile } from "@/hooks/useProfile";
import type { PublicService } from "@/hooks/usePublicServices";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Avatar, AvatarImage } from "../ui/avatar";
import { GeneratedAvatar } from "../GeneratedAvatar";
import { EmptyState } from "../ui/empty-state";
import EnhancedServiceCard from "../FindService/EnhancedServiceCard";

interface Props {
  profile: UserProfile;
  services: PublicService[];
}

const Stat = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
      <Icon className="size-[18px]" />
    </span>
    <div className="min-w-0">
      <p className="text-lg font-bold leading-tight">{value}</p>
      <p className="truncate text-xs text-muted-foreground">{label}</p>
    </div>
  </div>
);

const ProfileView = ({ profile, services }: Props) => {
  const { t, i18n } = useTranslation("profile");
  const { user } = useAuth();
  const [isConvo, setIsConvo] = useState<boolean>(false);
  const [convoId, setConvoId] = useState<string>(null);

  const validWA = validateWhatsappPhone(profile.phone);

  const totalViews = services.reduce((sum, s) => sum + (s.views ?? 0), 0);
  const totalReviews = services.reduce((sum, s) => sum + (s.review_count ?? 0), 0);
  const avgRating =
    totalReviews > 0
      ? services.reduce((sum, s) => sum + (s.average_rating ?? 0) * (s.review_count ?? 0), 0) /
        totalReviews
      : 0;

  const memberSince = profile.created_at
    ? new Intl.DateTimeFormat(i18n.language === "ar" ? "ar" : "en", {
        month: "long",
        year: "numeric",
      }).format(new Date(profile.created_at))
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <Card className="overflow-hidden shadow-sm">
        <div className="hero-backdrop h-24 md:h-28" aria-hidden />
        <div className="flex flex-col gap-4 px-5 pb-5 md:flex-row md:items-end md:justify-between md:px-6 md:pb-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-5">
            <div className="-mt-12 w-fit rounded-full bg-card p-1 shadow-sm md:-mt-14">
              {profile.profile_image_url ? (
                <Avatar className="size-24 md:size-28">
                  <AvatarImage src={profile.profile_image_url} className="object-cover" />
                </Avatar>
              ) : (
                <GeneratedAvatar
                  seed={profile.full_name}
                  variant="initials"
                  className="size-24 md:size-28"
                />
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">
                  {profile.full_name}
                </h1>
                {(profile.is_service_provider || services.length > 0) && (
                  <Badge variant="soft">
                    <BadgeCheck />
                    {t("service_provider")}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {profile.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" />
                    {t(profile.location)}
                  </span>
                )}
                {!!profile.experience_years && (
                  <span className="flex items-center gap-1.5">
                    <Award className="size-4" />
                    {t("experience_value", { count: profile.experience_years })}
                  </span>
                )}
                {memberSince && (
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4" />
                    {t("member_since", { date: memberSince })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {user?.id !== profile.id && (
            <div className="flex w-full gap-2 md:w-auto">
              <ContactOptions
                className="h-10 flex-1 md:min-w-40"
                providerId={profile.id}
                userId={user?.id}
                providerName={profile.full_name}
                convoId={convoId}
                isConvo={isConvo}
                setConvoId={setConvoId}
                setIsConvo={setIsConvo}
                phone={profile.phone}
                whatsappNumber={validWA.valid ? validWA.formatted : null}
              />
              <ReportDrawer
                itemId={profile?.id}
                itemType="user"
                itemLabel={profile?.full_name}
              />
            </div>
          )}
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat icon={LayoutGrid} label={t("stats.services")} value={services.length} />
        <Stat icon={Eye} label={t("stats.views")} value={totalViews} />
        <Stat
          icon={Star}
          label={t("stats.rating", { count: totalReviews })}
          value={totalReviews > 0 ? avgRating.toFixed(1) : "–"}
        />
      </div>

      {/* About */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("about")}</h2>
        {profile.bio ? (
          <p className="max-w-3xl whitespace-pre-line leading-relaxed text-foreground/85">
            {profile.bio}
          </p>
        ) : (
          <p className="text-muted-foreground">{t("no_bio")}</p>
        )}
      </section>

      {/* Services */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          {t("services.title")}
          <span className="ms-2 text-sm font-normal text-muted-foreground">
            ({services.length})
          </span>
        </h2>
        {services.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <EnhancedServiceCard key={service.id} service={service} showContact={false} />
            ))}
          </div>
        ) : (
          <EmptyState size="inline" icon={LayoutGrid} title={t("services.empty")} />
        )}
      </section>
    </div>
  );
};

export default ProfileView;
