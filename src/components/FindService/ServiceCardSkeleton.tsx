import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Mirrors EnhancedServiceCard so the page doesn't jump when data arrives. */
const ServiceCardSkeleton = ({ className }: { className?: string }) => (
  <Card className={cn("flex flex-col overflow-hidden shadow-sm", className)} aria-hidden>
    <Skeleton className="aspect-[16/10] w-full rounded-none" />
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-4/5" />
        <div className="flex items-center gap-2">
          <Skeleton className="size-5 rounded-full" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <Skeleton className="h-3 w-1/2" />
      <div className="mt-auto flex items-center justify-between border-t pt-3">
        <div className="space-y-1.5">
          <Skeleton className="h-2.5 w-10" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  </Card>
);

export default ServiceCardSkeleton;
