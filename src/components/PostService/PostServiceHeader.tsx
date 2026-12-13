import { useTranslation } from "react-i18next";

interface PostServiceHeaderProps {
  children?: React.ReactNode;
  isEditMode?: boolean;
}

const PostServiceHeader = ({ children, isEditMode }: PostServiceHeaderProps) => {
  const { t } = useTranslation("services");
  return (
    <div className="mb-6 space-y-4 md:mb-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold md:text-3xl">
          {isEditMode ? t("post_service.edit_service_title") : t("post_service.post_service_title")}
        </h1>
        <p className="text-muted-foreground md:text-lg">
          {t("post_service.post_service_description")}
        </p>
      </div>
      {children}
    </div>
  );
};

export default PostServiceHeader;
