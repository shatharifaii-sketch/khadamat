import { useTranslation } from "react-i18next";
import TopCategoriesList from "./components/TopCategoriesList";
import HomeSection from "./HomeSection";

const TopCategoriesWrapper = () => {
  const { t } = useTranslation("home");
  return (
    <HomeSection
      title={t("top_categories.title")}
      description={t("top_categories.description")}
    >
      <TopCategoriesList />
    </HomeSection>
  );
};

export default TopCategoriesWrapper;
