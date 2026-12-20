import { Tables } from "@/integrations/supabase/types";
import { Avatar, AvatarImage } from "../ui/avatar";
import { GeneratedAvatar } from "../GeneratedAvatar";
import { Button } from "../ui/button";
import { Pen } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  user: Tables<"profiles">;
  /** Shows an "edit profile" button when given. */
  onEdit?: () => void;
}

const MainUserDetails = ({ user, onEdit }: Props) => {
  const { t } = useTranslation("account");
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {user.profile_image_url ? (
        <Avatar className="size-20 ring-4 ring-accent md:size-24">
          <AvatarImage src={user.profile_image_url} className="object-cover" />
        </Avatar>
      ) : (
        <GeneratedAvatar
          seed={user.full_name}
          variant="initials"
          className="size-20 ring-4 ring-accent md:size-24"
        />
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">
          {user.full_name}
        </h1>
        {user.bio && (
          <p className="line-clamp-2 max-w-2xl text-muted-foreground">
            {user.bio}
          </p>
        )}
      </div>
      {onEdit && (
        <Button variant="outline" size="sm" onClick={onEdit} className="w-fit">
          <Pen />
          {t("edit_profile_button")}
        </Button>
      )}
    </div>
  );
};

export default MainUserDetails;
