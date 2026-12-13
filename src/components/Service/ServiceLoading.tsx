import { Skeleton } from "../ui/skeleton";

/** Mirrors the service page layout while it loads. */
const ServiceLoading = () => (
  <div
    role="status"
    aria-busy="true"
    className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-10"
  >
    <div className="space-y-5">
      <Skeleton className="aspect-[16/10] w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="space-y-2 pt-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
    <div className="space-y-4">
      <Skeleton className="h-52 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  </div>
);

export default ServiceLoading;
