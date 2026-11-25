import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { companyView, type CompanyView, type Snapshot } from '@/lib/derive';
import { uid } from '@/lib/format';
import { SYSTEM_ROLES } from '@/lib/permissions';
import { PIPELINE, defaultState, isOpen, movePatch, rank, stageDef } from '@/lib/pipeline';
import type {
  Activity,
  ActivityType,
  AuditEntry,
  Company,
  Contact,
  ID,
  Opportunity,
  Organization,
  Outcome,
  Permission,
  RoleDef,
  Stage,
  StageState,
  Task,
  User,
  UserStatus,
} from '@/lib/types';
import {
  seedActivities,
  seedCompanies,
  seedContacts,
  seedOpportunities,
  seedOrg,
  seedTasks,
  seedUsers,
  seedAudit,
} from '@/data/seed';

/* ── State ───────────────────────────────────── */

export interface CrmState extends Snapshot {
  org: Organization;
  users: User[];
  roles: RoleDef[];
  audit: AuditEntry[];
  currentUserId: ID | null;
  /** Remembers the last thing the user worked on for "Continue working". */
  recent: { companyId?: ID; contactId?: ID; at?: string };
}

const STORAGE_KEY = 'tfrenzy.crm.v3';

const initialState = (): CrmState => ({
  org: seedOrg,
  users: seedUsers,
  roles: SYSTEM_ROLES,
  audit: seedAudit,
  currentUserId: null,
  companies: seedCompanies,
  contacts: seedContacts,
  activities: seedActivities,
  tasks: seedTasks,
  opportunities: seedOpportunities,
  recent: { companyId: 'c_aarti', contactId: 'ct_4' },
});

/**
 * Coerce a stored opportunity onto the current Stage → State pipeline, so data saved
 * under an older stage list (or hand-edited) can't put a deal in a state that doesn't exist.
 */
function normalizeOpportunity(o: Opportunity): Opportunity {
  const legacy: Record<string, { stage: Stage; state?: StageState }> = {
    won: { stage: 'closed', state: 'won' },
    lost: { stage: 'closed', state: 'lost' },
    negotiation: { stage: 'proposal', state: 'negotiation' },
    proposal_sent: { stage: 'proposal', state: 'submitted' },
    discovery: { stage: 'qualification', state: 'requirement_discovery' },
    qualified: { stage: 'qualification', state: 'requirement_discovery' },
  };
  let { stage, state } = o;
  if (!PIPELINE.some((s) => s.id === stage)) ({ stage, state } = legacy[stage as string] ?? { stage: 'new' });
  const states = stageDef(stage).states;
  if (!states.length) state = undefined;
  else if (!states.some((s) => s.id === state)) state = defaultState(stage);
  return stage === o.stage && state === o.state ? o : { ...o, stage, state };
}

function load(): CrmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = { ...initialState(), ...JSON.parse(raw) } as CrmState;
      return { ...saved, opportunities: saved.opportunities.map(normalizeOpportunity) };
    }
  } catch {
    /* storage unavailable — fall back to seed */
  }
  return initialState();
}

/* ── Actions ─────────────────────────────────── */

type Action =
  | { type: 'login'; userId: ID }
  | { type: 'logout' }
  | { type: 'onboard'; org: Organization; admin: User; invites: User[] }
  | { type: 'reset' }
  | { type: 'addCompany'; company: Company }
  | { type: 'updateCompany'; id: ID; patch: Partial<Company> }
  | { type: 'addContact'; contact: Contact }
  | { type: 'updateContact'; id: ID; patch: Partial<Contact> }
  | { type: 'addActivity'; activity: Activity }
  | { type: 'addTask'; task: Task }
  | { type: 'updateTask'; id: ID; patch: Partial<Task> }
  | { type: 'pauseContactTasks'; contactId: ID; exceptId?: ID }
  | { type: 'addOpportunity'; opp: Opportunity }
  | { type: 'updateOpportunity'; id: ID; patch: Partial<Opportunity> }
  | { type: 'updateUser'; id: ID; patch: Partial<User> }
  | { type: 'addUser'; user: User }
  | { type: 'removeUser'; id: ID; transferTo?: ID }
  | { type: 'setUserRole'; id: ID; role: string }
  | { type: 'setUserStatus'; id: ID; status: UserStatus }
  | { type: 'resendInvite'; id: ID }
  | { type: 'addRole'; role: RoleDef }
  | { type: 'updateRole'; id: string; patch: Partial<RoleDef> }
  | { type: 'removeRole'; id: string; reassignTo: string }
  | { type: 'updateOrg'; patch: Partial<Organization> }
  | { type: 'touch'; companyId?: ID; contactId?: ID };

