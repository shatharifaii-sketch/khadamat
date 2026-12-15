import { useProfile } from "@/hooks/useProfile";
import { useTranslation } from "react-i18next";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "react-router-dom";
import SavedServiceComponent from "./SavedServiceComponent";

interface Props {
  userId: string;
}

const SavedServices = (_props: Props) => {
  const { t } = useTranslation("account");
  const { savedServices, removeSavedService, isRemoving } = useProfile();

  if (!savedServices || savedServices.length === 0) {
    return (
      <EmptyState
        size="inline"
        icon={Bookmark}
        title={t("no_saved_services")}
        description={t("no_saved_services_description")}
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/find-service">{t("browse_services")}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {savedServices.map((ss) => (
        <SavedServiceComponent
          key={ss.id}
          service={ss.service}
          remSavedService={() => removeSavedService(ss.id)}
          isRemoving={isRemoving}
        />
      ))}
    </div>
  );
};

export default SavedServices;
