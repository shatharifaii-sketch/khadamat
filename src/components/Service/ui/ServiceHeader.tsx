import { Badge } from "@/components/ui/badge";
import { CalendarCheck, Eye, Globe, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import ReviewsComponent from "./ReviewsComponent";

interface Props {
  title: string;
  categoryName: string;
  location?: string;
  isOnline?: boolean;
  views: number;
  averageRating: number;
  reviewCount: number;
  updatedAt: string;
  withAppointments?: boolean;
}

const ServiceHeader = ({
  title,
  categoryName,
  location,
  isOnline,
  views,
  averageRating,
  reviewCount,
  updatedAt,
  withAppointments,
}: Props) => {
  const { t, i18n } = useTranslation("services");

  const updated = updatedAt
    ? new Intl.DateTimeFormat(i18n.language === "ar" ? "ar" : "en", {
        dateStyle: "medium",
      }).format(new Date(updatedAt))
    : null;

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="soft" className="px-3 py-1 text-[13px]">
          {categoryName}
        </Badge>
        {withAppointments && (
          <Badge variant="success" className="px-3 py-1 text-[13px]">
            <CalendarCheck />
            {t("service.booking_available")}
          </Badge>
        )}
      </div>

      <h1 className="text-2xl leading-tight font-bold wrap-break-word md:text-3xl">
        {title}
      </h1>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        {isOnline ? (
          <span className="flex items-center gap-1.5">
            <Globe className="size-4" />
            {t("service.online")}
          </span>
        ) : (
          location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" />
              {t(location)}
            </span>
          )
        )}
        <ReviewsComponent
          avg_rating={averageRating}
          review_count={reviewCount}
          className="[&_svg]:size-4"
        />
        <span className="flex items-center gap-1.5">
          <Eye className="size-4" />
          {views}
        </span>
        {updated && (
          <span>{t("service.updated", { date: updated })}</span>
        )}
      </div>
    </header>
  );
};

export default ServiceHeader;
