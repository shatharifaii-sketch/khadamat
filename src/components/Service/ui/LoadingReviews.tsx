import { Skeleton } from "@/components/ui/skeleton";

const LoadingReviews = () => (
  <div className="space-y-4" role="status" aria-busy="true">
    <Skeleton className="h-6 w-40" />
    <div className="grid gap-3 sm:grid-cols-2">
      {[0, 1].map((i) => (
        <div key={i} className="space-y-3 rounded-xl border p-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  </div>
);

export default LoadingReviews;
