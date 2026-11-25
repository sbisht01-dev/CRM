import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { activityLabel } from '@/lib/constants';
import { isOverdue } from '@/lib/derive';
import { cx, fmtDate, fmtTime, isSameDay } from '@/lib/format';
import type { Task } from '@/lib/types';
import { Checkbox, EmptyState, IconButton } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { ActivityIcon } from './meta';
import s from './TaskTimeline.module.css';

interface Props {
  tasks: Task[];
  onComplete: (t: Task) => void;
  emptyTitle?: string;
}

/**
 * Horizontally scrollable task cards hanging from a timeline — the
 * "My Day" strip from the Figma frame.
 */
export function TaskTimeline({ tasks, onComplete, emptyTitle = 'Nothing scheduled — enjoy the clear runway.' }: Props) {
  const { state } = useCrm();
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * 300, behavior: 'smooth' });

  if (!tasks.length) return <EmptyState title={emptyTitle} />;

  return (
    <div className={s.wrap}>
      <IconButton label="Scroll left" size="sm" variant="secondary" className={cx(s.edge, s.edgeL)} onClick={() => scroll(-1)}>
        <ChevronLeft size={16} />
      </IconButton>
      <IconButton label="Scroll right" size="sm" variant="secondary" className={cx(s.edge, s.edgeR)} onClick={() => scroll(1)}>
        <ChevronRight size={16} />
      </IconButton>
      <div className={s.track} ref={track}>
        <AnimatePresence initial={false} mode="popLayout">
          {tasks.map((t, i) => {
            const company = state.companies.find((c) => c.id === t.companyId);
            const contact = state.contacts.find((c) => c.id === t.contactId);
            const overdue = isOverdue(t);
            const tone = t.done ? 'done' : overdue ? 'overdue' : 'upcoming';
            const when = isSameDay(t.due, new Date()) ? fmtTime(t.due) : `${fmtDate(t.due)} · ${fmtTime(t.due)}`;
            return (
              <motion.div
                key={t.id}
                layout
                className={s.slot}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04 } }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <article className={cx(s.card, t.done && s.cardDone)}>
                  <div className={s.top}>
                    <div className={s.info}>
                      <p className={s.kind}>
                        <span className={cx(s.kindIcon, s[`k_${t.kind}`])}>
                          <ActivityIcon type={t.kind} size={13} />
                        </span>
                        {activityLabel(t.kind).split(' /')[0]}
                      </p>
                      <p className={cx(s.company, 'truncate')}>{company?.name ?? 'Unknown company'}</p>
                    </div>
                    <span className={cx(s.time, s[tone])}>{overdue ? 'Overdue' : when}</span>
                  </div>
                  <p className={cx(s.title, 'truncate')} title={t.title}>
                    {t.title}
                  </p>
                  {contact && <p className={cx(s.contact, 'truncate')}>{contact.name} · {contact.department}</p>}
                  <div className={s.foot}>
                    <label className={s.done}>
                      <Checkbox checked={t.done} onChange={() => !t.done && onComplete(t)} label={`Mark "${t.title}" done`} />
                      <span>{t.done ? 'Done' : 'Mark done'}</span>
                    </label>
                    <Link to={`/app/companies/${t.companyId}`} className={s.open}>
                      Open Workbench <ChevronRight size={14} />
                    </Link>
                  </div>
                </article>
                <span className={cx(s.stem, s[`stem_${tone}`])} aria-hidden />
                <span className={s.rail} aria-hidden />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
