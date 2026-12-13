import { SavedService } from "@/hooks/useProfile";
import { Card } from "../ui/card";
import { useTranslation } from "react-i18next";
import { BookmarkX, Globe, MapPin } from "lucide-react";
import { Button } from "../ui/button";
import { Link } from "react-router-dom";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../ui/tooltip";

interface Props {
  service: SavedService["service"];
  remSavedService: () => void;
  isRemoving: boolean;
}

const SavedServiceComponent = ({ service, remSavedService, isRemoving }: Props) => {
  const { t } = useTranslation("account");

  return (
    <Card className="flex items-start gap-3 p-4 shadow-none transition-colors hover:border-primary/25">
      <div className="min-w-0 flex-1 space-y-1.5">
        <Link
          to={`/find-service/${service.id}`}
          className="line-clamp-1 font-semibold transition-colors hover:text-primary-ink"
        >
          {service.title}
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            {service.is_online ? (
              <Globe className="size-3.5" />
            ) : (
              <MapPin className="size-3.5" />
            )}
            {service.is_online
              ? t("saved_service.is_online")
              : t(service.location || "")}
          </span>
          {service.price_range && (
            <span className="font-medium text-primary-ink">
              {service.price_range}
            </span>
          )}
        </div>
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isRemoving}
            onClick={remSavedService}
            aria-label={t("saved_service.remove_service")}
            className="text-muted-foreground hover:text-destructive"
          >
            <BookmarkX />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("saved_service.remove_service")}</TooltipContent>
      </Tooltip>
    </Card>
  );
};

export default SavedServiceComponent;
