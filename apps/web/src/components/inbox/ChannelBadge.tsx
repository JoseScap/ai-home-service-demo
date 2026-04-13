import { Channel } from '@/types/inbox';
import { MessageCircle } from 'lucide-react';

const channelConfig: Record<Channel, { label: string; colorClass: string }> = {
  whatsapp: { label: 'WhatsApp', colorClass: 'text-whatsapp' },
  messenger: { label: 'Messenger', colorClass: 'text-messenger' },
  instagram: { label: 'Instagram', colorClass: 'text-instagram' },
};

interface ChannelBadgeProps {
  channel: Channel;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function ChannelBadge({ channel, showLabel = false, size = 'sm' }: ChannelBadgeProps) {
  const config = channelConfig[channel];
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <span className={`inline-flex items-center gap-1 ${config.colorClass}`}>
      <MessageCircle size={iconSize} />
      {showLabel && <span className="text-xs font-medium">{config.label}</span>}
    </span>
  );
}