const patchById = <T extends { id: ID }>(list: T[], id: ID, patch: Partial<T>) =>
  list.map((x) => (x.id === id ? { ...x, ...patch } : x));

const nameOf = (s: CrmState, id: ID) => s.users.find((u) => u.id === id)?.name ?? 'Unknown user';
const roleName = (s: CrmState, id: string) => s.roles.find((r) => r.id === id)?.name ?? id;

/** Append an audit entry for admin actions. */
const log = (s: CrmState, action: string, target: string, detail?: string): CrmState => ({
  ...s,
  audit: [{ id: uid('au'), at: new Date().toISOString(), actorId: s.currentUserId ?? 'system', action, target, detail }, ...s.audit].slice(0, 300),
});

function reducer(s: CrmState, a: Action): CrmState {
  switch (a.type) {
    case 'login':
      return { ...s, currentUserId: a.userId, users: patchById(s.users, a.userId, { lastActiveAt: new Date().toISOString(), status: 'active' }) };
    case 'logout':
      return { ...s, currentUserId: null };
    case 'onboard': {
      // New workspace: the admin inherits the sample accounts so the app is never empty on first login.
      const own = <T extends { ownerId: ID }>(x: T) => (x.ownerId === 'u_me' ? { ...x, ownerId: a.admin.id } : x);
      return {
        ...s,
        org: a.org,
        users: [a.admin, ...a.invites, ...s.users.filter((u) => u.id !== 'u_me')],
        companies: s.companies.map(own),
        tasks: s.tasks.map(own),
        opportunities: s.opportunities.map(own),
        activities: s.activities.map((x) => (x.userId === 'u_me' ? { ...x, userId: a.admin.id } : x)),
        currentUserId: a.admin.id,
      };
    }
    case 'reset':
      return { ...initialState(), currentUserId: s.currentUserId && seedUsers.some((u) => u.id === s.currentUserId) ? s.currentUserId : 'u_me' };
    case 'addCompany':
      return { ...s, companies: [a.company, ...s.companies], recent: { companyId: a.company.id, at: new Date().toISOString() } };
    case 'updateCompany':
      return { ...s, companies: patchById(s.companies, a.id, a.patch) };
    case 'addContact':
      return { ...s, contacts: [...s.contacts, a.contact], recent: { companyId: a.contact.companyId, contactId: a.contact.id, at: new Date().toISOString() } };
    case 'updateContact':
      return { ...s, contacts: patchById(s.contacts, a.id, a.patch) };
    case 'addActivity':
      return { ...s, activities: [a.activity, ...s.activities], recent: { companyId: a.activity.companyId, contactId: a.activity.contactId, at: a.activity.at } };
    case 'addTask':
      return { ...s, tasks: [...s.tasks, a.task] };
    case 'updateTask':
      return { ...s, tasks: patchById(s.tasks, a.id, a.patch) };
    case 'pauseContactTasks':
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          t.contactId === a.contactId && !t.done && t.id !== a.exceptId && !t.sourceActivityId ? { ...t, paused: true } : t,
        ),
      };
    case 'addOpportunity':
      return { ...s, opportunities: [a.opp, ...s.opportunities] };
    case 'updateOpportunity':
      return { ...s, opportunities: patchById(s.opportunities, a.id, { ...a.patch, updatedAt: new Date().toISOString() }) };
    case 'updateUser':
      return { ...s, users: patchById(s.users, a.id, a.patch) };
    case 'addUser':
      return log({ ...s, users: [...s.users, a.user] }, 'Invited user', a.user.name, `${a.user.email} as ${roleName(s, a.user.role)}`);
    case 'removeUser': {
      // Transfer everything the user owned so no account is orphaned.
      const to = a.transferTo;
      const move = <T extends { ownerId: ID }>(x: T) => (to && x.ownerId === a.id ? { ...x, ownerId: to } : x);
      const next = {
        ...s,
        users: s.users.filter((u) => u.id !== a.id),
        companies: s.companies.map(move),
        tasks: s.tasks.map(move),
        opportunities: s.opportunities.map(move),
      };
      return log(next, 'Removed user', nameOf(s, a.id), to ? `Accounts transferred to ${nameOf(s, to)}` : undefined);
    }
    case 'setUserRole': {
      const prev = s.users.find((u) => u.id === a.id)?.role ?? '';
      return log({ ...s, users: patchById(s.users, a.id, { role: a.role }) }, 'Changed role', nameOf(s, a.id), `${roleName(s, prev)} → ${roleName(s, a.role)}`);
    }
    case 'setUserStatus': {
      const verb = a.status === 'suspended' ? 'Suspended user' : 'Reactivated user';
      return log({ ...s, users: patchById(s.users, a.id, { status: a.status }) }, verb, nameOf(s, a.id));
    }
    case 'resendInvite':
      return log({ ...s, users: patchById(s.users, a.id, { invitedAt: new Date().toISOString() }) }, 'Resent invite', nameOf(s, a.id));
    case 'addRole':
      return log({ ...s, roles: [...s.roles, a.role] }, 'Created role', a.role.name, `${a.role.permissions.length} permissions`);
    case 'updateRole': {
      const r = s.roles.find((x) => x.id === a.id);
      if (!r || r.locked) return s;
      let detail: string | undefined;
      if (a.patch.permissions) {
        const added = a.patch.permissions.filter((p) => !r.permissions.includes(p));
        const removed = r.permissions.filter((p) => !a.patch.permissions!.includes(p));
        detail = [added.length && `+${added.join(', +')}`, removed.length && `−${removed.join(', −')}`].filter(Boolean).join(' · ') || undefined;
      }
      return log({ ...s, roles: s.roles.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) }, 'Updated role', a.patch.name ?? r.name, detail);
    }
    case 'removeRole': {
      const r = s.roles.find((x) => x.id === a.id);
      if (!r || r.system) return s;
      const moved = s.users.filter((u) => u.role === a.id).length;
      return log(
        { ...s, roles: s.roles.filter((x) => x.id !== a.id), users: s.users.map((u) => (u.role === a.id ? { ...u, role: a.reassignTo } : u)) },
        'Deleted role',
        r.name,
        moved ? `${moved} user${moved > 1 ? 's' : ''} moved to ${roleName(s, a.reassignTo)}` : undefined,
      );
    }
    case 'updateOrg': {
      const next = { ...s, org: { ...s.org, ...a.patch } };
      if (a.patch.plan) return log(next, 'Changed plan', a.patch.plan);
      if (a.patch.seats) return log(next, 'Changed seats', `${a.patch.seats} seats`);
      return next;
    }
    case 'touch':
      return { ...s, recent: { companyId: a.companyId, contactId: a.contactId, at: new Date().toISOString() } };
  }
}

