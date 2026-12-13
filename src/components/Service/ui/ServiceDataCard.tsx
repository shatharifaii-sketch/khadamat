import { Award, ExternalLink, Globe, MapPin } from "lucide-react";
import { useServiceReservation } from "@/hooks/usePublicServices";
import { platforms } from "@/lib/utils";
import { ServiceViewProps } from "../ServiceView";
import { useTranslation } from "react-i18next";
import { ServiceLink } from "@/components/PostService/ServiceLinks";
import ServiceReservations from "@/components/Calendar/ReservationsComponents/ServiceReservations";

interface Props {
  service: ServiceViewProps;
  userId: string;
}

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const Fact = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
      <Icon className="size-[18px]" />
    </span>
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold wrap-break-word">{value}</p>
    </div>
  </div>
);

/** Main content of the service page: description, facts, links, bookings. */
const ServiceDataCard = ({ service, userId }: Props) => {
  const { t } = useTranslation("services");
  const getPlatform = (type: string) => platforms.find((p) => p.value === type);

  const { latestReservation, reservations, availability } =
    useServiceReservation(service.id, userId);

  const links = (service?.links ?? []) as ServiceLink[];

  return (
    <div className="space-y-8">
      <Section title={t("service.about")}>
        <p className="whitespace-pre-line text-base leading-relaxed text-foreground/85">
          {service?.description}
        </p>
      </Section>

      <Section title={t("service.details")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {service?.experience && (
            <Fact
              icon={Award}
              label={t("service.experience")}
              value={service.experience}
            />
          )}
          {service?.is_online ? (
            <Fact icon={Globe} label={t("service.location")} value={t("service.online")} />
          ) : (
            <Fact
              icon={MapPin}
              label={t("service.location")}
              value={t(service?.location)}
            />
          )}
        </div>
      </Section>

      {links.length > 0 && (
        <Section title={t("service.links").replace(/[:：]\s*$/, "")}>
          <div className="flex flex-wrap gap-2">
            {links.map((link, index) => {
              const platform = getPlatform(link.type);
              const Icon = platform?.icon ?? ExternalLink;
              return (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2 transition-colors hover:border-primary/30 hover:bg-accent/40"
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="text-sm font-medium">
                    {platform?.label ?? link.type}
                  </span>
                  <ExternalLink className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary-ink" />
                </a>
              );
            })}
          </div>
        </Section>
      )}

      {service.with_appointments && (
        <Section title={t("service.with_appointments")}>
          <ServiceReservations
            reservations={reservations}
            latestReservation={latestReservation}
            canReserve={availability.canReserve}
            serviceId={service.id}
            providerId={service.user_id}
            userId={userId}
          />
        </Section>
      )}
    </div>
  );
};

export default ServiceDataCard;
