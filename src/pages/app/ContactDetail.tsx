import { Link, useParams } from 'react-router-dom';
import { CalendarPlus, ChevronRight, Linkedin, Mail, MessageCircle, Phone, Plus } from 'lucide-react';
import { contactStatus, isOverdue, missingInfo } from '@/lib/derive';
import { cx, fmtTime, relDay } from '@/lib/format';
import type { ActivityType } from '@/lib/types';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Segmented } from '@/components/ui';
import { ActivityTimeline } from '@/components/crm/ActivityTimeline';
import { InlineEdit } from '@/components/crm/InlineEdit';
import { ActivityIcon, ContactBadge, channelHref } from '@/components/crm/meta';
import { OppStatusBadge } from '@/components/crm/Pipeline';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { useState } from 'react';
import s from './workbench/Workbench.module.css';
import c2 from './ContactDetail.module.css';

export default function ContactDetail() {
  const { id } = useParams();
  const { state, can, dispatch } = useCrm();
  const ro = !can('contacts.manage');
  const { open } = useUi();
  const [mode, setMode] = useState<'detailed' | 'minimal'>('detailed');
  const c = state.contacts.find((x) => x.id === id);
  if (!c) return <EmptyState title="Contact not found" action={<Link to="/app/companies?tab=contacts" className="link">Back to contacts</Link>} />;

  const company = state.companies.find((x) => x.id === c.companyId);
  const acts = state.activities.filter((a) => a.contactId === c.id).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const tasks = state.tasks.filter((t) => t.contactId === c.id && !t.done).sort((a, b) => +new Date(a.due) - +new Date(b.due));
  const opps = state.opportunities.filter((o) => o.contactIds.includes(c.id));
  const missing = missingInfo(c);
  const save = (k: keyof typeof c) => (v: string) => dispatch({ type: 'updateContact', id: c.id, patch: { [k]: v || undefined } });

  const channels: { t: ActivityType; icon: typeof Phone; label: string }[] = [
    { t: 'call', icon: Phone, label: 'Call' },
    { t: 'email', icon: Mail, label: 'Email' },
    { t: 'whatsapp', icon: MessageCircle, label: 'WhatsApp' },
    { t: 'linkedin', icon: Linkedin, label: 'LinkedIn' },
  ];

  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <Link to="/app/companies?tab=contacts">Contacts</Link>
        <ChevronRight size={14} />
        {company && (
          <>
            <Link to={`/app/companies/${company.id}`}>{company.name}</Link>
            <ChevronRight size={14} />
          </>
        )}
        <span className="truncate">{c.name}</span>
      </nav>

      <header className={s.header}>
        <div className={s.headMain}>
          <Avatar name={c.name} size={56} />
          <div className={s.headText}>
            <h1 className={s.name}>{c.name}</h1>
            <p className={s.meta}>
              <span>{c.designation || c.department}</span>
              {company && (
                <span>
                  <Link to={`/app/companies/${company.id}`} className="link">
                    {company.name}
                  </Link>
                </span>
              )}
            </p>
            <div className={s.badges}>
              <ContactBadge status={contactStatus(c, state.activities)} />
              {c.verified ? <Badge tone="green">Verified</Badge> : missing.length > 0 && <Badge tone="yellow">Missing {missing.join(', ')}</Badge>}
              {c.source && (
                <Badge tone="neutral" dot={false}>
                  Source: {c.source}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className={s.headSide}>
          <div className={c2.channels}>
            {channels.map(({ t, icon: Icon, label }) => {
              const href = channelHref(t, c);
              return (
                <a
                  key={t}
                  href={href}
                  target={t === 'linkedin' || t === 'whatsapp' ? '_blank' : undefined}
                  rel="noreferrer"
                  className={cx(c2.channel, !href && c2.off)}
                  aria-disabled={!href}
                  onClick={(e) => {
                    if (!href) e.preventDefault();
                    open({ kind: 'logActivity', companyId: c.companyId, contactId: c.id, type: t });
                  }}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </a>
              );
            })}
          </div>
          <div className={s.headActions}>
            <Button variant="secondary" icon={<CalendarPlus size={16} />} onClick={() => open({ kind: 'addTask', companyId: c.companyId, contactId: c.id })}>
              Follow-up
            </Button>
            <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'logActivity', companyId: c.companyId, contactId: c.id })}>
              Log Activity
            </Button>
          </div>
        </div>
      </header>

      <div className={s.grid}>
        <div className={s.stack}>
          <Card>
            <CardHeader
              title="Communication history"
              subtitle={`${acts.length} interactions`}
              actions={
                <Segmented
                  id="c-mode"
                  value={mode}
                  onChange={setMode}
                  items={[
                    { value: 'detailed', label: 'Detailed' },
                    { value: 'minimal', label: 'Minimal' },
                  ]}
                />
              }
            />
            <ActivityTimeline activities={acts} view={mode} showContact={false} emptyText={`No activity with ${c.name.split(' ')[0]} yet.`} />
          </Card>
        </div>
        <aside className={s.stack}>
          <Card>
            <CardHeader title="Follow-ups" subtitle="Separate history for this contact." />
            {tasks.length ? (
              <ul className={s.tasks}>
                {tasks.map((t) => (
                  <li key={t.id} className={s.task} style={{ cursor: 'pointer' }} onClick={() => open({ kind: 'logActivity', taskId: t.id, companyId: t.companyId, contactId: t.contactId, type: t.kind })}>
                    <span className={s.taskIcon}>
                      <ActivityIcon type={t.kind} size={14} />
                    </span>
                    <div className={s.taskText}>
                      <p className="truncate">{t.title}</p>
                      {t.paused && <p className="caption">Paused — contact responded</p>}
                    </div>
                    <span className={cx(s.taskDue, isOverdue(t) && s.taskOverdue)}>{isOverdue(t) ? 'Overdue' : `${relDay(t.due)}, ${fmtTime(t.due)}`}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="caption">No follow-ups scheduled.</p>
            )}
          </Card>
          <Card>
            <CardHeader title="Details" subtitle="Click to edit." />
            <div className={s.fields}>
              <InlineEdit readOnly={ro} label="Name" value={c.name} onSave={save('name')} />
              <InlineEdit readOnly={ro} label="Designation" value={c.designation} onSave={save('designation')} />
              <InlineEdit readOnly={ro} label="Department" value={c.department} onSave={save('department')} />
              <InlineEdit readOnly={ro} label="Business email" value={c.email ?? ''} onSave={save('email')} type="email" />
              <InlineEdit readOnly={ro} label="Phone" value={c.phone ?? ''} onSave={save('phone')} type="tel" />
              <InlineEdit readOnly={ro} label="LinkedIn" value={c.linkedin ?? ''} onSave={save('linkedin')} />
            </div>
            {!c.verified && !ro && (
              <Button size="sm" variant="soft" style={{ marginTop: 12 }} onClick={() => dispatch({ type: 'updateContact', id: c.id, patch: { verified: true } })}>
                Mark details as verified
              </Button>
            )}
          </Card>
          {opps.length > 0 && (
            <Card>
              <CardHeader title="Opportunities" />
              {opps.map((o) => (
                <Link key={o.id} to={`/app/companies/${o.companyId}?tab=opportunities`} className={c2.opp}>
                  <span className="truncate">{o.title}</span>
                  <OppStatusBadge o={o} size="sm" />
                </Link>
              ))}
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
