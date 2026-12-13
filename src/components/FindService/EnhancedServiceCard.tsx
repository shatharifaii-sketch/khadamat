import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Eye } from "lucide-react";
import ContactOptions from "@/components/Chat/ui/ContactOptions";
import { useServiceViews } from "@/hooks/useServiceViews";

import { categories } from "@/components/FindService/ServiceCategories";
import type { PublicService } from "@/hooks/usePublicServices";
import { cn } from "@/lib/utils";
import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";
import ReviewsComponent from "../Service/ui/ReviewsComponent";
import ServiceCover from "../Service/ui/ServiceCover";

interface EnhancedServiceCardProps {
  service: PublicService;
  /** Hide the contact button (e.g. compact "related services" rows). */
  showContact?: boolean;
  className?: string;
}

const EnhancedServiceCard = ({
  service,
  showContact = true,
  className,
}: EnhancedServiceCardProps) => {
  const { t } = useTranslation("services");
  const { incrementView } = useServiceViews();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [isConvo, setIsConvo] = useState<boolean>(false);
  const [convoId, setConvoId] = useState<string>(null);

  const categoryLabel =
    categories.find((cat) => cat.value === service.category)?.label ||
    service.category;
  const categoryName = t(categoryLabel);
  const publisherName = service.publisher?.full_name ?? "";

  const handleViewService = () => {
    incrementView(service.id);
    navigate(`/find-service/${service.id}`);
  };

  return (
    <Card
      className={cn(
        "group relative flex flex-col overflow-hidden shadow-sm transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg",
        className,
      )}
    >
      {/* Cover: the whole area is a link to the service */}
      <button
        type="button"
        onClick={handleViewService}
        aria-label={service.title}
        className="relative block w-full text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <ServiceCover
          media={service.media}
          category={service.category}
          categoryName={categoryName}
          alt={service.title}
        />
        <Badge
          variant="outline"
          className="absolute start-3 top-3 border-transparent bg-card/90 text-foreground shadow-xs backdrop-blur-sm"
        >
          {categoryName}
        </Badge>
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold leading-snug">
            <button
              type="button"
              onClick={handleViewService}
              className="line-clamp-2 text-start wrap-break-word transition-colors hover:text-primary-ink focus-visible:outline-hidden focus-visible:underline"
            >
              {service.title}
            </button>
          </h3>

          {service.publisher?.id && (
            <NavLink
              to={`/profile/${service.publisher.id}`}
              className="flex w-fit max-w-full items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary-ink"
            >
              <Avatar className="size-5">
                <AvatarImage
                  src={service.publisher.profile_image_url}
                  alt=""
                />
                <AvatarFallback className="bg-accent text-[10px] font-semibold text-accent-foreground">
                  {publisherName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">{publisherName}</span>
            </NavLink>
          )}
        </div>

        {service.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {service.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {service.location && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5 shrink-0" />
              {t(service.location)}
            </span>
          )}
          <ReviewsComponent
            review_count={service.review_count}
            avg_rating={service.average_rating}
            className="[&_svg]:size-3.5"
          />
          <span className="flex items-center gap-1">
            <Eye className="size-3.5 shrink-0" />
            {service.views}
          </span>
        </div>

        {/* Footer pinned to the bottom so cards of different heights align */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              {t("find_service.card.price")}
            </p>
            <p className="truncate font-semibold text-primary-ink">
              {service.price_range}
            </p>
          </div>
          {showContact && (
            <ContactOptions
              className="shrink-0"
              serviceId={service.id}
              providerId={service.user_id}
              serviceName={service.title}
              providerName={publisherName || "مقدم الخدمة"}
              email={service.email}
              phone={service.phone}
              isConvo={isConvo}
              setIsConvo={setIsConvo}
              convoId={convoId}
              setConvoId={setConvoId}
              userId={user?.id}
              publisherId={service.publisher?.id}
            />
          )}
        </div>
      </div>
    </Card>
  );
};

export default EnhancedServiceCard;
