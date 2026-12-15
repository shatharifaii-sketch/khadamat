import ErrorBoundary from "@/components/ErrorBoundary";
import UserProfileQueryError from "@/components/ErrorViews/UserProfileQueryError";
import ProfileLoading from "@/components/Profile/ProfileLoading";
import ProfileViewWrapper from "@/components/Profile/ProfileViewWrapper";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useAuth } from "@/contexts/AuthContext";
import { ChevronRight } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import {
  Link,
  Navigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

const UserProfilePage = () => {
  const { t } = useTranslation("profile");

  const { user } = useAuth();
  const { id: userId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();

  const serviceId = searchParams.get("serviceId");

  if (!userId) {
    throw new Error("User ID not found");
  }

  if (user?.id === userId) {
    return <Navigate to="/account" />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 md:py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/">
                {t("home")}
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>

          {serviceId && (
            <>
              <BreadcrumbSeparator>
                <ChevronRight className="rtl:rotate-180" />
              </BreadcrumbSeparator>

              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/find-service">
                    {t("find_services")}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>

              <BreadcrumbSeparator>
                <ChevronRight className="rtl:rotate-180" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link
                    to={`/find-service/${serviceId}`}
                    className="flex items-center justify-center"
                  >
                    {t("service")}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <Suspense fallback={<ProfileLoading />}>
        <ErrorBoundary fallback={<UserProfileQueryError />}>
          <ProfileViewWrapper userId={userId} />
        </ErrorBoundary>
      </Suspense>
    </div>
  );
};

export default UserProfilePage;
