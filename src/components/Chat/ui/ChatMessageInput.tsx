import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useChat } from "@/contexts/ChatContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Handshake, Paperclip, SendHorizonal, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import ChatDealCreateForm from "./ChatDealCreateForm";

interface Props {
  /**TODO: add reply to message */
  //replyToMessage: Message | null;
  //setReplyToMessage: React.Dispatch<React.SetStateAction<Message | null>>
  attachment?: string | null;
  setAttachment: React.Dispatch<React.SetStateAction<string | null>>;
}

const ChatMessageInput = ({
  attachment,
  setAttachment /*replyToMessage, setReplyToMessage*/,
}: Props) => {
  const { t } = useTranslation("chat");

  const isMobile = useIsMobile();

  const [creatingDeal, setCreatingDeal] = useState<boolean>(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState<string | null>(
    attachment || null,
  );

  const [message, setMessage] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { sendMessage } = useChat();

  useEffect(() => {
    if (attachment) {
      setPreviewURL(attachment);
      console.log(attachment);
    } else {
      setPreviewURL(null);
    }
  }, [attachment]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setAttachment(URL.createObjectURL(selectedFile));
    setPreviewURL(URL.createObjectURL(selectedFile));
  };

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (message.trim() === "") return;
    try {
      sendMessage({ content: message, file: file || attachment });
      setMessage("");
      setAttachment(null);
      setFile(null);
      setPreviewURL(null);
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error(t("send_message_error"));
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full gap-5">
      {/**TODO: add reply to message
            {
            replyToMessage && (
                <div className='min-w-[200px] relative max-w-[250px]'>
                    <Button onClick={() => {
                        setReplyToMessage(null);
                    }} className='absolute bg-red-500 rounded-full top-[-10px] end-[-10px] cursor-pointer text-white size-6 p-1' variant='destructive'>
                        <X className='size-5' />
                    </Button>
                    <p>
                        {replyToMessage.content}
                    </p>
                </div>
            )}
                 */}
      {previewURL && (
        <div className="min-w-[200px] relative max-w-[250px]">
          <Button
            onClick={() => {
              setAttachment(null);
              setFile(null);
              setPreviewURL(null);
            }}
            className="absolute -top-2.5 -end-2.5 size-6 rounded-full p-1"
            variant="destructive"
            aria-label={t("remove_attachment")}
          >
            <X className="size-5" />
          </Button>
          <img
            src={previewURL}
            alt="image file"
            className="border rounded-md"
          />
        </div>
      )}
      <form className="w-full space-y-2" onSubmit={handleSendMessage}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleOpenFilePicker}
            disabled={!!previewURL}
            aria-label={t("attach_image")}
            className="shrink-0 text-muted-foreground"
          >
            <Paperclip />
          </Button>
          <Input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t("message_placeholder")}
            aria-label={t("message_placeholder")}
            dir="auto"
            className="h-11 flex-1 rounded-full px-4"
          />
          <Dialog open={creatingDeal} onOpenChange={setCreatingDeal}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="h-11 shrink-0 rounded-full"
                aria-label={t("create_deal")}
              >
                <Handshake />
                <span className="hidden sm:inline">{t("create_deal")}</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <ChatDealCreateForm onSuccess={() => setCreatingDeal(false)} />
            </DialogContent>
          </Dialog>
          <Button
            type="submit"
            size="icon"
            className="size-11 shrink-0 rounded-full"
            aria-label={t("send_button")}
          >
            <SendHorizonal className="rtl:rotate-180" />
          </Button>
        </div>
        <p className="px-1 text-xs text-muted-foreground">{t("deal_suggestion")}</p>
      </form>
    </div>
  );
};

export default ChatMessageInput;
