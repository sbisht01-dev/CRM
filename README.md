# TFrenzy Sales — React SaaS CRM

A premium, mobile-first sales workbench for industrial solution teams.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

Open `/` for the marketing site, `/signup` for company onboarding, or `/login` → pick a demo
user (Salesperson / Manager / Admin) to explore the app with sample data.
Demo data persists in `localStorage`; reset it from the avatar menu → **Reset demo data**.

## Stack

Vite · React 18 · TypeScript · React Router · Framer Motion · Lucide icons · CSS Modules.
No UI framework — every component is built on the Figma tokens.

## Structure

```
src/
  styles/tokens.css        Figma variables (Font / Primary / Semantic / Radius / Spacing) as CSS vars
  lib/                     types, constants (solutions, outcomes, stages, plans), formatters,
                           derive.ts — automatic statuses & "Needs Attention" rules
  data/seed.ts             sample data, dated relative to today
  store/CrmStore.tsx       app state + logActivity() automation (follow-ups, opportunities, sequence pause)
  store/UiStore.tsx        global modals + toasts
  components/ui/           design-system primitives (Button, Badge, Card, Form, Modal, Segmented, Menu…)
  components/crm/          domain components (ActionListCard, TaskTimeline, ActivityTimeline, DataTable…)
  components/crm/modals/   Add Company, Add Contact, Log Activity, Add Task, Add Opportunity, ⌘K palette
  components/layout/       AppShell (sidebar → icon rail → bottom tabs), Logo
  pages/marketing/         Landing, Pricing, Login, Signup (onboarding)
  pages/app/               My Day, Companies, Workbench, Contact, Opportunities, Calendar, Reports, Settings
```

## Design rules

- Components only use tokens from `tokens.css` — never raw hex/px values for brand, radius or spacing.
- Statuses are **derived**, never stored (`lib/derive.ts`). Add a rule there and every screen updates.
- Open a modal from anywhere with `useUi().open({ kind: 'logActivity', companyId })`.
- Breakpoints: ≤767px mobile (bottom tabs, sheets, card lists), ≤1100px tablet (icon rail), desktop above.
- Motion respects `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`.

## Opportunity pipeline

Stage → State, defined once in `src/lib/pipeline.ts`:
New · Qualification (Requirement Discovery → Solution Discussion → Technical Evaluation) ·
Proposal (Submitted → Negotiation → Approval) · Closed (Won / Lost) · Disqualified · On Hold.
Lost, Disqualified and On Hold require a reason; On Hold remembers where to resume. Logged outcomes
advance deals automatically (Interested → Requirement Discovery, Meeting scheduled → Solution Discussion,
Proposal sent → Submitted) but never move them backwards.

## Admin, roles & permissions

Sign in as **Neha Kulkarni (Admin)** on `/login` to see the Admin area (sidebar → *Users & roles*).

- **Users** (`/app/admin/users`): invite (multi-row, seat-aware), change roles inline, suspend/reactivate,
  resend invites, and remove users — their companies, tasks and deals are transferred to a teammate you pick.
- **Roles & permissions** (`/app/admin/roles`): create, duplicate, recolour and delete roles; toggle 13
  permissions grouped by module; or use **Compare permissions** to edit every role in one matrix.
- **Audit log** (`/app/admin/audit`): every user, role, plan and seat change with who/when/what.

Safeguards: the Admin role always keeps every permission, you can't change your own role or suspend
yourself, the last active admin can't be demoted/removed, deleted roles move their users to another
role, and suspended users are signed out and blocked at login.

Permissions live in `src/lib/permissions.ts`. Check them with `useCrm().can('data.export')` or
`<Can perm="data.export">…</Can>`. Global modals are guarded centrally in `UiStore.open()`, so any
"Add / Log / New" button respects permissions automatically.

## Connecting a backend

`CrmStore` is the single seam: replace the reducer's `localStorage` persistence with API calls
(or React Query) keeping the same action names, and the UI needs no changes.
