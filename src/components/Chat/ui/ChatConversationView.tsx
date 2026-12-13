import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Message, useChat } from '@/contexts/ChatContext'
import { supabase } from '@/integrations/supabase/client'
import { cn } from '@/lib/utils';
import { ArrowDown, ChevronDown, Circle, CircleCheck, CircleCheckBig, Loader, Reply } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

/**TODO: Add reply to message */
interface Props {
  setReplyToMessage: React.Dispatch<React.SetStateAction<Message | null>>
}

const ChatConversationView = () => {
  const { t, i18n } = useTranslation('chat');
  const { messages, activeConversation, userId, deleteMessage } = useChat();
  const containerRef = useRef<HTMLDivElement>(null);
  const [messageHover, setMessageHover] = useState(false);
  const [messageHoverId, setMessageHoverId] = useState<string | null>(null);
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.scrollTop = containerRef.current.scrollHeight;
  }, [messages, activeConversation]);

  if (!activeConversation) {
    return (
      <div className='flex items-center justify-center h-full text-lg text-muted-foreground'>
        {t('conversation_unavailable')}
      </div>
    )
  }

  const handleDeleteMessage = (id: string) => {
    deleteMessage(id);
    setOpenPopoverId(null);
    setMessageHover(false);
    setMessageHoverId(null);
  }

  /**TODO: Add reply to message */
  /*const handleReplyToMessage = (message: Message) => {
    setReplyToMessage(message);
  }*/

  return (
    <div
      ref={containerRef}
      className='flex flex-col gap-2 overflow-y-auto h-full p-2 md:p-4'
      dir='ltr'
    >
      {messages.map((msg: Message) => (
        <div
          key={msg.id}
          className={cn(
            msg.sender_id === userId
              ? 'self-end'
              : 'self-start',
            'group flex max-w-[85%] items-center gap-1.5 sm:max-w-[70%]'
          )}
          onMouseEnter={() => {
            setMessageHover(true);
            setMessageHoverId(msg.id);
          }}
          onMouseLeave={() => {
            setMessageHover(false);
            setMessageHoverId(null);
          }}
        >
          {
            msg?.sender_id === userId ? (
              <Popover
              open={openPopoverId === msg?.id}
              onOpenChange={(open) => setOpenPopoverId(open ? msg.id : null)}
              >
                <PopoverTrigger asChild>
                  <button
                    type='button'
                    aria-label={t('message_options')}
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-opacity hover:bg-muted focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                      (messageHover && messageHoverId === msg?.id) || openPopoverId === msg?.id ? 'opacity-100' : 'opacity-0 [@media(hover:none)]:opacity-60',
                    )}
                  >
                    <ChevronDown className='size-4' />
                  </button>
                  
                </PopoverTrigger>
                <PopoverContent
                  className='w-48 p-1'
                  onMouseEnter={() => setOpenPopoverId(msg.id)}
                  onMouseLeave={() => setOpenPopoverId(null)}
                >
                  <Button variant='ghost' size='sm' className='w-full justify-start text-destructive hover:text-destructive' onClick={() => handleDeleteMessage(msg.id)}>
                    {t('delete_message')}
                  </Button>
                </PopoverContent>
              </Popover>
            ) :
            (
              <>
              {/**TODO: Add reply to message 
                <div className={cn(
                '',
                messageHover && messageHoverId === msg?.id ? 'block' : 'hidden',
              )}>
                <Button onClick={() => handleReplyToMessage(msg)} variant='ghost'>
                  <Reply className='size-4 text-muted-foreground' />
                </Button>
              </div>*/}
              </>
            )
          }
          <div
            className={
              cn(
                'min-w-[96px] rounded-2xl px-3 py-2 shadow-2xs',
                msg?.sender_id === userId
                  ? 'rounded-br-md bg-primary text-primary-foreground'
                  : 'rounded-bl-md bg-muted text-foreground',
              )
            }
          >

            {msg?.file_url && (
              <img
                src={msg.file_url}
                alt=""
                className='mb-1.5 max-h-48 w-auto rounded-lg'
              />
            )}
            <p dir='auto' className='whitespace-pre-wrap wrap-break-word text-start'>{msg.content}</p>
            <div className='mt-1 flex items-center justify-end gap-1.5'>
              <span className={cn('text-[11px]', msg.sender_id === userId ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                {new Date(msg.created_at).toLocaleTimeString(i18n.language === 'ar' ? 'ar' : 'en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                })}
              </span>
              {msg.sender_id === userId && (
                <span>
                  {msg.pending ? (
                    <Circle className='size-3.5 text-primary-foreground/60' />
                  ) : (
                    <CircleCheckBig className={cn(
                      'size-3.5',
                      msg.read_at ? 'text-primary-foreground' : 'text-primary-foreground/60'
                    )} />
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ChatConversationView