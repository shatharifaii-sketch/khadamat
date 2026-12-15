import { useState } from "react";
import ReviewCard from "./ReviewCard";
import { useServiceReviews } from "@/hooks/UseServiceReviews";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import ReviewDialog from "./ReviewDialog";
import { MessageSquareText, Plus, StarIcon } from "lucide-react";
import CreateReviewForm from "./CreateReviewForm";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface Props {
  serviceId: string;
}

const INITIAL = 4;

const Reviews = ({ serviceId }: Props) => {
  const { t } = useTranslation("services");
  const { reviews, userAllowed } = useServiceReviews(serviceId);
  const [creatingReview, setCreatingReview] = useState<boolean>(false);
  const [showAll, setShowAll] = useState(false);

  const average =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + (r.rating ?? 0), 0) / reviews.length
      : 0;
  const visible = showAll ? reviews : reviews.slice(0, INITIAL);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">{t("service.reviews.title")}</h2>
          {reviews.length > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium">
              <StarIcon className="size-3.5 fill-amber-400 stroke-amber-400" />
              {average.toFixed(1)}
              <span className="text-muted-foreground">({reviews.length})</span>
            </span>
          )}
        </div>

        {userAllowed && (
          <Dialog open={creatingReview} onOpenChange={setCreatingReview}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus />
                {t("service.reviews.add_review")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <CreateReviewForm
                closeForm={() => setCreatingReview(false)}
                serviceId={serviceId}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          size="inline"
          icon={MessageSquareText}
          title={t("service.reviews.no_reviews")}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {visible.map((review) => (
              <Dialog key={review.id}>
                <DialogTrigger className="h-full w-full rounded-xl text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                  <ReviewCard review={review} />
                </DialogTrigger>
                <DialogContent>
                  <ReviewDialog closeDialog={() => undefined} review={review} />
                </DialogContent>
              </Dialog>
            ))}
          </div>
          {reviews.length > INITIAL && !showAll && (
            <Button variant="ghost" className="w-full" onClick={() => setShowAll(true)}>
              {t("service.reviews.show_more", { count: reviews.length - INITIAL })}
            </Button>
          )}
        </>
      )}
    </section>
  );
};

export default Reviews;
