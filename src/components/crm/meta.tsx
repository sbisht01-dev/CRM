import { Calendar, FileSearch, Linkedin, Mail, MessageCircle, Phone, StickyNote, Users } from 'lucide-react';
import type { ActivityType } from '@/lib/types';
import { CONTACT_STATUS, ENGAGEMENT_STATUS, RESEARCH_STATUS, SOLUTION_STATUS } from '@/lib/constants';
import type { ContactStatus, EngagementStatus, ResearchStatus, SolutionStatus } from '@/lib/types';
import { Badge } from '@/components/ui';

const ICONS: Record<ActivityType, typeof Phone> = {
  call: Phone,
  email: Mail,
  linkedin: Linkedin,
  whatsapp: MessageCircle,
  meeting: Users,
  research: FileSearch,
  note: StickyNote,
};

export function ActivityIcon({ type, size = 16 }: { type: ActivityType; size?: number }) {
  const I = ICONS[type] ?? Calendar;
  return <I size={size} />;
}

export const ResearchBadge = ({ status, size }: { status: ResearchStatus; size?: 'sm' | 'md' }) => (
  <Badge tone={RESEARCH_STATUS[status].tone} size={size}>
    {RESEARCH_STATUS[status].label}
  </Badge>
);

export const SolutionBadge = ({ status, size }: { status: SolutionStatus; size?: 'sm' | 'md' }) => (
  <Badge tone={SOLUTION_STATUS[status].tone} size={size}>
    {SOLUTION_STATUS[status].label}
  </Badge>
);

export const EngagementBadge = ({ status, size }: { status: EngagementStatus; size?: 'sm' | 'md' }) => (
  <Badge tone={ENGAGEMENT_STATUS[status].tone} size={size}>
    {ENGAGEMENT_STATUS[status].label}
  </Badge>
);

export const ContactBadge = ({ status, size }: { status: ContactStatus; size?: 'sm' | 'md' }) => (
  <Badge tone={CONTACT_STATUS[status].tone} size={size}>
    {CONTACT_STATUS[status].label}
  </Badge>
);


/** Deep links to open the channel directly. */
export function channelHref(type: ActivityType, c?: { email?: string; phone?: string; linkedin?: string }) {
  if (!c) return undefined;
  const digits = c.phone?.replace(/[^\d+]/g, '');
  switch (type) {
    case 'call':
      return digits ? `tel:${digits}` : undefined;
    case 'email':
      return c.email ? `mailto:${c.email}` : undefined;
    case 'whatsapp':
      return digits ? `https://wa.me/${digits.replace('+', '')}` : undefined;
    case 'linkedin':
      return c.linkedin ? `https://${c.linkedin.replace(/^https?:\/\//, '')}` : undefined;
    default:
      return undefined;
  }
}
