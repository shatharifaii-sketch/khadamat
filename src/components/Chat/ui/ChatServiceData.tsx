import React from "react";
import { ChatServiceProps } from "../ChatLayout";
import { ServiceImageProps } from "@/hooks/useServices";
import { MapPin, Paperclip } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";

interface Props {
  service: ChatServiceProps;
  images?: ServiceImageProps[];
  setAttachment: React.Dispatch<React.SetStateAction<string | null>>;
}

/** Service summary next to the chat; photos can be attached to a message. */
const ChatServiceData = ({ service, images, setAttachment }: Props) => {
  const { t } = useTranslation("chat");
  const photos = (images ?? []).filter((i) => i.type !== "video");

  return (
    <Card className="space-y-4 p-4 shadow-sm">
      <div className="space-y-1">
        <Link
          to={`/find-service/${service.id}`}
          className="line-clamp-2 text-lg font-semibold transition-colors hover:text-primary-ink"
        >
          {service.title}
        </Link>
        <p className="font-semibold text-primary-ink">{service.price_range}</p>
        {service.location && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5" />
            {t(service.location)}
          </p>
        )}
      </div>

      {photos.length > 0 && (
        <div className="space-y-2 border-t pt-4">
          <p className="text-xs text-muted-foreground">{t("add_attachment")}</p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((image) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setAttachment(image.url)}
                aria-label={`${t("add_attachment")}: ${image.name ?? ""}`}
                className="group relative aspect-square overflow-hidden rounded-md border bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img
                  src={image.url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-foreground/40 text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Paperclip className="size-5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

export default ChatServiceData;
