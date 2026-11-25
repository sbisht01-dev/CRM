import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Ban, CreditCard, KeyRound, RotateCcw, Send, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { fmtDate, fmtTime, relDay } from '@/lib/format';
import { Avatar, EmptyState, SearchInput, Select } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import s from './Admin.module.css';

const ICON: Record<string, typeof UserPlus> = {
  'Invited user': UserPlus,
  'Removed user': Trash2,
  'Changed role': KeyRound,
  'Suspended user': Ban,
  'Reactivated user': RotateCcw,
  'Resent invite': Send,
  'Created role': ShieldCheck,
  'Updated role': ShieldCheck,
  'Deleted role': Trash2,
  'Changed plan': CreditCard,
  'Changed seats': CreditCard,
};

/** Who changed access, and when — every admin action is recorded by the store. */
export default function Audit() {
  const { state, userName } = useCrm();
  const [q, setQ] = useState('');
  const [action, setAction] = useState('');

  const entries = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.audit
      .filter((e) => !action || e.action === action)
      .filter((e) => !term || `${e.action} ${e.target} ${e.detail ?? ''} ${userName(e.actorId)}`.toLowerCase().includes(term))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }, [state.audit, q, action, userName]);

  const days = useMemo(() => {
    const m = new Map<string, typeof entries>();
    entries.forEach((e) => {
      const k = relDay(e.at).includes('ago') || relDay(e.at).startsWith('in') ? fmtDate(e.at, { day: 'numeric', month: 'long' }) : relDay(e.at);
      m.set(k, [...(m.get(k) ?? []), e]);
    });
    return [...m.entries()];
  }, [entries]);

  const actions = [...new Set(state.audit.map((e) => e.action))].map((a) => ({ value: a, label: a }));

  return (
    <div className={s.section}>
      <div className={s.toolbar}>
        <SearchInput value={q} onChange={setQ} placeholder="Search people, roles or changes…" className={s.search} />
        <Select aria-label="Filter by action" placeholder="All actions" value={action} onChange={(e) => setAction(e.target.value)} options={actions} className={s.filter} />
      </div>
      {!entries.length ? (
        <EmptyState title="No matching events" description="User, role and billing changes appear here as they happen." />
      ) : (
        <div className={s.audit}>
          {days.map(([day, list]) => (
            <section key={day}>
              <p className={s.auditDay}>{day}</p>
              <ul className={s.auditList}>
                {list.map((e, i) => {
                  const Icon = ICON[e.action] ?? ShieldCheck;
                  return (
                    <motion.li key={e.id} className={s.auditItem} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.03 } }}>
                      <span className={s.auditIcon}>
                        <Icon size={15} />
                      </span>
                      <div className={s.auditBody}>
                        <p>
                          <strong>{userName(e.actorId)}</strong> {e.action.toLowerCase()} <strong>{e.target}</strong>
                        </p>
                        {e.detail && <p className={s.auditDetail}>{e.detail}</p>}
                      </div>
                      <span className={s.auditMeta}>
                        <Avatar name={userName(e.actorId)} size={20} />
                        {fmtTime(e.at)}
                      </span>
                    </motion.li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
