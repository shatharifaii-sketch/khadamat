import { Button } from "@/components/ui/button";
import { EmptyState as EmptyStateBase } from "@/components/ui/empty-state";
import { SearchX, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface EmptyStateProps {
  onClearFilters: () => void;
}

const EmptyState = ({ onClearFilters }: EmptyStateProps) => {
  const { t } = useTranslation("services");
  return (
    <EmptyStateBase
      icon={SearchX}
      title={t("find_service.no_results")}
      description={t("find_service.no_results_description")}
      action={
        <Button variant="outline" onClick={onClearFilters}>
          <X />
          {t("find_service.clear_filters")}
        </Button>
      }
    />
  );
};

export default EmptyState;
