import { useConversations } from "@/hooks/useConversations";
import ConvoLayout from "./ConvoLayout";
import { MessagesSquare } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ConvoLink from "./ui/ConvoLink";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { EmptyState } from "../ui/empty-state";
import { Button } from "../ui/button";

const ConversationsViewWrapper = () => {
  const { t } = useTranslation("chat");
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) navigate("/auth");
  }, [user, navigate]);

  const { conversations } = useConversations();

  return (
    <ConvoLayout>
      {conversations && conversations.length > 0 ? (
        <ul className="divide-y">
          {conversations.map((convo) => (
            <li key={convo.id}>
              <Link
                to={
                  convo.client_id && convo.provider_id
                    ? `/chat/${convo.id}/${convo.client_id}${convo.service_id ? `/${convo.service_id}` : ""}/${convo.provider_id}`
                    : ""
                }
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-hidden"
              >
                <ConvoLink convo={convo} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          size="inline"
          icon={MessagesSquare}
          title={t("no_conversations")}
          description={t("no_conversations_description")}
          className="m-4"
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/find-service">{t("browse_services")}</Link>
            </Button>
          }
        />
      )}
    </ConvoLayout>
  );
};

export default ConversationsViewWrapper;
