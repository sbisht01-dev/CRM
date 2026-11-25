import { useState } from 'react';
import { GitCommitHorizontal, List, X } from 'lucide-react';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { isOverdue, type CompanyView } from '@/lib/derive';
import { cx, fmtTime, relDay } from '@/lib/format';
import type { ID } from '@/lib/types';
import { Card, CardHeader, Segmented } from '@/components/ui';
import { ActivityTimeline } from '@/components/crm/ActivityTimeline';
import { ActivityIcon } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

export function ActivityPanel({ view: v, contactId, onClearContact }: { view: CompanyView; contactId: ID | null; onClearContact: () => void }) {
  const { state } = useCrm();
  const { open } = useUi();
  const [mode, setMode] = useState<'detailed' | 'minimal'>('detailed');
  const contact = state.contacts.find((c) => c.id === contactId);

  const acts = contactId ? v.activities.filter((a) => a.contactId === contactId) : v.activities;
  const tasks = contactId ? v.openTasks.filter((t) => t.contactId === contactId) : v.openTasks;
  const count = (t: string) => acts.filter((a) => a.type === t).length;

  return (
    <Card>
      <CardHeader
        title="Activities & Follow-ups"
        subtitle={`${count('call')} calls · ${count('email')} emails · ${count('meeting')} meetings`}
        actions={
          <Segmented
            id="act-mode"
            value={mode}
            onChange={setMode}
            items={[
              { value: 'detailed', label: <List size={15} aria-label="Detailed view" /> },
              { value: 'minimal', label: <GitCommitHorizontal size={15} aria-label="Minimal timeline" /> },
            ]}
          />
        }
      />

      {contact && (
        <div className={s.filterChip}>
          Showing history for <strong>{contact.name}</strong>
          <button aria-label="Show all contacts" onClick={onClearContact}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Quick activity entry */}
      <div className={s.quickLog}>
        {ACTIVITY_TYPES.filter((a) => a.id !== 'research').map((a) => (
          <button key={a.id} className={s.quickBtn} onClick={() => open({ kind: 'logActivity', companyId: v.company.id, contactId: contactId ?? undefined, type: a.id })}>
            <ActivityIcon type={a.id} size={16} />
            <span>{a.label.split(' /')[0]}</span>
          </button>
        ))}
      </div>

      {tasks.length > 0 && (
        <div className={s.upcoming}>
          <p className={s.upcomingLabel}>Upcoming</p>
          {tasks.slice(0, 3).map((t) => (
            <button key={t.id} className={s.upcomingRow} onClick={() => open({ kind: 'logActivity', taskId: t.id, companyId: t.companyId, contactId: t.contactId, type: t.kind })}>
              <ActivityIcon type={t.kind} size={14} />
              <span className="truncate" style={{ flex: 1 }}>
                {t.title}
              </span>
              <span className={cx(s.upcomingDue, isOverdue(t) && s.taskOverdue)}>{isOverdue(t) ? 'Overdue' : `${relDay(t.due)} ${fmtTime(t.due)}`}</span>
            </button>
          ))}
        </div>
      )}

      <ActivityTimeline activities={acts} view={mode} showContact={!contactId} emptyText={contact ? `No activity with ${contact.name.split(' ')[0]} yet.` : 'No activity yet.'} />
    </Card>
  );
}
