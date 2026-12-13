import { Link, useParams } from "react-router-dom";
import { Suspense } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ServiceViewWrapper } from "@/components/Service/ServiceViewWrapper";
import ServiceLoading from "@/components/Service/ServiceLoading";
import Reviews from "@/components/Service/ui/Reviews";
import LoadingReviews from "@/components/Service/ui/LoadingReviews";
import ReviewQueryError from "@/components/ErrorViews/ReviewQueryError";
import ServiceQueryError from "@/components/ErrorViews/ServiceQueryError";
import { useTranslation } from "react-i18next";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ChevronRight } from "lucide-react";

const ServicePage = () => {
  const { t } = useTranslation("services");
  const { id: serviceId } = useParams<{ id: string }>();

  if (!serviceId) {
    throw new Error("Service ID not found");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 md:py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/">{t("home")}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="rtl:rotate-180" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/find-service">{t("find_services")}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Suspense fallback={<ServiceLoading />}>
        <ErrorBoundary fallback={<ServiceQueryError />}>
          <ServiceViewWrapper serviceId={serviceId}>
            <Suspense fallback={<LoadingReviews />}>
              <ErrorBoundary fallback={<ReviewQueryError />}>
                <Reviews serviceId={serviceId} />
              </ErrorBoundary>
            </Suspense>
          </ServiceViewWrapper>
        </ErrorBoundary>
      </Suspense>
    </div>
  );
};

export default ServicePage;
