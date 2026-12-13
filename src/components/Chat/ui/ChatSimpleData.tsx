import { useTranslation } from 'react-i18next';
import { GeneratedAvatar } from '@/components/GeneratedAvatar';
import ReportDrawer from '@/components/ReportDrawer';
import { Avatar, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { EllipsisVertical } from 'lucide-react';
import { useState } from 'react';

interface Props {
  user: {
    id: string;
    full_name: string;
    profile_image_url: string;
  };
}

const ChatSimpleData = ({ user }: Props) => {
  const { t } = useTranslation('chat');
  return (
    <div className='flex items-center justify-between gap-3'>
      <div className='flex min-w-0 items-center gap-3'>
        {user.profile_image_url ? (
          <Avatar className='size-10'>
            <AvatarImage src={user.profile_image_url} />
          </Avatar>
        ) : (
          <GeneratedAvatar
            seed={user.full_name}
            variant="initials"
            className="size-10"
          />
        )}
        <h1 className='truncate text-lg font-semibold'>{user.full_name}</h1>
      </div>
      <Popover>
        <PopoverTrigger
          aria-label={t('more_options')}
          className='flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring'
        >
          <EllipsisVertical className='size-5' />
        </PopoverTrigger>
        <PopoverContent align='end' className='w-fit p-1'>
          <ReportDrawer
            itemId={user.id}
            itemType='user'
            itemLabel={user.full_name}
            showLabel
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default ChatSimpleData