/**
 * Status derivation — the "intelligent statuses" from the brief.
 * Nothing here is stored; everything is computed from recorded work so
 * salespeople never maintain status fields manually.
 */
import { daysBetween, startOfDay } from './format';
import { isActive, isOpen, isWon, rank } from './pipeline';
import type {
  Activity,
  AttentionReason,
  Company,
  Contact,
  ContactStatus,
  EngagementStatus,
  Opportunity,
  ResearchStatus,
  Task,
} from './types';

export interface Snapshot {
  companies: Company[];
  contacts: Contact[];
  activities: Activity[];
  tasks: Task[];
  opportunities: Opportunity[];
}

const OUTREACH_TYPES = new Set(['call', 'email', 'linkedin', 'whatsapp', 'meeting']);

export function researchStatus(c: Company): ResearchStatus {
  const s = c.research.solutions;
  const hasInfo = !!(c.research.manufactures || c.research.processes || c.research.challenges || c.research.notes);
  if (s.length && s.every((x) => x.status === 'completed')) return 'complete';
  if (hasInfo || s.some((x) => x.status !== 'pending')) return 'in_progress';
  return 'not_started';
}

/** 0–100, used for progress meters. */
export function researchProgress(c: Company) {
  const r = c.research;
  const fields = [r.manufactures, r.processes, r.challenges, r.notes].filter(Boolean).length;
  const sol = r.solutions.length
    ? r.solutions.reduce((a, s) => a + (s.status === 'completed' ? 1 : s.status === 'in_progress' ? 0.5 : 0), 0) / r.solutions.length
    : 0;
  return Math.round((fields / 4) * 50 + sol * 50);
}

export function engagementStatus(acts: Activity[]): EngagementStatus {
  const outreach = acts.filter((a) => OUTREACH_TYPES.has(a.type));
  if (!outreach.length) return 'not_contacted';
  if (outreach.some((a) => ['interested', 'meeting_scheduled', 'proposal_sent'].includes(a.outcome))) return 'interested';
  if (outreach.some((a) => ['connected', 'follow_up_requested', 'not_interested'].includes(a.outcome))) return 'connected';
  return 'attempted';
}

export function contactStatus(c: Contact, acts: Activity[]): ContactStatus {
  if (acts.some((a) => a.contactId === c.id && OUTREACH_TYPES.has(a.type))) return 'contacted';
  if (!c.email && !c.phone) return 'details_pending';
  return 'ready';
}

export function missingInfo(c: Contact): string[] {
  const m: string[] = [];
  if (!c.email) m.push('email');
  if (!c.phone) m.push('phone');
  if (!c.linkedin) m.push('LinkedIn');
  return m;
}

export const isOverdue = (t: Task) => !t.done && startOfDay(t.due) < startOfDay();
export const isDueToday = (t: Task) => !t.done && daysBetween(new Date(), t.due) === 0;

export interface CompanyView {
  company: Company;
  contacts: Contact[];
  verifiedContacts: number;
  activities: Activity[];
  openTasks: Task[];
  opportunities: Opportunity[];
  research: ResearchStatus;
  researchPct: number;
  engagement: EngagementStatus;
  lastActivity?: Activity;
  nextTask?: Task;
  attention: AttentionReason[];
  pipelineValue: number;
}

export function companyView(s: Snapshot, company: Company): CompanyView {
  const contacts = s.contacts.filter((c) => c.companyId === company.id);
  const activities = s.activities
    .filter((a) => a.companyId === company.id)
    .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const openTasks = s.tasks
    .filter((t) => t.companyId === company.id && !t.done && !t.paused)
    .sort((a, b) => +new Date(a.due) - +new Date(b.due));
  const opportunities = s.opportunities.filter((o) => o.companyId === company.id);
  const research = researchStatus(company);
  const engagement = engagementStatus(activities);
  const lastActivity = activities[0];

  const attention: AttentionReason[] = [];
  const lastAt = lastActivity?.at ?? company.createdAt;
  if (research !== 'complete' && daysBetween(company.createdAt, new Date()) >= 3) attention.push('no_research');
  if (research === 'complete' && contacts.length === 0) attention.push('no_contacts');
  if (contacts.length > 0 && engagement === 'not_contacted') attention.push('no_outreach');
  if (engagement !== 'not_contacted' && openTasks.length === 0) attention.push('no_follow_up');
  if (
    engagement === 'interested' &&
    !opportunities.some((o) => isWon(o) || (isActive(o) && rank(o) >= rank({ stage: 'qualification', state: 'solution_discussion' }))) &&
    !openTasks.some((t) => t.kind === 'meeting')
  )
    attention.push('interest_stalled');
  if (daysBetween(lastAt, new Date()) >= 14) attention.push('dormant');
  if (openTasks.some(isOverdue)) attention.push('missed_follow_up');

  return {
    company,
    contacts,
    verifiedContacts: contacts.filter((c) => c.verified).length,
    activities,
    openTasks,
    opportunities,
    research,
    researchPct: researchProgress(company),
    engagement,
    lastActivity,
    nextTask: openTasks[0],
    attention,
    pipelineValue: opportunities.filter(isActive).reduce((a, o) => a + o.value, 0),
  };
}

/** Priority score for My Day — commitments before cold prospecting. */
export function taskPriority(t: Task, s: Snapshot) {
  let p = 0;
  if (isOverdue(t)) p += 100;
  const hasOpenOpp = s.opportunities.some((o) => o.companyId === t.companyId && isOpen(o));
  if (hasOpenOpp) p += 50;
  if (t.kind === 'meeting') p += 30;
  if (t.sourceActivityId) p += 20; // a customer-facing commitment
  if (t.kind === 'research') p -= 10;
  return p;
}
