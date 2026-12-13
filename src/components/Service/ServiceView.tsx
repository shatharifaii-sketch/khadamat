import ServiceHeader from "./ui/ServiceHeader";
import ServiceDataCard from "./ui/ServiceDataCard";
import ServiceGallery from "./ui/ServiceGallery";
import CategoryServices from "./ui/CategoryServices";
import ContactOptions from "../Chat/ui/ContactOptions";
import { NavLink } from "react-router-dom";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Skeleton } from "../ui/skeleton";
import { Bookmark, ChevronRight, Mail, MessageCircle, Phone } from "lucide-react";
import ReportDrawer from "../ReportDrawer";
import { Conversation } from "@/hooks/useConversations";
import { ServiceLink } from "../PostService/ServiceLinks";
import { Json } from "@/integrations/supabase/types";
import { useTranslation } from "react-i18next";
import { useServices } from "@/hooks/useServices";
import { Suspense } from "react";
import ErrorBoundary from "../ErrorBoundary";
import { categories } from "../FindService/ServiceCategories";
import { GeneratedAvatar } from "../GeneratedAvatar";
import { Avatar, AvatarImage } from "../ui/avatar";

export interface ServiceViewProps {
  id: string;
  title: string;
  category: string;
  description: string;
  price_range: string;
  location: string;
  phone: string;
  email: string;
  experience?: string;
  views: number;
  created_at: string;
  user_id: string;
  is_online?: boolean;
  links: ServiceLink[] | [] | Json;
  whatsapp_number?: string;
  updated_at: string;
  publisher: {
    id: string;
    full_name: string;
    profile_image_url: string;
  };
  average_rating: number;
  review_count: number;
  with_appointments: boolean;
}

interface Props {
  service: ServiceViewProps;
  conversation?: Conversation;
  isConvo: boolean;
  convoId: string | null;
  setConvoId: (id: string | null) => void;
  setIsConvo: (isConvo: boolean) => void;
  userId: string;
  isSaved: boolean;
  /** Rendered in the main column under the details (the reviews). */
  children?: React.ReactNode;
}

const ServiceView = ({
  service,
  isConvo,
  convoId,
  setConvoId,
  setIsConvo,
  userId,
  isSaved,
  children,
}: Props) => {
  const { t } = useTranslation("services");
  const { saveService, isSavingService } = useServices();

  const categoryLabel =
    categories.find((c) => c.value === service.category)?.label ??
    service.category;
  const categoryName = t(categoryLabel);
  const publisher = service.publisher;
  const profileHref =
    userId === publisher.id
      ? "/account"
      : `/profile/${publisher.id}?serviceId=${encodeURIComponent(service.id)}`;

  return (
    <div className="space-y-12">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-10 lg:gap-y-8">
        {/* A: media + title */}
        <div className="space-y-5 lg:col-start-1">
          <Suspense
            fallback={<Skeleton className="aspect-[16/10] w-full rounded-xl" />}
          >
            <ErrorBoundary fallback={<></>}>
              <ServiceGallery
                serviceId={service.id}
                category={service.category}
                categoryName={categoryName}
                title={service.title}
              />
            </ErrorBoundary>
          </Suspense>
          <ServiceHeader
            title={service.title}
            categoryName={categoryName}
            location={service.location}
            isOnline={service.is_online}
            views={service.views}
            averageRating={service.average_rating}
            reviewCount={service.review_count}
            updatedAt={service.updated_at}
            withAppointments={service.with_appointments}
          />
        </div>

        {/* B: action sidebar (after the title on mobile, sticky on desktop) */}
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-4 lg:sticky lg:top-24">
            <Card className="space-y-4 p-5 shadow-sm">
              <div>
                <p className="text-sm text-muted-foreground">
                  {t("service.price")}
                </p>
                <p className="text-2xl font-bold text-primary-ink wrap-break-word">
                  {service.price_range}
                </p>
              </div>

              <ContactOptions
                className="h-11 w-full text-base"
                serviceId={service.id}
                providerId={publisher.id}
                serviceName={service.title}
                providerName={publisher.full_name || "مقدم الخدمة"}
                email={service.email}
                phone={service.phone}
                isConvo={isConvo}
                setIsConvo={setIsConvo}
                convoId={convoId}
                setConvoId={setConvoId}
                userId={userId}
                publisherId={publisher.id}
                whatsappNumber={service.whatsapp_number}
              />

              {isConvo && (
                <Button asChild variant="soft" className="w-full">
                  <NavLink
                    to={`/chat/${convoId}/${userId}/${service.id}/${publisher.id}`}
                  >
                    <MessageCircle />
                    {t("service.conversation")}
                  </NavLink>
                </Button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="w-full min-w-0"
                  onClick={() =>
                    saveService({ serviceId: service.id, userId, isSaved })
                  }
                  disabled={isSavingService}
                  aria-pressed={isSaved}
                >
                  <Bookmark
                    className={isSaved ? "fill-primary text-primary" : undefined}
                  />
                  <span className="truncate">
                    {isSaved ? t("saved") : t("save_service")}
                  </span>
                </Button>
                <ReportDrawer
                  itemId={service.id}
                  itemType="service"
                  itemLabel={service.title}
                  triggerClassName="w-full min-w-0"
                  showLabel
                />
              </div>
            </Card>

            <Card className="p-5 shadow-sm">
              <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground">
                {t("service.provider")}
              </p>
              <NavLink
                to={profileHref}
                state={{ root: "service" }}
                className="group flex items-center gap-3"
              >
                {publisher.profile_image_url ? (
                  <Avatar className="size-12">
                    <AvatarImage src={publisher.profile_image_url} />
                  </Avatar>
                ) : (
                  <GeneratedAvatar
                    seed={publisher.full_name}
                    variant="initials"
                    className="size-12"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold transition-colors group-hover:text-primary-ink">
                    {publisher.full_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("service.view_profile")}
                  </p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" />
              </NavLink>

              {(service.email || service.phone) && (
                <div className="mt-4 space-y-2 border-t pt-4 text-sm">
                  {service.phone && (
                    <a
                      href={`tel:${service.phone}`}
                      className="flex items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Phone className="size-4 shrink-0" />
                      <span dir="ltr">{service.phone}</span>
                    </a>
                  )}
                  {service.email && (
                    <a
                      href={`mailto:${service.email}`}
                      className="flex items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Mail className="size-4 shrink-0" />
                      <span className="truncate" dir="ltr">
                        {service.email}
                      </span>
                    </a>
                  )}
                </div>
              )}
            </Card>
          </div>
        </aside>

        {/* C: details + reviews */}
        <div className="space-y-10 lg:col-start-1">
          <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
            <ErrorBoundary>
              <ServiceDataCard service={service} userId={userId} />
            </ErrorBoundary>
          </Suspense>
          {children}
        </div>
      </div>

      <Suspense fallback={<></>}>
        <ErrorBoundary fallback={<></>}>
          <CategoryServices category={service.category} serviceId={service.id} />
        </ErrorBoundary>
      </Suspense>
    </div>
  );
};

export default ServiceView;
