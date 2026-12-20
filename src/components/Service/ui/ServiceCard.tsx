import EnhancedServiceCard from "@/components/FindService/EnhancedServiceCard";
import type { PublicService } from "@/hooks/usePublicServices";

interface ServiceCardProps {
  service: PublicService;
}

/** Compact card for "related services" rows: same design, no contact button. */
const ServiceCard = ({ service }: ServiceCardProps) => (
  <EnhancedServiceCard
    service={service}
    showContact={false}
    className="h-full w-64 shrink-0 sm:w-72"
  />
);

export default ServiceCard;
