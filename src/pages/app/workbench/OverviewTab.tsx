import { useState } from 'react';
import { ArrowRight, Factory, Plus, Trash2 } from 'lucide-react';
import { solutionName } from '@/lib/constants';
import { isOverdue, type CompanyView } from '@/lib/derive';
import { cx, fmtTime, inr, relDay, uid } from '@/lib/format';
import { Button, Card, CardHeader, Checkbox, IconButton, Input, Progress } from '@/components/ui';
import { InlineEdit } from '@/components/crm/InlineEdit';
import { ActivityIcon, SolutionBadge } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

export function OverviewTab({ view: v, onOpenResearch }: { view: CompanyView; onOpenResearch: () => void }) {
  const { state, can, dispatch } = useCrm();
  const ro = !can('companies.edit');
  const { open } = useUi();
  const c = v.company;
  const save = (k: keyof typeof c) => (val: string) => dispatch({ type: 'updateCompany', id: c.id, patch: { [k]: val } });
  const [plantName, setPlantName] = useState('');
  const [plantLoc, setPlantLoc] = useState('');

  const addPlant = () => {
    if (!plantName.trim()) return;
    dispatch({ type: 'updateCompany', id: c.id, patch: { plants: [...c.plants, { id: uid('p'), name: plantName.trim(), location: plantLoc.trim() }] } });
    setPlantName('');
    setPlantLoc('');
  };

  return (
    <div className={s.stack}>
      {/* Next actions */}
      <Card>
        <CardHeader
          title="Next actions"
          subtitle={v.openTasks.length ? 'What needs to happen next for this account.' : 'Nothing scheduled — keep the account moving.'}
          actions={
            <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => open({ kind: 'addTask', companyId: c.id })}>
              Add
            </Button>
          }
        />
        {v.openTasks.length > 0 && (
          <ul className={s.tasks}>
            {v.openTasks.slice(0, 5).map((t) => {
              const contact = state.contacts.find((x) => x.id === t.contactId);
              const od = isOverdue(t);
              return (
                <li key={t.id} className={s.task}>
                  <Checkbox checked={false} label="Complete task" onChange={() => open({ kind: 'logActivity', taskId: t.id, companyId: c.id, contactId: t.contactId, type: t.kind })} />
                  <span className={s.taskIcon}>
                    <ActivityIcon type={t.kind} size={14} />
                  </span>
                  <div className={s.taskText}>
                    <p className="truncate">{t.title}</p>
                    <p className="caption truncate">{contact ? `${contact.name} · ${contact.designation || contact.department}` : 'Company-level'}</p>
                  </div>
                  <span className={cx(s.taskDue, od && s.taskOverdue)}>{od ? 'Overdue' : `${relDay(t.due)}, ${fmtTime(t.due)}`}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Business details */}
      <Card>
        <CardHeader title="Business details" subtitle="Click any field to edit." />
        <div className={s.fieldsGrid}>
          <InlineEdit readOnly={ro} label="Name" value={c.name} onSave={save('name')} />
          <InlineEdit readOnly={ro} label="Industry" value={c.industry} onSave={save('industry')} />
          <InlineEdit readOnly={ro} label="City" value={c.city} onSave={save('city')} />
          <InlineEdit readOnly={ro} label="Location" value={c.location} onSave={save('location')} />
          <InlineEdit readOnly={ro} label="Email" value={c.email} onSave={save('email')} type="email" />
          <InlineEdit readOnly={ro} label="Website" value={c.website} onSave={save('website')} />
          <InlineEdit readOnly={ro} label="LinkedIn" value={c.linkedin ?? ''} onSave={save('linkedin')} />
          <InlineEdit readOnly={ro}
            label="Annual revenue"
            value={c.revenue != null ? String(c.revenue) : ''}
            display={inr(c.revenue)}
            onSave={(val) => dispatch({ type: 'updateCompany', id: c.id, patch: { revenue: val ? Number(val.replace(/[₹,\s]/g, '')) || undefined : undefined } })}
          />
        </div>
      </Card>

      <div className={s.twoCol}>
        {/* Research snapshot */}
          <Card>
            <CardHeader
              title="Research"
              subtitle={`${v.researchPct}% complete`}
              actions={
                <Button size="sm" variant="ghost" iconRight={<ArrowRight size={14} />} onClick={onOpenResearch}>
                  Open
                </Button>
              }
            />
            <Progress value={v.researchPct} tone={v.researchPct === 100 ? 'green' : 'brand'} />
            {c.research.challenges && <p className={s.snippet}>{c.research.challenges}</p>}
            <div className={s.solutionChips}>
              {c.research.solutions.length ? (
                c.research.solutions.map((x) => (
                  <span key={x.solutionId} className={s.solutionChip}>
                    {solutionName(x.solutionId)}
                    <SolutionBadge status={x.status} size="sm" />
                  </span>
                ))
              ) : (
                <button className="link" onClick={onOpenResearch}>
                  Select relevant TFrenzy solutions
                </button>
              )}
            </div>
          </Card>

          {/* Plants */}
          <Card>
            <CardHeader title="Plants & units" subtitle={`${c.plants.length} ${c.plants.length === 1 ? 'plant' : 'plants'}`} icon={<Factory size={18} />} />
            <ul className={s.plants}>
              {c.plants.map((p) => (
                <li key={p.id}>
                  <div>
                    <p>{p.name}</p>
                    <p className="caption">
                      {p.location || '—'} · {v.contacts.filter((x) => x.plantId === p.id).length} contacts
                    </p>
                  </div>
                  {!ro && <IconButton label={`Remove ${p.name}`} size="sm" onClick={() => dispatch({ type: 'updateCompany', id: c.id, patch: { plants: c.plants.filter((x) => x.id !== p.id) } })}>
                    <Trash2 size={14} />
                  </IconButton>}
                </li>
              ))}
            </ul>
            {!ro && (
            <div className={s.addPlant}>
              <Input placeholder="Plant name" aria-label="New plant name" value={plantName} onChange={(e) => setPlantName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addPlant()} />
              <Input placeholder="Location" aria-label="New plant location" value={plantLoc} onChange={(e) => setPlantLoc(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addPlant()} />
              <Button variant="soft" onClick={addPlant} disabled={!plantName.trim()} icon={<Plus size={16} />}>
                Add
              </Button>
            </div>
            )}
          </Card>
      </div>
    </div>
  );
}
