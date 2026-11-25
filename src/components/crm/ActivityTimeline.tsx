import { motion } from 'framer-motion';
import { activityLabel, outcomeMeta } from '@/lib/constants';
import { cx, fmtDate, fmtTime, relDay } from '@/lib/format';
import type { Activity } from '@/lib/types';
import { Badge, EmptyState } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { ActivityIcon } from './meta';
import s from './ActivityTimeline.module.css';

interface Props {
  activities: Activity[];
  view?: 'detailed' | 'minimal';
  showCompany?: boolean;
  showContact?: boolean;
  emptyText?: string;
}

/** Chronological activity history — "minimal" is the compact visual strip from the notes. */
export function ActivityTimeline({ activities, view = 'detailed', showCompany, showContact = true, emptyText = 'No activity yet.' }: Props) {
  const { state, userName } = useCrm();
  if (!activities.length) return <EmptyState compact title={emptyText} description="Log a call, email or meeting and it will appear here." />;

  if (view === 'minimal') {
    const list = [...activities].reverse();
    return (
      <div className={s.strip} role="list">
        {list.map((a, i) => {
          const o = outcomeMeta(a.outcome);
          const contact = state.contacts.find((c) => c.id === a.contactId);
          return (
            <motion.div
              key={a.id}
              role="listitem"
              className={s.stripItem}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1, transition: { delay: i * 0.03 } }}
              title={`${activityLabel(a.type)} · ${o.label}${contact ? ' · ' + contact.name : ''}\n${a.notes}`}
            >
              <span className={cx(s.stripDot, s[`tone_${o.tone}`])}>
                <ActivityIcon type={a.type} size={14} />
              </span>
              <span className={s.stripDate}>{fmtDate(a.at)}</span>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <ol className={s.list}>
      {activities.map((a, i) => {
        const o = outcomeMeta(a.outcome);
        const contact = state.contacts.find((c) => c.id === a.contactId);
        const company = state.companies.find((c) => c.id === a.companyId);
        return (
          <motion.li
            key={a.id}
            className={s.item}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 8) * 0.03 } }}
          >
            <span className={cx(s.icon, s[`tone_${o.tone}`])}>
              <ActivityIcon type={a.type} size={15} />
            </span>
            <div className={s.body}>
              <div className={s.head}>
                <p className={s.what}>
                  <strong>{activityLabel(a.type)}</strong>
                  {showContact && contact && <> with {contact.name}</>}
                  {showCompany && company && <span className={s.muted}> · {company.name}</span>}
                </p>
                {a.type !== 'research' && a.type !== 'note' && (
                  <Badge tone={o.tone} size="sm">
                    {o.label}
                  </Badge>
                )}
              </div>
              {a.notes && <p className={s.notes}>{a.notes}</p>}
              <p className={s.meta}>
                {relDay(a.at)} · {fmtTime(a.at)} · {userName(a.userId)}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
