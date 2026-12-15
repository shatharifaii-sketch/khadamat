import { useServiceData } from "@/hooks/usePublicServices";
import ServiceView from "./ServiceView";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";

interface Props {
  serviceId: string;
  /** Extra content for the main column (reviews). */
  children?: React.ReactNode;
}

export const ServiceViewWrapper = ({ serviceId, children }: Props) => {
  const { user } = useAuth();
  const { service, isSaved } = useServiceData(serviceId, user?.id);

  const [isConvo, setIsConvo] = useState<boolean>(false);
  const [convoId, setConvoId] = useState<string>(null);

  return (
    <ServiceView
      service={service}
      isSaved={isSaved}
      convoId={convoId}
      isConvo={isConvo}
      setConvoId={setConvoId}
      setIsConvo={setIsConvo}
      userId={user?.id}
    >
      {children}
    </ServiceView>
  );
};
