import { useAuth } from "@/contexts/AuthContext";
import { EnrichedConversation } from "@/hooks/useConversations";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GeneratedAvatar } from "@/components/GeneratedAvatar";

interface Props {
  convo: EnrichedConversation;
}

/** Row content for one conversation (the parent <Link> handles navigation). */
const ConvoLink = ({ convo }: Props) => {
  const { t } = useTranslation("chat");
  const { user } = useAuth();

  const otherParty =
    convo.client_id === user?.id ? convo.provider : convo.client;

  const chatTitle = () => {
    if (convo.service) return convo.service.title;
    if (convo.client_id && convo.provider_id) return otherParty?.full_name;
    return t("convos_unknown_conversation");
  };

  const unread = convo.unread_messages_count > 0;
  const sender =
    convo.last_message_sender_id === user?.id
      ? t("convos_your_message")
      : convo.last_message_sender_name;

  return (
    <>
      <GeneratedAvatar
        seed={otherParty?.full_name ?? chatTitle()}
        variant="initials"
        className="size-11 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("truncate", unread ? "font-bold" : "font-semibold")}>
            {chatTitle()}
          </p>
        </div>
        {convo.service && otherParty?.full_name && (
          <p className="truncate text-xs text-muted-foreground">
            {otherParty.full_name}
          </p>
        )}
        <p
          className={cn(
            "truncate text-sm",
            unread ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {convo.last_message
            ? `${sender ? `${sender}: ` : ""}${convo.last_message}`
            : t("convos_no_messages")}
        </p>
      </div>
      {unread && (
        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
          {convo.unread_messages_count}
        </span>
      )}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
    </>
  );
};

export default ConvoLink;
