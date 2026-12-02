export type ID = string;

/** Role id — system roles are 'admin' | 'manager' | 'sales'; admins can create more. */
export type Role = string;

export type UserStatus = 'active' | 'invited' | 'suspended';

export interface User {
  id: ID;
  name: string;
  email: string;
  role: Role;
  title?: string;
  status?: UserStatus;
  invitedAt?: string;
  lastActiveAt?: string;
}

export type Permission =
  | 'companies.view_all'
  | 'companies.create'
  | 'companies.edit'
  | 'companies.assign'
  | 'contacts.manage'
  | 'activities.log'
  | 'opportunities.manage'
  | 'data.export'
  | 'reports.team'
  | 'users.manage'
  | 'roles.manage'
  | 'billing.manage'
  | 'audit.view';

export interface RoleDef {
  id: Role;
  name: string;
  description: string;
  permissions: Permission[];
  /** System roles can't be deleted; the admin role can't be edited. */
  system?: boolean;
  locked?: boolean;
  color: string;
}

export interface AuditEntry {
  id: ID;
  at: string;
  actorId: ID;
  action: string;
  target: string;
  detail?: string;
}

export type PlanId = 'starter' | 'growth' | 'enterprise';

export interface Organization {
  id: ID;
  name: string;
  industry: string;
  plan: PlanId;
  seats: number;
}

/* ── Companies ─────────────────────────────── */

export interface Plant {
  id: ID;
  name: string;
  location: string;
}

export type SolutionStatus = 'pending' | 'in_progress' | 'completed';

export interface SolutionResearch {
  solutionId: string;
  status: SolutionStatus;
  notes?: string;
}

export interface ResearchLink {
  id: ID;
  label: string;
  url: string;
}

export interface Research {
  manufactures: string;
  processes: string;
  challenges: string;
  notes: string;
  links: ResearchLink[];
  solutions: SolutionResearch[];
}

export interface Company {
  id: ID;
  name: string;
  industry: string;
  city: string;
  location: string;
  email: string;
  website: string;
  linkedin?: string;
  mapUrl?: string;
  revenue?: number;
  ownerId: ID;
  plants: Plant[];
  research: Research;
  createdAt: string;
}

/* ── Contacts ──────────────────────────────── */

export interface Contact {
  id: ID;
  companyId: ID;
  plantId?: ID;
  name: string;
  designation: string;
  department: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  source?: string;
  verified?: boolean;
  createdAt: string;
}

/* ── Activities ────────────────────────────── */

export type ActivityType = 'call' | 'email' | 'linkedin' | 'whatsapp' | 'meeting' | 'research' | 'note';

export type Outcome =
  | 'no_answer'
  | 'connected'
  | 'interested'
  | 'not_interested'
  | 'meeting_scheduled'
  | 'follow_up_requested'
  | 'proposal_sent'
  | 'done';

export interface Activity {
  id: ID;
  companyId: ID;
  contactId?: ID;
  type: ActivityType;
  outcome: Outcome;
  notes: string;
  userId: ID;
  at: string;
}

/* ── Tasks / follow-ups ────────────────────── */

export type TaskKind = ActivityType;

export interface Task {
  id: ID;
  companyId: ID;
  contactId?: ID;
  kind: TaskKind;
  title: string;
  due: string;
  done: boolean;
  doneAt?: string;
  ownerId: ID;
  sourceActivityId?: ID;
  paused?: boolean;
  /** Video-call / invite URL — meetings only. */
  link?: string;
}

/* ── Opportunities ─────────────────────────── */

/** Top-level pipeline stage. */
export type Stage = 'new' | 'qualification' | 'proposal' | 'closed' | 'disqualified' | 'on_hold';

/** Sub-state within a stage (Qualification, Proposal and Closed have states). */
export type StageState =
  | 'requirement_discovery'
  | 'solution_discussion'
  | 'technical_evaluation'
  | 'submitted'
  | 'negotiation'
  | 'approval'
  | 'won'
  | 'lost';

export interface Opportunity {
  id: ID;
  companyId: ID;
  plantId?: ID;
  contactIds: ID[];
  solutionId: string;
  title: string;
  requirements: string;
  value: number;
  stage: Stage;
  state?: StageState;
  /** Why it was lost, disqualified or put on hold. */
  reason?: string;
  /** Where to resume when an On Hold deal is reactivated. */
  resumeTo?: { stage: Stage; state?: StageState };
  nextStep: string;
  ownerId: ID;
  createdAt: string;
  updatedAt: string;
}

/* ── Derived views ─────────────────────────── */

export type ResearchStatus = 'not_started' | 'in_progress' | 'complete';
export type EngagementStatus = 'not_contacted' | 'attempted' | 'connected' | 'interested';
export type ContactStatus = 'details_pending' | 'ready' | 'contacted';

export type AttentionReason =
  | 'no_research'
  | 'no_contacts'
  | 'no_outreach'
  | 'no_follow_up'
  | 'interest_stalled'
  | 'dormant'
  | 'missed_follow_up';