/* ── Composite operations ────────────────────── */

export interface LogActivityInput {
  companyId: ID;
  contactId?: ID;
  type: ActivityType;
  outcome: Outcome;
  notes: string;
  nextAction?: { kind: ActivityType; title: string; due: string };
  /** Task this activity completes (e.g. ticked from My Day). */
  completesTaskId?: ID;
}

export interface LogActivityResult {
  activity: Activity;
  followUp?: Task;
  opportunity?: Opportunity;
  pausedSequence: boolean;
}

interface CrmApi {
  state: CrmState;
  me: User | null;
  myRole: RoleDef | undefined;
  /** Permission check for the signed-in user. */
  can: (p: Permission) => boolean;
  roleOf: (roleId: string) => RoleDef | undefined;
  views: CompanyView[];
  viewOf: (companyId: ID) => CompanyView | undefined;
  userName: (id: ID) => string;
  dispatch: React.Dispatch<Action>;
  logActivity: (input: LogActivityInput) => LogActivityResult;
}

const Ctx = createContext<CrmApi | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota / private mode */
    }
  }, [state]);

  const views = useMemo(() => state.companies.map((c) => companyView(state, c)), [state]);
  const viewMap = useMemo(() => new Map(views.map((v) => [v.company.id, v])), [views]);
  const me = state.users.find((u) => u.id === state.currentUserId) ?? null;
  const myRole = state.roles.find((r) => r.id === me?.role);
  const perms = useMemo(() => new Set(myRole?.permissions ?? []), [myRole]);
  const can = useCallback((p: Permission) => perms.has(p), [perms]);

  const logActivity = useCallback(
    (input: LogActivityInput): LogActivityResult => {
      const now = new Date().toISOString();
      const userId = state.currentUserId ?? 'u_me';
      const activity: Activity = {
        id: uid('a'),
        companyId: input.companyId,
        contactId: input.contactId,
        type: input.type,
        outcome: input.outcome,
        notes: input.notes,
        userId,
        at: now,
      };
      dispatch({ type: 'addActivity', activity });

      if (input.completesTaskId) dispatch({ type: 'updateTask', id: input.completesTaskId, patch: { done: true, doneAt: now } });

      // 1. Auto-create follow-up task when a next action is chosen
      let followUp: Task | undefined;
      if (input.nextAction) {
        followUp = {
          id: uid('t'),
          companyId: input.companyId,
          contactId: input.contactId,
          kind: input.nextAction.kind,
          title: input.nextAction.title,
          due: input.nextAction.due,
          done: false,
          ownerId: userId,
          sourceActivityId: activity.id,
        };
        dispatch({ type: 'addTask', task: followUp });
      }

      // 2. Pause cold-outreach sequence when contact responds
      let pausedSequence = false;
      if (input.contactId && !['no_answer', 'done'].includes(input.outcome)) {
        const pending = state.tasks.filter(
          (t) => t.contactId === input.contactId && !t.done && !t.sourceActivityId && t.id !== input.completesTaskId,
        );
        if (pending.length) {
          dispatch({ type: 'pauseContactTasks', contactId: input.contactId, exceptId: input.completesTaskId });
          pausedSequence = true;
        }
      }

      // 3. Interest → create or advance an opportunity
      let opportunity: Opportunity | undefined;
      // Interest → create or advance an opportunity (only ever forward; On Hold deals are left alone).
      const open = state.opportunities.find((o) => o.companyId === input.companyId && isOpen(o));
      const TARGET = {
        interested: { stage: 'qualification', state: 'requirement_discovery' },
        meeting_scheduled: { stage: 'qualification', state: 'solution_discussion' },
        proposal_sent: { stage: 'proposal', state: 'submitted' },
      } as const;
      const target = TARGET[input.outcome as keyof typeof TARGET];
      if (target) {
        if (open) {
          const contactIds = input.contactId && !open.contactIds.includes(input.contactId) ? [...open.contactIds, input.contactId] : open.contactIds;
          const advance = open.stage !== 'on_hold' && rank(target) > rank(open);
          const patch = { contactIds, ...(advance ? movePatch(open, target.stage, target.state) : {}) };
          dispatch({ type: 'updateOpportunity', id: open.id, patch });
          opportunity = { ...open, ...patch };
        } else {
          const company = state.companies.find((c) => c.id === input.companyId);
          const sol = company?.research.solutions[0]?.solutionId ?? 'ai-camera';
          opportunity = {
            id: uid('o'),
            companyId: input.companyId,
            plantId: company?.plants[0]?.id,
            contactIds: input.contactId ? [input.contactId] : [],
            solutionId: sol,
            title: `${company?.name.split(' ')[0] ?? 'New'} opportunity`,
            requirements: input.notes,
            value: 0,
            stage: target.stage,
            state: target.state,
            nextStep: input.nextAction?.title ?? '',
            ownerId: userId,
            createdAt: now,
            updatedAt: now,
          };
          dispatch({ type: 'addOpportunity', opp: opportunity });
        }
      }

      return { activity, followUp, opportunity, pausedSequence };
    },
    [state],
  );

  const api = useMemo<CrmApi>(
    () => ({
      state,
      me,
      myRole,
      can,
      roleOf: (id) => state.roles.find((r) => r.id === id),
      views,
      viewOf: (id) => viewMap.get(id),
      userName: (id) => state.users.find((u) => u.id === id)?.name ?? 'Unassigned',
      dispatch,
      logActivity,
    }),
    [state, me, myRole, can, views, viewMap, logActivity],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useCrm() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCrm must be used inside <CrmProvider>');
  return v;
}
