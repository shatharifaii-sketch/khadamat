import { useCategoryServices } from "@/hooks/useServices";
import { useTranslation } from "react-i18next";
import ServiceCard from "./ServiceCard";

interface Props {
  category: string;
  serviceId: string;
}

/** "More in this category" row under a service. Hidden when there's nothing. */
const CategoryServices = ({ category, serviceId }: Props) => {
  const { t } = useTranslation("services");
  const data = useCategoryServices(category, serviceId);

  if (!data?.length) return null;

  return (
    <section className="space-y-4 border-t pt-10">
      <h2 className="text-xl font-semibold">{t("service.related")}</h2>
      <ul className="-mx-1 flex items-stretch gap-4 overflow-x-auto scrollbar-hide snap-x px-1 pb-4">
        {data.slice(0, 12).map((service) => (
          <li key={service.id} className="flex snap-start">
            <ServiceCard service={service} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default CategoryServices;
