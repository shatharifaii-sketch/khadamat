import AiChat from "@/components/AiChat";
import Navigation from "@/components/Navigation";
import useWebAnalytics from "@/hooks/useWebAnalytics";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";

const UserLayout = () => {
  //useWebsiteAnalytics();
  useWebAnalytics();
  const { t } = useTranslation("navbar");
  return (
    <div className="min-h-screen bg-background">
      {/* Keyboard users can jump past the header */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        {t("skip_to_content")}
      </a>
      <Navigation />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      {/* <AiChat /> */}
    </div>
  )
}

export default UserLayout