import { GeneratedAvatar } from "@/components/GeneratedAvatar";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { PublicReview } from "@/hooks/UseServiceReviews";
import { StarIcon } from "lucide-react";

interface Props {
  review: PublicReview;
}

const ReviewCard = ({ review }: Props) => (
  <Card className="flex h-full flex-col gap-3 p-4 shadow-none transition-colors hover:border-primary/25 hover:bg-accent/20">
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {review?.reviewer.profile_image_url ? (
          <Avatar className="size-8">
            <AvatarImage src={review.reviewer.profile_image_url} />
          </Avatar>
        ) : (
          <GeneratedAvatar
            seed={review.reviewer.full_name}
            variant="initials"
            className="size-8"
          />
        )}
        <p className="truncate text-sm font-semibold">
          {review.reviewer.full_name}
        </p>
      </div>
      <div className="flex shrink-0 gap-0.5" dir="ltr" aria-label={`${review.rating}/5`}>
        {[...Array(5)].map((_, index) => (
          <StarIcon
            key={index}
            className={
              index < review.rating
                ? "size-3.5 fill-amber-400 stroke-amber-400"
                : "size-3.5 stroke-border"
            }
          />
        ))}
      </div>
    </div>
    <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
      {review.review_body}
    </p>
  </Card>
);

export default ReviewCard;
