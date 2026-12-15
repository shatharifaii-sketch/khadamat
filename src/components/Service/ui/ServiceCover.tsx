import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import { categories } from "@/components/FindService/ServiceCategories";
import type { ServiceCoverMedia } from "@/hooks/usePublicServices";
import { cn } from "@/lib/utils";

interface ServiceCoverProps {
  media?: ServiceCoverMedia[] | null;
  category: string;
  /** Already-translated category name, shown on the placeholder. */
  categoryName: string;
  alt: string;
  className?: string;
}

/** First image by display_order; falls back to a video's thumbnail. */
const pickCover = (media?: ServiceCoverMedia[] | null) => {
  if (!media?.length) return null;
  const sorted = [...media].sort(
    (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999),
  );
  const image = sorted.find((m) => m.type !== "video" && m.url);
  if (image) return { src: image.url, isVideo: false };
  const video = sorted.find((m) => m.type === "video" && m.thumbnail_url);
  if (video) return { src: video.thumbnail_url as string, isVideo: true };
  return null;
};

/**
 * Cover area of a service card. Many providers don't upload images, so when
 * there is none (or it fails to load) we show a calm branded tile with the
 * category icon instead of an empty box. Same aspect ratio either way, so
 * cards in a grid line up.
 */
const ServiceCover = ({
  media,
  category,
  categoryName,
  alt,
  className,
}: ServiceCoverProps) => {
  const cover = useMemo(() => pickCover(media), [media]);
  const [failed, setFailed] = useState(false);
  const Icon =
    categories.find((c) => c.value === category)?.icon ??
    categories[categories.length - 1].icon;

  const showImage = cover && !failed;

  return (
    <div
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden bg-muted",
        className,
      )}
    >
      {showImage ? (
        <>
          <img
            src={cover.src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {cover.isVideo && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-foreground/55 text-background backdrop-blur-sm">
                <Play className="size-5 translate-x-px fill-current" />
              </span>
            </span>
          )}
        </>
      ) : (
        <div
          aria-hidden
          className="service-cover-placeholder flex size-full flex-col items-center justify-center gap-2 text-brand-soft-foreground"
        >
          <span className="flex size-12 items-center justify-center rounded-xl bg-card/80 shadow-xs ring-1 ring-primary/10 transition-transform duration-300 group-hover:-translate-y-0.5">
            <Icon className="size-6" strokeWidth={1.75} />
          </span>
          <span className="max-w-[80%] truncate text-xs font-medium opacity-80">
            {categoryName}
          </span>
        </div>
      )}
    </div>
  );
};

export default ServiceCover;
