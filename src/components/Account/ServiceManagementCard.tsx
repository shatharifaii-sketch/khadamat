import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Pencil, Eye, MessagesSquare } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ServiceStatusIndicator from "./ServiceStatusIndicator";
import { useServiceAnalytics } from "@/hooks/useServiceAnalytics";
import { useTranslation } from "react-i18next";

interface Service {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  phone: string;
  views: number;
  status: string;
  created_at: string;
}

interface ServiceManagementCardProps {
  service: Service;
  canPost: boolean;
}

const ServiceManagementCard = ({ service, canPost }: ServiceManagementCardProps) => {
  const { t, i18n } = useTranslation("account");
  const navigate = useNavigate();

  const { data: analyticsData, isLoading: analyticsLoading } =
    useServiceAnalytics(service.id);

  const isNewlyPublished = () => {
    const hours =
      (Date.now() - new Date(service.created_at).getTime()) / (1000 * 3600);
    return hours <= 24 && service.status === "published";
  };

  const views = analyticsLoading ? "…" : analyticsData?.totalViews || service.views;
  const contacts = analyticsLoading ? "…" : analyticsData?.totalContacts || 0;
  const isPublished = service.status === "published";

  return (
    <Card className="flex flex-col gap-4 p-4 shadow-none transition-colors hover:border-primary/25">
      <div className="space-y-2">
        <ServiceStatusIndicator
          status={service.status}
          views={analyticsData?.totalViews || service.views}
          isNewlyPublished={isNewlyPublished()}
        />
        <h3 className="font-semibold leading-snug">
          {isPublished ? (
            <Link
              to={`/find-service/${service.id}`}
              className="transition-colors hover:text-primary-ink"
            >
              {service.title}
            </Link>
          ) : (
            service.title
          )}
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {service.description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-md bg-muted/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Eye className="size-3.5" />
            {t("service_card.views")}
          </p>
          <p className="font-semibold">{views}</p>
        </div>
        <div className="rounded-md bg-muted/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MessagesSquare className="size-3.5" />
            {t("service_card.contact")}
          </p>
          <p className="font-semibold">{contacts}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {t(service.location)}
        </span>
        <span className="flex items-center gap-1.5">
          <Calendar className="size-3.5" />
          {t("service_card.published_at")}{" "}
          {new Date(service.created_at).toLocaleDateString(
            i18n.language === "ar" ? "ar" : "en-US",
          )}
        </span>
      </div>

      <Button
        onClick={() => navigate(`/post-service?edit=${service.id}`)}
        variant="outline"
        size="sm"
        className="mt-auto w-full"
        disabled={!canPost}
      >
        <Pencil />
        {t("service_card.edit_service")}
      </Button>
    </Card>
  );
};

export default ServiceManagementCard;
