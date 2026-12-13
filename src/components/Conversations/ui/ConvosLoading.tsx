import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ConvosLoading = () => (
  <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:px-6 md:py-10" role="status" aria-busy="true">
    <Skeleton className="h-8 w-40" />
    <Card className="divide-y overflow-hidden shadow-sm">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </Card>
  </div>
);

export default ConvosLoading;
