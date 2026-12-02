import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, SlidersHorizontal, Video } from 'lucide-react';
import { activityLabel } from '@/lib/constants';
import { isOverdue } from '@/lib/derive';
import { cx, fmtTime, isSameDay, startOfDay } from '@/lib/format';
import type { Task, TaskKind } from '@/lib/types';
import { Button, EmptyState, IconButton, Menu } from '@/components/ui';
import { ActivityIcon } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { useIsMobile } from '@/hooks/useMediaQuery';
import s from './Calendar.module.css';

const START = 7;
const END = 21;
const ROW = 64;
/** Events closer together than this would cover each other, so they sit side by side. */
const CLASH_MS = 55 * 60_000;
const WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** Opens the meeting link; rendered only for open meetings that have one. */
function JoinLink({ task }: { task: Task }) {
  if (task.kind !== 'meeting' || !task.link || task.done) return null;
  return (
    <a className={s.join} href={task.link} target="_blank" rel="noreferrer" aria-label={`Join ${task.title}`} title={task.link}>
      <Video size={14} /> Join
    </a>
  );
}

export default function Calendar() {
  const { state, me } = useCrm();
  const { open } = useUi();
  const isMobile = useIsMobile();
  const [day, setDay] = useState(startOfDay());
  const [month, setMonth] = useState(new Date(day.getFullYear(), day.getMonth(), 1));
  const [kind, setKind] = useState<TaskKind | 'all'>('all');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const mine = useMemo(() => state.tasks.filter((t) => t.ownerId === me?.id && !t.paused && (kind === 'all' || t.kind === kind)), [state.tasks, me, kind]);
  const today = mine.filter((t) => isSameDay(t.due, day)).sort((a, b) => +new Date(a.due) - +new Date(b.due));

  const clash = (a: Task, b: Task) => a !== b && Math.abs(+new Date(a.due) - +new Date(b.due)) < CLASH_MS;
  const lanes: number[] = [];
  today.forEach((t, i) => {
    const taken = lanes.filter((_, j) => clash(today[j], t));
    let lane = 0;
    while (taken.includes(lane)) lane++;
    lanes[i] = lane;
  });
  const laneWidth = `(100% - 16px) / ${Math.max(0, ...lanes) + 1}`;

  const days = useMemo(() => {
    const first = new Date(month);
    const lead = first.getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month]);

  const pick = (d: Date) => {
    setDay(startOfDay(d));
    if (d.getMonth() !== month.getMonth()) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const shiftDay = (n: number) => pick(new Date(day.getFullYear(), day.getMonth(), day.getDate() + n));

  const at = (h: number) => {
    const d = new Date(day);
    d.setHours(h, 0, 0, 0);
    return d.toISOString();
  };

  const add = (h: number) => open({ kind: 'addTask', due: at(h), schedule: true });
  const openTask = (t: Task) => !t.done && open({ kind: 'logActivity', taskId: t.id, companyId: t.companyId, contactId: t.contactId, type: t.kind });
  const company = (id: string) => state.companies.find((c) => c.id === id)?.name;

  const nowTop = (now.getHours() - START) * ROW + (now.getMinutes() / 60) * ROW;
  const showNow = isSameDay(now, day) && now.getHours() >= START && now.getHours() < END;

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div className={s.title}>
          <CalendarDays size={24} strokeWidth={1.6} />
          <div>
            <h1>{day.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</h1>
            <p className="caption">{day.toLocaleDateString('en-IN', { weekday: 'long' })}</p>
          </div>
        </div>
        <div className={s.actions}>
          <IconButton label="Previous day" variant="secondary" onClick={() => shiftDay(-1)}>
            <ChevronLeft size={18} />
          </IconButton>
          <Button variant="secondary" onClick={() => pick(new Date())}>
            Today
          </Button>
          <IconButton label="Next day" variant="secondary" onClick={() => shiftDay(1)}>
            <ChevronRight size={18} />
          </IconButton>
          <Menu
            label="Filter"
            items={[
              { label: 'All types', onClick: () => setKind('all') },
              ...(['call', 'email', 'linkedin', 'meeting', 'research'] as TaskKind[]).map((k) => ({ label: activityLabel(k).split(' /')[0], onClick: () => setKind(k) })),
            ]}
            trigger={() => (
              <span className={s.filterBtn}>
                <SlidersHorizontal size={16} />
                <span className={s.hideXs}>{kind === 'all' ? 'Filter' : activityLabel(kind).split(' /')[0]}</span>
              </span>
            )}
          />
          <Button icon={<Plus size={16} />} aria-label="Add call or meeting" onClick={() => add(10)}>
            <span className={s.hideXs}>Add call / meeting</span>
          </Button>
        </div>
      </div>

      <div className={s.layout}>
        {/* Day view */}
        {isMobile ? (
          <div className={s.agenda}>
            {today.length === 0 ? (
              <EmptyState compact title="Nothing scheduled" description="Tap + to add a call or meeting." />
            ) : (
              today.map((t, i) => (
                <motion.div key={t.id} className={cx(s.agendaItem, s[`k_${t.kind}`], t.done && s.done)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}>
                  <button className={s.agendaMain} onClick={() => openTask(t)}>
                    <span className={s.agendaTime}>{fmtTime(t.due)}</span>
                    <span className={s.agendaBody}>
                      <strong>{t.title}</strong>
                      <span>{company(t.companyId)}</span>
                    </span>
                    {isOverdue(t) && <span className={s.overdue}>Overdue</span>}
                  </button>
                  <JoinLink task={t} />
                </motion.div>
              ))
            )}
          </div>
        ) : (
          <div className={s.day}>
            <div className={s.hours}>
              {Array.from({ length: END - START }, (_, i) => (
                <div key={i} className={s.hour} style={{ height: ROW }}>
                  {new Date(2000, 0, 1, START + i).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()}
                </div>
              ))}
            </div>
            <div className={s.slots}>
              {Array.from({ length: END - START }, (_, i) => (
                <button key={i} className={s.slot} style={{ height: ROW }} onClick={() => add(START + i)} aria-label={`Add call or meeting at ${START + i}:00`} />
              ))}
              <AnimatePresence>
                {today.map((t, i) => {
                  const d = new Date(t.due);
                  const top = Math.max(0, (d.getHours() - START) * ROW + (d.getMinutes() / 60) * ROW);
                  const shared = today.some((x) => clash(x, t));
                  return (
                    <motion.div
                      key={t.id}
                      className={cx(s.event, s[`k_${t.kind}`], t.done && s.done, isOverdue(t) && s.eventOverdue)}
                      style={{ top: top + 4, left: `calc(8px + ${lanes[i]} * ${laneWidth})`, width: shared ? `calc(${laneWidth} - 4px)` : undefined }}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <button className={s.eventMain} onClick={() => openTask(t)}>
                        <span className={s.eventTitle}>
                          <ActivityIcon type={t.kind} size={13} /> {t.title}
                        </span>
                        <span className={s.eventMeta}>
                          {company(t.companyId)} · {fmtTime(t.due)}
                        </span>
                      </button>
                      <JoinLink task={t} />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {showNow && (
                <div className={s.now} style={{ top: nowTop }}>
                  <span />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Month picker */}
        <aside className={s.side}>
          <div className={s.month}>
            <div className={s.monthHead}>
              <IconButton label="Previous month" size="sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
                <ChevronLeft size={16} />
              </IconButton>
              <span>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
              <IconButton label="Next month" size="sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
                <ChevronRight size={16} />
              </IconButton>
            </div>
            <div className={s.grid}>
              {WEEK.map((w) => (
                <span key={w} className={s.wd}>
                  {w}
                </span>
              ))}
              {days.map((d, i) =>
                d ? (
                  <button
                    key={i}
                    className={cx(s.date, isSameDay(d, day) && s.selected, isSameDay(d, new Date()) && s.today)}
                    onClick={() => pick(d)}
                    aria-label={d.toDateString()}
                    aria-pressed={isSameDay(d, day)}
                  >
                    {d.getDate()}
                    {mine.some((t) => !t.done && isSameDay(t.due, d)) && <span className={s.dot} />}
                  </button>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>
          </div>
          <div className={s.summary}>
            <p className="label">This day</p>
            <p className="caption">
              {today.filter((t) => !t.done).length} open · {today.filter((t) => t.done).length} done
            </p>
            <div className={s.legend}>
              {(['call', 'email', 'meeting', 'research'] as TaskKind[]).map((k) => (
                <span key={k} className={cx(s.legendItem, s[`k_${k}`])}>
                  {activityLabel(k).split(' /')[0]}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
