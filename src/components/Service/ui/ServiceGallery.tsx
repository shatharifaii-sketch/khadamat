import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useServiceImages } from "@/hooks/useServices";
import { VideoPlayer } from "@/components/VideoPlayer";
import { cn } from "@/lib/utils";
import ServiceCover from "./ServiceCover";

interface Props {
  serviceId: string;
  category: string;
  categoryName: string;
  title: string;
}

/**
 * Media viewer for the service page: one large stage plus a thumbnail strip.
 * Images keep their full frame (object-contain) because they are usually
 * work samples; a blurred copy fills the space behind them. With no media we
 * show the same branded placeholder as the service cards.
 */
const ServiceGallery = ({ serviceId, category, categoryName, title }: Props) => {
  const { t } = useTranslation("services");
  const raw = useServiceImages(serviceId);
  const media = useMemo(
    () =>
      [...(raw ?? [])].sort(
        (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999),
      ),
    [raw],
  );
  const [index, setIndex] = useState(0);

  if (media.length === 0) {
    return (
      <ServiceCover
        category={category}
        categoryName={categoryName}
        alt={title}
        className="rounded-xl border"
      />
    );
  }

  const safeIndex = Math.min(index, media.length - 1);
  const current = media[safeIndex];
  const go = (delta: number) =>
    setIndex((i) => (i + delta + media.length) % media.length);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border bg-muted">
        {current.type === "video" ? (
          <div className="flex size-full items-center justify-center bg-foreground/90 p-2">
            <VideoPlayer
              key={current.id}
              id={current.id}
              url={current.url}
              thumbnail={current.thumbnail_url}
              className="border-0"
            />
          </div>
        ) : (
          <>
            <img
              src={current.url}
              alt=""
              aria-hidden
              className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl"
            />
            <img
              key={current.id}
              src={current.url}
              alt={current.name ?? title}
              className="relative size-full object-contain"
            />
          </>
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t("service.previous")}
              className="absolute start-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md backdrop-blur-sm transition hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="size-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t("service.next")}
              className="absolute end-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md backdrop-blur-sm transition hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="size-5 rtl:rotate-180" />
            </button>
            <span className="absolute bottom-3 end-3 rounded-full bg-foreground/60 px-2.5 py-1 text-xs font-medium text-background backdrop-blur-sm">
              {t("service.images_count", {
                current: safeIndex + 1,
                count: media.length,
              })}
            </span>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {media.map((m, i) => {
            const thumb = m.type === "video" ? m.thumbnail_url : m.url;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t("service.images_count", {
                  current: i + 1,
                  count: media.length,
                })}
                aria-current={i === safeIndex}
                className={cn(
                  "relative size-16 shrink-0 overflow-hidden rounded-md border-2 bg-muted transition",
                  i === safeIndex
                    ? "border-primary"
                    : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                )}
                {m.type === "video" && (
                  <span className="absolute inset-0 flex items-center justify-center bg-foreground/25 text-background">
                    <Play className="size-4 fill-current" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ServiceGallery;
