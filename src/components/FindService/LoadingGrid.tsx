import ServiceCardSkeleton from "./ServiceCardSkeleton";

/** Same grid as the results on /find-service. */
const LoadingGrid = ({ count = 8 }: { count?: number }) => (
  <div
    role="status"
    aria-busy="true"
    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4"
  >
    {Array.from({ length: count }, (_, i) => (
      <ServiceCardSkeleton key={i} />
    ))}
  </div>
);

export default LoadingGrid;
