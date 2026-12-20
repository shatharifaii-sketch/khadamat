import { Skeleton } from "../ui/skeleton";
import ServiceCardSkeleton from "../FindService/ServiceCardSkeleton";

const ProfileLoading = () => (
  <div className="space-y-8" role="status" aria-busy="true">
    <div className="overflow-hidden rounded-xl border">
      <Skeleton className="h-24 rounded-none md:h-28" />
      <div className="flex items-end gap-5 px-5 pb-5 md:px-6">
        <Skeleton className="-mt-12 size-24 rounded-full border-4 border-card md:size-28" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Skeleton className="h-16 rounded-lg" />
      <Skeleton className="h-16 rounded-lg" />
      <Skeleton className="h-16 rounded-lg" />
    </div>
    <div className="space-y-2">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-4 w-full max-w-3xl" />
      <Skeleton className="h-4 w-2/3 max-w-3xl" />
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <ServiceCardSkeleton />
      <ServiceCardSkeleton />
      <ServiceCardSkeleton />
    </div>
  </div>
);

export default ProfileLoading;
