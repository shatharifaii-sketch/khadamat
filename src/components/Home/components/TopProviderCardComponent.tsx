import ContactOptions from "@/components/Chat/ui/ContactOptions";
import { GeneratedAvatar } from "@/components/GeneratedAvatar";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { TopProviderType } from "@/hooks/useProfile";
import { truncateString, validateWhatsappPhone } from "@/lib/utils";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router-dom";

interface Props {
  provider: TopProviderType;
}

const TopProviderCardComponent = ({ provider }: Props) => {
  const { t } = useTranslation("home");

  const { user } = useAuth();
  const [isConvo, setIsConvo] = useState<boolean>(false);
  const [convoId, setConvoId] = useState<string>(null);

  const validWA = validateWhatsappPhone(provider.phone);
  return (
    <Card className="flex w-52 shrink-0 snap-start flex-col items-center p-4 text-center shadow-sm transition-shadow hover:shadow-md">
      <NavLink
        to={`/profile/${provider.id}`}
        className="flex flex-col items-center gap-3 rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        {provider.profile_image_url ? (
          <Avatar className="size-20 ring-4 ring-accent">
            <AvatarImage src={provider.profile_image_url} className="object-cover" />
          </Avatar>
        ) : (
          <GeneratedAvatar
            seed={provider.full_name}
            variant="initials"
            className="size-20 ring-4 ring-accent"
          />
        )}
        <span className="line-clamp-1 max-w-full font-semibold">
          {provider.full_name}
        </span>
      </NavLink>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {provider.services.length}{" "}
        {provider.services.length > 1
          ? t("active_providers.services")
          : t("active_providers.service")}
      </p>
      <div className="mt-auto w-full pt-4">
        <ContactOptions
          className="w-full"
          providerId={provider.id}
          userId={user?.id}
          providerName={provider.full_name}
          convoId={convoId}
          isConvo={isConvo}
          setConvoId={setConvoId}
          setIsConvo={setIsConvo}
          phone={provider.phone}
          whatsappNumber={validWA.valid ? validWA.formatted : null}
        />
      </div>
    </Card>
  );
};

export default TopProviderCardComponent;
