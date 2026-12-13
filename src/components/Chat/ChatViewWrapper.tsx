import { useConversationData } from "@/hooks/useConversations";
import { useState } from "react";
import ChatSimpleData from "./ui/ChatSimpleData";
import ChatConversationView from "./ui/ChatConversationView";
import ChatLayout from "./ChatLayout";
import { Card, CardContent, CardFooter, CardHeader } from "../ui/card";
import ChatMessageInput from "./ui/ChatMessageInput";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

interface ConversationViewProps {
  conversationId: string;
  clientId: string;
  serviceId: string;
  providerId: string;
}

//TODO: LIMIT MESSAGE MEDIA SIZE, NUMBER AND TYPE

const ChatViewWrapper = ({
  conversationId,
  clientId,
  serviceId,
  providerId,
}: ConversationViewProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    navigate("/login");
  }

  const { conversation } = useConversationData({ conversationId });
  const [attachment, setAttachment] = useState<string | null>(null);

  /**TODO: add reply to message */
  //const [ replyToMessage, setReplyToMessage ] = useState<Message | null>(null);

  return (
    <ChatLayout
      setAttachment={setAttachment}
      service={conversation?.service ? conversation.service : null}
      conversationId={conversationId}
    >
      <Card className="overflow-hidden shadow-sm">
        <CardHeader className="border-b px-4 py-3">
          <ChatSimpleData
            user={
              user?.id === conversation.client.id
                ? conversation.provider
                : conversation.client
            }
          />
        </CardHeader>
        <CardContent
          className={cn(
            attachment
              ? "h-[42dvh] min-h-[300px]"
              : "h-[58dvh] min-h-[360px]",
            "overflow-y-auto p-0",
          )}
        >
          <ChatConversationView
          //setReplyToMessage={setReplyToMessage}
          />
        </CardContent>
        <CardFooter className="border-t px-3 py-3 md:px-4">
          <ChatMessageInput
            attachment={attachment}
            setAttachment={setAttachment}
            //replyToMessage={replyToMessage}
            //setReplyToMessage={setReplyToMessage}
          />
        </CardFooter>
      </Card>
    </ChatLayout>
  );
};

export default ChatViewWrapper;
