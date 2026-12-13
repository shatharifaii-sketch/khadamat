import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Reservation } from "@/contexts/ReservationsContext";
import { cn, formatTime } from "@/lib/utils";
import { TimeFormat } from "@/types/reservations";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import AddToCalendar from "./AddToCalendar";

interface Props {
  reservation: Reservation;
  acceptReservation: ({ reservationId }: { reservationId: string }) => Promise<{
    success: boolean;
    error: string;
  }>;
  declineReservation: ({
    reservationId
  }: {
    reservationId: string;
  }) => Promise<{
    success: boolean;
    error: string;
  }>;
  deleteReservation: ({ reservationId }: { reservationId: string }) => Promise<{
    success: boolean;
    error: string;
  }>;
  onSuccess: () => void;
  refresh: () => Promise<void>;
}

const ReservationEvent = ({
  reservation,
  acceptReservation,
  declineReservation,
  deleteReservation,
  refresh,
  onSuccess
}: Props) => {
  const { t } = useTranslation("reservations");
  const lang = localStorage.getItem("language") || "en";
  
  const [timeFormat, setTimeFormat] = useState<TimeFormat>("12h");
  const [accepting, setAccepting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const badgeVariant =
    reservation.status == "pending"
      ? "secondary"
      : reservation.status == "accepted"
        ? "default"
        : reservation.status == "delete requested"
          ? "outline"
          : "destructive";

  const acceptRes = async () => {
    setAccepting(true);
    try {
      await acceptReservation({
        reservationId: reservation.id,
      }).then((data) => {
        if (data.success) toast.success(t("reservation_accepted"));
      });
    } catch (error) {
      console.log(error);
      toast.error(t("error_accepting"));
    } finally {
      await refresh();
      setAccepting(false);
    }
  };

  const rejectRes = async () => {
    setRejecting(true);
    try {
      await declineReservation({
        reservationId: reservation.id,
      }).then((data) => {
        if (data.success) toast.success(t("reservation_rejected"));
      });
    } catch (error) {
      console.log(error);
      toast.error(t("error_rejecting"));
    } finally {
      await refresh();
      setRejecting(false);
    }
  };

  const deleteRes = async () => {
    setDeleting(true);
    try {
      await deleteReservation({
        reservationId: reservation.id,
      }).then((data) => {
        if (data.success) toast.success(t("reservation_deleted"));
        onSuccess();
      });
    } catch (error) {
      console.log(error);
      toast.error(t("error_deleting"));
    } finally {
      await refresh();
      setDeleting(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("event.title")}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col">
        <div className="grid grid-cols-2 gap-3">
          <h2 className="space-x-2">
            <span>{reservation.service.title}</span>
            <Badge variant={badgeVariant}>{t(`event.${reservation.status}`)}</Badge>
          </h2>
          {/* <div
            className="flex shrink-0 items-center gap-2 mb-2 w-full"
            dir="ltr"
          >
            <FieldLabel
              className={cn(
                "shrink-0",
                timeFormat === "12h" ? "text-primary-ink" : "text-muted-foreground",
              )}
            >
              {t("create_reservation.12_format")}
            </FieldLabel>

            <Switch
              id="time-format"
              checked={timeFormat === "24h"}
              onCheckedChange={(checked) =>
                setTimeFormat(checked ? "24h" : "12h")
              }
              className="h-6 w-11 min-h-6 min-w-11 max-h-6 max-w-11 shrink-0"
            />

            <FieldLabel
              className={cn(
                "shrink-0",
                timeFormat === "24h" ? "text-primary-ink" : "text-muted-foreground",
              )}
            >
              {t("create_reservation.24_format")}
            </FieldLabel>
          </div> */}
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <p>
              {t("event.client")}: {reservation.client.full_name}
            </p>
            <p className="mb-2">
              {t("event.phone")}: {reservation.client.phone}
            </p>
            <p>
              {t("event.date")}: {reservation.date}
              <span dir="ltr" className="text-start mx-3">
                {" "} {formatTime(reservation.start_time, timeFormat)} {" - "} {formatTime(reservation.end_time, timeFormat)}
              </span>
            </p>
          </div>

          <div className="grid grid-rows-2 gap-2">
            <Button
              onClick={acceptRes}
              className="bg-green-600 hover:bg-green-500"
              disabled={reservation.status == "accepted" || accepting}
            >
              {t("event.accept")}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={deleteRes} variant="ghost" disabled={deleting}>
                {t("event.delete")}
              </Button>
              <Button onClick={rejectRes} variant="destructive" disabled={reservation.status == "rejected" || rejecting}>
                {t("event.reject")}
              </Button>
            </div>
            <AddToCalendar reservation={reservation} />
          </div>
        </div>
      </div>
    </>
  );
};

export default ReservationEvent;
