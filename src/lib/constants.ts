import type {
  ActivityType,
  AttentionReason,
  ContactStatus,
  EngagementStatus,
  Outcome,
  PlanId,
  ResearchStatus,
  SolutionStatus,
} from './types';

export type Tone = 'neutral' | 'brand' | 'blue' | 'green' | 'yellow' | 'red';

export const SOLUTIONS = [
  { id: 'ai-camera', name: 'AI Camera', blurb: 'Safety & PPE compliance vision' },
  { id: 'anpr', name: 'ANPR', blurb: 'Vehicle & gate automation' },
  { id: 'energy', name: 'Energy Monitoring', blurb: 'Real-time consumption analytics' },
  { id: 'digital-twin', name: 'Digital Twin', blurb: 'Plant-wide process simulation' },
  { id: 'predictive', name: 'Predictive Maintenance', blurb: 'Vibration & thermal analytics' },
] as const;

export const solutionName = (id: string) => SOLUTIONS.find((s) => s.id === id)?.name ?? id;

export const INDUSTRIES = [
  'Steel & Metals',
  'Mining',
  'Cement',
  'Power & Energy',
  'Chemicals',
  'Automotive',
  'FMCG',
  'Pharmaceuticals',
  'Textiles',
  'Logistics',
  'Other',
];

export const DEPARTMENTS = ['EHS', 'Operations', 'Maintenance', 'Plant Head', 'Procurement', 'IT', 'Finance', 'Management'];

export const SOURCES = ['Cold Outbound', 'LinkedIn', 'Referral', 'Website', 'Trade Show', 'Existing Customer'];

export const ACTIVITY_TYPES: { id: ActivityType; label: string }[] = [
  { id: 'call', label: 'Call' },
  { id: 'email', label: 'Email' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'meeting', label: 'Meeting / Site visit' },
  { id: 'research', label: 'Research' },
  { id: 'note', label: 'Note' },
];

export const activityLabel = (t: ActivityType) => ACTIVITY_TYPES.find((a) => a.id === t)?.label ?? t;

export const OUTCOMES: { id: Outcome; label: string; tone: Tone }[] = [
  { id: 'no_answer', label: 'No answer', tone: 'neutral' },
  { id: 'connected', label: 'Connected', tone: 'blue' },
  { id: 'interested', label: 'Interested', tone: 'green' },
  { id: 'not_interested', label: 'Not interested', tone: 'red' },
  { id: 'meeting_scheduled', label: 'Meeting scheduled', tone: 'brand' },
  { id: 'follow_up_requested', label: 'Follow-up requested', tone: 'yellow' },
  { id: 'proposal_sent', label: 'Proposal sent', tone: 'brand' },
  { id: 'done', label: 'Completed', tone: 'neutral' },
];

export const outcomeMeta = (o: Outcome) => OUTCOMES.find((x) => x.id === o)!;

export const RESEARCH_STATUS: Record<ResearchStatus, { label: string; tone: Tone }> = {
  not_started: { label: 'Not Started', tone: 'neutral' },
  in_progress: { label: 'In Progress', tone: 'yellow' },
  complete: { label: 'Complete', tone: 'green' },
};

export const SOLUTION_STATUS: Record<SolutionStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'neutral' },
  in_progress: { label: 'In Progress', tone: 'yellow' },
  completed: { label: 'Completed', tone: 'green' },
};

export const ENGAGEMENT_STATUS: Record<EngagementStatus, { label: string; tone: Tone }> = {
  not_contacted: { label: 'Not Contacted', tone: 'neutral' },
  attempted: { label: 'Attempted', tone: 'yellow' },
  connected: { label: 'Connected', tone: 'blue' },
  interested: { label: 'Interested', tone: 'green' },
};

export const CONTACT_STATUS: Record<ContactStatus, { label: string; tone: Tone }> = {
  details_pending: { label: 'Details Pending', tone: 'yellow' },
  ready: { label: 'Ready for Outreach', tone: 'blue' },
  contacted: { label: 'Contacted', tone: 'green' },
};


export const ATTENTION: Record<AttentionReason, string> = {
  no_research: 'Added but research not completed',
  no_contacts: 'Researched but no contacts found',
  no_outreach: 'Contacts found but outreach not started',
  no_follow_up: 'Outreach started but no follow-up scheduled',
  interest_stalled: 'Interested contact with no meeting or proposal',
  dormant: 'No activity in 14 days',
  missed_follow_up: 'Follow-up date missed',
};

export const PLANS: {
  id: PlanId;
  name: string;
  price: number | null;
  tagline: string;
  seats: string;
  features: string[];
  highlighted?: boolean;
}[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 1499,
    tagline: 'For small teams starting structured outreach.',
    seats: 'Up to 3 salespeople',
    features: ['My Day workspace', 'Company Workbench', 'Unlimited contacts & activities', 'Automatic follow-ups', 'Email support'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 2499,
    tagline: 'For teams that need pipeline visibility.',
    seats: 'Up to 25 salespeople',
    features: [
      'Everything in Starter',
      'Opportunity pipeline',
      'Manager dashboard & reports',
      'Needs Attention intelligence',
      'Bulk assign & export',
      'Role-based access',
    ],
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: null,
    tagline: 'For multi-plant organisations at scale.',
    seats: 'Unlimited salespeople',
    features: ['Everything in Growth', 'SSO & audit logs', 'Custom fields & solutions', 'Dedicated success manager', 'Data residency in India'],
  },
];
