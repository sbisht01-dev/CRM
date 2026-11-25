import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowUpRight, CalendarCheck2, CalendarDays, Clock3, FileSearch, History, Plus, SlidersHorizontal, Sunrise, Sunset, Users } from 'lucide-react';
import { ATTENTION, activityLabel } from '@/lib/constants';
import { isDueToday, isOverdue, taskPriority } from '@/lib/derive';
import { daysBetween, fmtDate, fmtLongDate, greeting, relDay } from '@/lib/format';
import type { Task, TaskKind } from '@/lib/types';
import { Badge, Button, Menu, Ring, Segmented, Stat } from '@/components/ui';
import { QueueCard } from '@/components/crm/QueueCard';
import { TaskTimeline } from '@/components/crm/TaskTimeline';
import { OppStatusBadge } from '@/components/crm/Pipeline';
import { isOpen } from '@/lib/pipeline';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './MyDay.module.css';

type Tab = 'today' | 'upcoming' | 'completed';

const stagger = { animate: { transition: { staggerChildren: 0.05 } } };
const rise = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } } };

export default function MyDay() {
  const { state, me, views, viewOf } = useCrm();
  const { open } = useUi();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('today');
  const [kind, setKind] = useState<TaskKind | 'all'>('all');
  const [focus, setFocus] = useState<'overdue' | 'research' | 'meeting' | null>(null);

  const now = new Date();
  const myTasks = useMemo(() => state.tasks.filter((t) => t.ownerId === me?.id && !t.paused), [state.tasks, me]);
  const open_ = myTasks.filter((t) => !t.done);

  const overdue = open_.filter(isOverdue);
  const dueToday = open_.filter(isDueToday);
  const doneToday = myTasks.filter((t) => t.done && t.doneAt && daysBetween(t.doneAt, now) === 0);
  const todayTotal = overdue.length + dueToday.length + doneToday.length;
  const pct = todayTotal ? Math.round((doneToday.length / todayTotal) * 100) : 100;

  const myViews = views.filter((v) => v.company.ownerId === me?.id);
  const researchQueue = myViews.filter((v) => v.research !== 'complete');
  const meetings = open_.filter((t) => t.kind === 'meeting' && daysBetween(now, t.due) <= 7);

  // Timeline list
  const byPriority = (a: Task, b: Task) => taskPriority(b, state) - taskPriority(a, state) || +new Date(a.due) - +new Date(b.due);
  let list: Task[] =
    tab === 'today'
      ? [...overdue, ...dueToday].sort(byPriority)
      : tab === 'upcoming'
        ? open_.filter((t) => daysBetween(now, t.due) > 0).sort((a, b) => +new Date(a.due) - +new Date(b.due))
        : myTasks.filter((t) => t.done).sort((a, b) => +new Date(b.doneAt ?? b.due) - +new Date(a.doneAt ?? a.due));
  if (focus === 'overdue') list = list.filter(isOverdue);
  if (focus === 'research') list = list.filter((t) => t.kind === 'research');
  if (focus === 'meeting') list = list.filter((t) => t.kind === 'meeting');
  if (kind !== 'all') list = list.filter((t) => t.kind === kind);

  const complete = (t: Task) => open({ kind: 'logActivity', taskId: t.id, companyId: t.companyId, contactId: t.contactId, type: t.kind });

  // Cards
  const followUps = open_
    .filter((t) => t.contactId && t.kind !== 'research')
    .sort((a, b) => +new Date(a.due) - +new Date(b.due))
    .map((t) => {
      const c = state.contacts.find((x) => x.id === t.contactId);
      const od = isOverdue(t);
      return {
        id: t.id,
        primary: c?.name ?? 'Contact',
        secondary: viewOf(t.companyId)?.company.name,
        trailing: (
          <Badge tone={od ? 'red' : isDueToday(t) ? 'blue' : 'neutral'} size="md">
            {od ? 'Overdue' : relDay(t.due)}
          </Badge>
        ),
        onClick: () => complete(t),
      };
    });

  const discovery = myViews
    .filter((v) => v.research !== 'not_started' && (v.contacts.length === 0 || v.contacts.every((c) => !c.email && !c.phone)))
    .map((v) => ({
      id: v.company.id,
      primary: v.company.name,
      secondary: v.contacts.length ? `${v.contacts.length} contacts missing details` : undefined,
      trailing: (
        <button className="link" onClick={() => open({ kind: 'addContact', companyId: v.company.id })}>
          Add Contact
        </button>
      ),
      onClick: () => nav(`/app/companies/${v.company.id}`),
    }));

  const research = researchQueue.map((v) => ({
    id: v.company.id,
    primary: v.company.name,
    secondary: `${v.company.industry} · ${v.researchPct}% researched`,
    trailing: (
      <Link className="link" to={`/app/companies/${v.company.id}?tab=research`}>
        {v.research === 'not_started' ? 'Start Research' : 'Continue'}
      </Link>
    ),
  }));

  const opps = state.opportunities
    .filter((o) => o.ownerId === me?.id && isOpen(o))
    .map((o) => {
      const c = state.contacts.find((x) => x.id === o.contactIds[0]);
      return {
        id: o.id,
        primary: c?.name ?? o.title,
        secondary: viewOf(o.companyId)?.company.name,
        trailing: <OppStatusBadge o={o} />,
        onClick: () => nav(`/app/companies/${o.companyId}?tab=opportunities`),
      };
    });

  const attention = myViews.filter((v) => v.attention.length).slice(0, 5);

  // Continue where you left off
  const recentCompany = state.recent.companyId ? viewOf(state.recent.companyId) : undefined;
  const recentContact = state.contacts.find((c) => c.id === state.recent.contactId);
  const lastActivity = state.activities.filter((a) => a.userId === me?.id).sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
  const isEvening = now.getHours() >= 17;

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className={s.page}>
      <div className={s.top}>
        {/* ── Greeting & summary ─────────────────── */}
        <motion.section variants={rise} className={s.hero}>
          <p className={s.date}>
            <CalendarDays size={22} strokeWidth={1.6} />
            {fmtLongDate(now)}
          </p>
          <h1 className={s.greet}>
            {isEvening ? <Sunset size={30} strokeWidth={1.5} /> : <Sunrise size={30} strokeWidth={1.5} />}
            {greeting(now)}, {me?.name.split(' ')[0]}!
          </h1>
          <p className={s.focus}>
            {overdue.length
              ? `Clear ${overdue.length} overdue follow-up${overdue.length > 1 ? 's' : ''} first, then move ${opps.length} active opportunit${opps.length === 1 ? 'y' : 'ies'} forward.`
              : 'You are on track. Reach new decision-makers and progress active opportunities.'}
          </p>

          <div className={s.progressRow}>
            <Ring value={pct} size={52} stroke={5}>
              {pct}%
            </Ring>
            <div>
              <p className="label">
                {doneToday.length} of {todayTotal} tasks completed
              </p>
              <p className="caption">Reporting updates automatically as you work.</p>
            </div>
          </div>

          <div className={s.stats}>
            <Stat label="Overdue" value={overdue.length} tone="red" icon={<AlertTriangle />} active={focus === 'overdue'} onClick={() => (setTab('today'), setFocus(focus === 'overdue' ? null : 'overdue'))} />
            <Stat label="Due today" value={dueToday.length} tone="blue" icon={<Clock3 />} onClick={() => (setTab('today'), setFocus(null))} />
            <Stat label="Research" value={researchQueue.length} tone="yellow" icon={<FileSearch />} active={focus === 'research'} onClick={() => (setTab('upcoming'), setFocus(focus === 'research' ? null : 'research'))} />
            <Stat label="Meetings" value={meetings.length} tone="brand" icon={<Users />} active={focus === 'meeting'} onClick={() => (setTab('upcoming'), setFocus(focus === 'meeting' ? null : 'meeting'))} />
          </div>

          {(recentCompany || lastActivity) && (
            <div className={s.resume}>
              <span className={s.resumeIcon}>
                <History size={18} />
              </span>
              <div className={s.resumeText}>
                <p className="caption">Continue where you left off</p>
                <p className="truncate">
                  {recentCompany ? (
                    <>
                      <strong>{recentCompany.company.name}</strong>
                      {recentContact ? ` · ${recentContact.name}` : ''}
                      {lastActivity ? ` · last ${activityLabel(lastActivity.type).split(' /')[0].toLowerCase()} ${relDay(lastActivity.at).toLowerCase()}` : ''}
                    </>
                  ) : (
                    'Pick up your latest work'
                  )}
                </p>
              </div>
              {recentCompany && (
                <Button size="sm" variant="soft" onClick={() => nav(`/app/companies/${recentCompany.company.id}`)} iconRight={<ArrowUpRight size={14} />}>
                  Resume
                </Button>
              )}
            </div>
          )}
        </motion.section>

        {/* ── Follow-ups ─────────────────────────── */}
        <motion.div variants={rise} className={s.followUps}>
          <QueueCard
            queues={[
              { id: 'follow', label: 'Follow-ups', title: 'Follow-ups', subtitle: 'Waiting for response from contacts.', emptyText: 'No pending follow-up.', items: followUps },
              { id: 'discovery', label: 'Contacts', title: 'Contact Discovery', subtitle: 'Company with no active contact.', emptyText: 'No pending contact discovery.', items: discovery },
              { id: 'research', label: 'Research', title: 'Company Research', subtitle: 'Company with no research yet.', emptyText: 'No pending research.', items: research },
              { id: 'deals', label: 'Deals', title: 'Active Opportunities', subtitle: 'Contacts interested in solution.', emptyText: 'No active opportunities.', items: opps },
            ]}
          />
        </motion.div>
      </div>

      {/* ── My Day timeline ───────────────────────── */}
      <motion.section variants={rise} className={s.dayCard}>
        <div className={s.dayHead}>
          <h2 className={s.dayTitle}>My Day</h2>
          <Segmented
            id="myday"
            value={tab}
            onChange={(v) => (setTab(v), setFocus(null))}
            items={[
              { value: 'today', label: 'Today', count: overdue.length + dueToday.length },
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'completed', label: 'Completed' },
            ]}
          />
          <div className={s.dayActions}>
            <Menu
              label="Filter tasks"
              items={[
                { label: 'All types', onClick: () => setKind('all') },
                ...(['call', 'email', 'linkedin', 'meeting', 'research'] as TaskKind[]).map((k) => ({ label: activityLabel(k).split(' /')[0], onClick: () => setKind(k) })),
              ]}
              trigger={() => (
                <span className={s.ghostBtn}>
                  <SlidersHorizontal size={16} /> {kind === 'all' ? 'Filter' : activityLabel(kind).split(' /')[0]}
                </span>
              )}
            />
            <Button variant="secondary" icon={<Plus size={16} />} onClick={() => open({ kind: 'addTask' })} className={s.hideSm}>
              Add task
            </Button>
            <Button variant="secondary" icon={<ArrowUpRight size={16} />} onClick={() => nav('/app/calendar')}>
              View all
            </Button>
          </div>
        </div>
        <TaskTimeline
          tasks={list}
          onComplete={complete}
          emptyTitle={tab === 'today' ? 'All clear for today. Plan ahead from Upcoming.' : tab === 'completed' ? 'Nothing completed yet.' : 'No upcoming tasks.'}
        />
      </motion.section>

      {attention.length > 0 && (
        <motion.section variants={rise} className={s.attention}>
          <div className={s.attentionHead}>
            <span className={s.attentionIcon}>
              <AlertTriangle size={18} />
            </span>
            <div>
              <h3>Needs attention</h3>
              <p className="caption">Accounts where work is stuck — automatically detected.</p>
            </div>
            <Link to="/app/companies?view=attention" className="link" style={{ marginLeft: 'auto' }}>
              See all
            </Link>
          </div>
          <ul className={s.attentionList}>
            {attention.map((v) => (
              <li key={v.company.id}>
                <Link to={`/app/companies/${v.company.id}`} className={s.attentionRow}>
                  <span className={s.attentionName}>{v.company.name}</span>
                  <span className={s.attentionReason}>{ATTENTION[v.attention[0]]}</span>
                  {v.attention.length > 1 && <Badge tone="neutral" size="sm" dot={false}>+{v.attention.length - 1}</Badge>}
                  <span className={s.attentionWhen}>
                    <CalendarCheck2 size={14} /> {v.lastActivity ? fmtDate(v.lastActivity.at) : 'No activity'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.section>
      )}
    </motion.div>
  );
}
