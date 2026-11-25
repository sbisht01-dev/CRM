import { useNavigate } from 'react-router-dom';
import { CalendarPlus, ExternalLink, FileText, Globe, Handshake, Linkedin, Mail, MapPin, Plus, UserPlus } from 'lucide-react';
import { ATTENTION } from '@/lib/constants';
import type { CompanyView } from '@/lib/derive';
import { inrCompact } from '@/lib/format';
import { Avatar, Badge, Button, Menu, Select } from '@/components/ui';
import { EngagementBadge, ResearchBadge } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

const href = (u: string) => (u.startsWith('http') ? u : `https://${u}`);

export function WorkbenchHeader({ view: v }: { view: CompanyView }) {
  const { state, can, dispatch } = useCrm();
  const { open } = useUi();
  const nav = useNavigate();
  const c = v.company;
  const canReassign = can('companies.assign');

  return (
    <header className={s.header}>
      <div className={s.headMain}>
        <Avatar name={c.name} size={56} square />
        <div className={s.headText}>
          <h1 className={s.name}>{c.name}</h1>
          <p className={s.meta}>
            <span>
              <MapPin size={14} /> {c.location || c.city || 'Location not added'}
            </span>
            <span>{c.industry}</span>
            {c.revenue != null && <span>{inrCompact(c.revenue)} revenue</span>}
          </p>
          <div className={s.badges}>
            <ResearchBadge status={v.research} />
            <EngagementBadge status={v.engagement} />
            {v.pipelineValue > 0 && (
              <Badge tone="green" dot={false} icon={<Handshake size={13} />}>
                {inrCompact(v.pipelineValue)} pipeline
              </Badge>
            )}
            {v.attention.slice(0, 1).map((a) => (
              <Badge key={a} tone="yellow">
                {ATTENTION[a]}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className={s.headSide}>
        <div className={s.links}>
          {c.website && (
            <a href={href(c.website)} target="_blank" rel="noreferrer" title={c.website} className={s.linkBtn}>
              <Globe size={16} />
            </a>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} title={c.email} className={s.linkBtn}>
              <Mail size={16} />
            </a>
          )}
          {c.linkedin && (
            <a href={href(c.linkedin)} target="_blank" rel="noreferrer" title="LinkedIn" className={s.linkBtn}>
              <Linkedin size={16} />
            </a>
          )}
          {c.mapUrl && (
            <a href={href(c.mapUrl)} target="_blank" rel="noreferrer" title="Google Maps" className={s.linkBtn}>
              <ExternalLink size={16} />
            </a>
          )}
          {canReassign ? (
            <Select
              aria-label="Owner"
              value={c.ownerId}
              onChange={(e) => dispatch({ type: 'updateCompany', id: c.id, patch: { ownerId: e.target.value } })}
              options={state.users.map((u) => ({ value: u.id, label: u.name }))}
              className={s.ownerSelect}
            />
          ) : (
            <span className={s.owner}>
              <Avatar name={state.users.find((u) => u.id === c.ownerId)?.name ?? '?'} size={24} />
              {state.users.find((u) => u.id === c.ownerId)?.name}
            </span>
          )}
        </div>
        <div className={s.headActions}>
          {can('contacts.manage') && (
            <Button variant="secondary" icon={<UserPlus size={16} />} onClick={() => open({ kind: 'addContact', companyId: c.id })}>
              Add Contact
            </Button>
          )}
          {can('activities.log') && (
            <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'logActivity', companyId: c.id })}>
              Log Activity
            </Button>
          )}
          <Menu
            items={[
              { label: 'Schedule follow-up', icon: <CalendarPlus />, onClick: () => open({ kind: 'addTask', companyId: c.id }) },
              { label: 'New opportunity', icon: <Handshake />, onClick: () => open({ kind: 'addOpportunity', companyId: c.id }) },
              { label: 'Research', icon: <FileText />, onClick: () => nav(`?tab=research`) },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
