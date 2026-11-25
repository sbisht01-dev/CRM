import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, CalendarPlus, Download, FileText, Handshake, Plus, Send, UserCog, UserPlus, Users, X, AlarmClock } from 'lucide-react';
import { ATTENTION, activityLabel, solutionName } from '@/lib/constants';
import { isActive, isOpen, statusLabel } from '@/lib/pipeline';
import { contactStatus, isOverdue, missingInfo, type CompanyView } from '@/lib/derive';
import { cx, fmtDate, fromToday, inr, inrCompact, relDay, uid } from '@/lib/format';
import type { Contact } from '@/lib/types';
import { Avatar, Badge, Button, Menu, PageHeader, SearchInput, Segmented, Select, Stat, EmptyState } from '@/components/ui';
import { DataTable, type Column } from '@/components/crm/DataTable';
import { CopyButton, NameCell, Stacked } from '@/components/crm/CellParts';
import { ContactBadge, EngagementBadge, ResearchBadge } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Companies.module.css';

type View = 'all' | 'mine' | 'attention' | 'unresearched' | 'no_contacts' | 'not_contacted' | 'follow_ups' | 'interested' | 'opportunities' | 'dormant';

const VIEWS: { value: View; label: string; test: (v: CompanyView, me?: string) => boolean }[] = [
  { value: 'all', label: 'All', test: () => true },
  { value: 'mine', label: 'My Companies', test: (v, me) => v.company.ownerId === me },
  { value: 'attention', label: 'Needs Attention', test: (v) => v.attention.length > 0 },
  { value: 'unresearched', label: 'Unresearched', test: (v) => v.research !== 'complete' },
  { value: 'no_contacts', label: 'No Contacts', test: (v) => v.contacts.length === 0 },
  { value: 'not_contacted', label: 'Not Contacted', test: (v) => v.engagement === 'not_contacted' },
  { value: 'follow_ups', label: 'Follow-ups Due', test: (v) => v.openTasks.some((t) => isOverdue(t) || new Date(t.due) <= new Date(fromToday(0, 23, 59))) },
  { value: 'interested', label: 'Interested', test: (v) => v.engagement === 'interested' },
  { value: 'opportunities', label: 'Active Opportunities', test: (v) => v.opportunities.some(isActive) },
  { value: 'dormant', label: 'Dormant', test: (v) => v.attention.includes('dormant') },
];

function downloadCsv(name: string, rows: (string | number | undefined)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Companies() {
  const { state, me, can, views: allViews, userName, dispatch } = useCrm();
  // Without view_all a user only ever sees accounts they own.
  const views = useMemo(() => (can('companies.view_all') ? allViews : allViews.filter((v) => v.company.ownerId === me?.id)), [allViews, can, me]);
  const { open, toast } = useUi();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const entity = (params.get('tab') as 'companies' | 'contacts') ?? 'companies';
  const view = (params.get('view') as View) ?? 'all';
  const [q, setQ] = useState('');
  const [owner, setOwner] = useState('');
  const [industry, setIndustry] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
    setSelected(new Set());
  };

  const isManager = can('reports.team');

  /* ── Companies ─────────────────────────── */
  const term = q.trim().toLowerCase();
  const filtered = useMemo(() => {
    const test = VIEWS.find((v) => v.value === view)?.test ?? (() => true);
    return views
      .filter((v) => test(v, me?.id))
      .filter((v) => !owner || v.company.ownerId === owner)
      .filter((v) => !industry || v.company.industry === industry)
      .filter((v) => {
        if (!term) return true;
        const c = v.company;
        return [c.name, c.industry, c.city, c.location, ...c.plants.map((p) => p.name), ...v.contacts.map((x) => x.name), ...c.research.solutions.map((x) => solutionName(x.solutionId))]
          .join(' ')
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => (a.nextTask ? +new Date(a.nextTask.due) : Infinity) - (b.nextTask ? +new Date(b.nextTask.due) : Infinity));
  }, [views, view, owner, industry, term, me]);

  const counts = useMemo(() => Object.fromEntries(VIEWS.map((v) => [v.value, views.filter((x) => v.test(x, me?.id)).length])), [views, me]);

  const kpi = {
    total: views.length,
    outreach: views.filter((v) => v.engagement !== 'not_contacted').length,
    due: counts.follow_ups,
    deals: state.opportunities.filter(isActive).length,
  };

  const companyCols: Column<CompanyView>[] = [
    {
      key: 'name',
      header: 'Company',
      sort: (v) => v.company.name,
      render: (v) => <NameCell name={v.company.name} sub={v.company.email || v.company.website} onCopy />,
    },
    { key: 'city', header: 'City', sort: (v) => v.company.city, render: (v) => <Stacked top={v.company.city || '—'} bottom={v.company.industry} /> },
    { key: 'revenue', header: 'Annual Revenue', sort: (v) => v.company.revenue ?? 0, hideBelow: 'xxl', render: (v) => inr(v.company.revenue) },
    {
      key: 'contacts',
      header: 'Contacts',
      sort: (v) => v.contacts.length,
      align: 'center',
      render: (v) => (
        <span title={`${v.verifiedContacts} verified`}>
          {v.contacts.length}
          {v.contacts.length > 0 && <span className={s.verified}> · {v.verifiedContacts}✓</span>}
        </span>
      ),
    },
    { key: 'research', header: 'Research Status', sort: (v) => v.researchPct, render: (v) => <ResearchBadge status={v.research} /> },
    { key: 'engagement', header: 'Engagement Status', sort: (v) => ['not_contacted', 'attempted', 'connected', 'interested'].indexOf(v.engagement), render: (v) => <EngagementBadge status={v.engagement} /> },
    {
      key: 'last',
      header: 'Last Activity',
      sort: (v) => (v.lastActivity ? +new Date(v.lastActivity.at) : 0),
      render: (v) =>
        v.lastActivity ? <Stacked top={activityLabel(v.lastActivity.type).split(' /')[0]} bottom={relDay(v.lastActivity.at)} /> : <span className={s.dim}>Company added</span>,
    },
    {
      key: 'next',
      header: 'Next Action/ Due Date',
      sort: (v) => (v.nextTask ? +new Date(v.nextTask.due) : Infinity),
      render: (v) =>
        v.nextTask ? (
          <Stacked
            top={<span className={s.nextTitle}>{v.nextTask.title}</span>}
            bottom={<span className={cx(isOverdue(v.nextTask) && s.overdue)}>{isOverdue(v.nextTask) ? `Overdue · ${fmtDate(v.nextTask.due)}` : relDay(v.nextTask.due)}</span>}
          />
        ) : (
          <span className={s.dim}>Not scheduled</span>
        ),
    },
    {
      key: 'opp',
      header: 'Opportunity',
      hideBelow: 'xxl',
      sort: (v) => v.pipelineValue,
      render: (v) => {
        const o = v.opportunities.find(isOpen) ?? v.opportunities[0];
        return o ? <Stacked top={`${solutionName(o.solutionId)}`} bottom={`${statusLabel(o)} · ${inrCompact(o.value)}`} /> : <span className={s.dim}>—</span>;
      },
    },
    { key: 'owner', header: 'Owner', hideBelow: 'xxl', sort: (v) => userName(v.company.ownerId), render: (v) => userName(v.company.ownerId) },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (v) => (
        <Menu
          items={[
            { label: 'Open workbench', icon: <Building2 />, onClick: () => nav(`/app/companies/${v.company.id}`) },
            { label: 'Add contact', icon: <UserPlus />, onClick: () => open({ kind: 'addContact', companyId: v.company.id }) },
            { label: 'Log activity', icon: <FileText />, onClick: () => open({ kind: 'logActivity', companyId: v.company.id }) },
            { label: 'Schedule follow-up', icon: <CalendarPlus />, onClick: () => open({ kind: 'addTask', companyId: v.company.id }) },
            { label: 'New opportunity', icon: <Handshake />, onClick: () => open({ kind: 'addOpportunity', companyId: v.company.id }) },
          ]}
        />
      ),
    },
  ];

  /* ── Contacts ─────────────────────────── */
  const contactRows = useMemo(() => {
    return state.contacts
      .filter((c) => {
        const comp = state.companies.find((x) => x.id === c.companyId);
        if (owner && comp?.ownerId !== owner) return false;
        if (industry && comp?.industry !== industry) return false;
        if (!term) return true;
        return [c.name, c.designation, c.department, c.email, c.phone, comp?.name].join(' ').toLowerCase().includes(term);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.contacts, state.companies, term, owner, industry]);

  const companyName = (id: string) => state.companies.find((c) => c.id === id)?.name ?? '—';

  const contactCols: Column<Contact>[] = [
    {
      key: 'name',
      header: 'Name',
      sort: (c) => c.name,
      render: (c) => <NameCell name={c.name} sub={c.email || 'No email'} onCopy={!!c.email} leading={<Avatar name={c.name} size={34} />} />,
    },
    {
      key: 'phone',
      header: 'Phone Number',
      render: (c) =>
        c.phone ? (
          <span className={s.phone}>
            {c.phone} <CopyButton value={c.phone} />
          </span>
        ) : (
          <span className={s.dim}>—</span>
        ),
    },
    { key: 'company', header: 'Company', sort: (c) => companyName(c.companyId), render: (c) => companyName(c.companyId) },
    { key: 'department', header: 'Department', sort: (c) => c.department, hideBelow: 'lg', render: (c) => c.department },
    { key: 'designation', header: 'Designation', sort: (c) => c.designation, render: (c) => c.designation || <span className={s.dim}>—</span> },
    {
      key: 'status',
      header: 'Status',
      render: (c) => {
        const missing = missingInfo(c);
        return (
          <span className={s.statusCell}>
            <ContactBadge status={contactStatus(c, state.activities)} />
            {!c.verified && missing.length > 0 && (
              <span className={s.flag} title={`Missing: ${missing.join(', ')}`}>
                !
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (c) => (
        <Menu
          items={[
            { label: 'View profile', icon: <Users />, onClick: () => nav(`/app/contacts/${c.id}`) },
            { label: 'Log activity', icon: <FileText />, onClick: () => open({ kind: 'logActivity', companyId: c.companyId, contactId: c.id }) },
            { label: 'Schedule follow-up', icon: <CalendarPlus />, onClick: () => open({ kind: 'addTask', companyId: c.companyId, contactId: c.id }) },
            { label: 'Open company', icon: <Building2 />, onClick: () => nav(`/app/companies/${c.companyId}`) },
          ]}
        />
      ),
    },
  ];

  /* ── Bulk actions ──────────────────────── */
  const assign = (uidTo: string) => {
    selected.forEach((id) => dispatch({ type: 'updateCompany', id, patch: { ownerId: uidTo } }));
    toast({ title: `${selected.size} companies assigned to ${userName(uidTo)}` });
    setSelected(new Set());
  };
  const researchTasks = () => {
    selected.forEach((id) =>
      dispatch({ type: 'addTask', task: { id: uid('t'), companyId: id, kind: 'research', title: 'Complete company research', due: fromToday(1, 10), done: false, ownerId: me?.id ?? 'u_me' } }),
    );
    toast({ title: `${selected.size} research tasks created`, description: 'They will appear on My Day tomorrow.' });
    setSelected(new Set());
  };
  const exportCompanies = () => {
    const rows = (selected.size ? filtered.filter((v) => selected.has(v.company.id)) : filtered).map((v) => [
      v.company.name,
      v.company.industry,
      v.company.city,
      v.company.revenue,
      v.contacts.length,
      v.research,
      v.engagement,
      v.lastActivity ? fmtDate(v.lastActivity.at) : '',
      v.nextTask?.title,
      v.nextTask ? fmtDate(v.nextTask.due) : '',
      userName(v.company.ownerId),
    ]);
    downloadCsv('companies.csv', [['Company', 'Industry', 'City', 'Revenue', 'Contacts', 'Research', 'Engagement', 'Last activity', 'Next action', 'Due', 'Owner'], ...rows]);
  };

  const ownerOpts = state.users.filter((u) => u.status !== 'suspended').map((u) => ({ value: u.id, label: u.name }));
  const industries = [...new Set(state.companies.map((c) => c.industry))].map((i) => ({ value: i, label: i }));

  return (
    <div className={s.page}>
      <PageHeader
        title="Companies"
        subtitle="Manage accounts, contacts and activities in one place"
        actions={
          <>
            {can('data.export') && (
              <Button variant="secondary" icon={<Download size={16} />} onClick={exportCompanies} className={s.hideSm}>
                Export
              </Button>
            )}
            {entity === 'contacts' ? (
              can('contacts.manage') && (
              <Button icon={<UserPlus size={16} />} onClick={() => open({ kind: 'addContact' })}>
                New Contact
              </Button>
              )
            ) : (
              can('companies.create') && (
              <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'addCompany' })}>
                New Company
              </Button>
              )
            )}
          </>
        }
      />

      <div className={s.kpis}>
        <Stat label="Companies" value={kpi.total} icon={<Building2 />} tone="neutral" onClick={() => setParam('view', '')} active={entity === 'companies' && view === 'all'} />
        <Stat label="In Outreach" value={kpi.outreach} icon={<Send />} tone="blue" onClick={() => setParam('view', 'interested')} />
        <Stat label="Follow-ups Due" value={kpi.due} icon={<AlarmClock />} tone="red" onClick={() => setParam('view', 'follow_ups')} active={view === 'follow_ups'} />
        <Stat label="Active Deals" value={kpi.deals} icon={<Handshake />} tone="green" onClick={() => setParam('view', 'opportunities')} active={view === 'opportunities'} />
      </div>

      <div className={s.panel}>
        <div className={s.toolbar}>
          <Segmented
            id="entity"
            value={entity}
            onChange={(v) => setParam('tab', v === 'companies' ? '' : v)}
            items={[
              { value: 'companies', label: 'Companies', count: views.length },
              { value: 'contacts', label: 'Contacts', count: state.contacts.length },
            ]}
          />
          <SearchInput value={q} onChange={setQ} placeholder={entity === 'companies' ? 'Search company, city, plant, contact, solution…' : 'Search name, email, company…'} className={s.search} />
          <div className={s.filters}>
            {isManager && <Select aria-label="Owner" placeholder="All owners" value={owner} onChange={(e) => setOwner(e.target.value)} options={ownerOpts} className={s.filterSelect} />}
            <Select aria-label="Industry" placeholder="All industries" value={industry} onChange={(e) => setIndustry(e.target.value)} options={industries} className={s.filterSelect} />
          </div>
        </div>

        {entity === 'companies' && (
          <div className={s.views} role="tablist" aria-label="Saved views">
            {VIEWS.map((v) => (
              <button
                key={v.value}
                role="tab"
                aria-selected={view === v.value}
                className={cx(s.chip, view === v.value && s.chipActive, v.value === 'attention' && s.chipAttention)}
                onClick={() => setParam('view', v.value === 'all' ? '' : v.value)}
              >
                {v.label}
                <span className={s.chipCount}>{counts[v.value]}</span>
              </button>
            ))}
          </div>
        )}

        <AnimatePresence>
          {view === 'attention' && entity === 'companies' && (
            <motion.div className={s.attentionNote} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              Work is stuck here. Each row shows why:{' '}
              {Object.values(ATTENTION)
                .slice(0, 3)
                .join(' · ')}
              …
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div className={s.bulk} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <span className={s.bulkCount}>{selected.size} selected</span>
            {can('companies.assign') && <Menu
              direction="down"
              align="left"
              items={ownerOpts.map((o) => ({ label: o.label, onClick: () => assign(o.value) }))}
              trigger={() => (
                <span className={s.bulkBtn}>
                  <UserCog size={16} /> Assign owner
                </span>
              )}
            />}
            <button className={s.bulkBtn} onClick={researchTasks}>
              <FileText size={16} /> Create research tasks
            </button>
            {can('data.export') && (
              <button className={s.bulkBtn} onClick={exportCompanies}>
                <Download size={16} /> Export
              </button>
            )}
            <button className={s.bulkClose} aria-label="Clear selection" onClick={() => setSelected(new Set())}>
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {entity === 'companies' ? (
        <DataTable
          rows={filtered}
          columns={companyCols}
          rowKey={(v) => v.company.id}
          onRowClick={(v) => nav(`/app/companies/${v.company.id}`)}
          selectable
          selected={selected}
          onSelect={setSelected}
          empty={
            <EmptyState
              title={q ? `No companies match “${q}”` : 'No companies in this view'}
              description="Try another filter or add a new company."
              action={
                <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'addCompany' })}>
                  New Company
                </Button>
              }
            />
          }
          mobileCard={(v) => (
            <div className={s.mCard}>
              <div className={s.mHead}>
                <Avatar name={v.company.name} size={38} square />
                <div className={s.mTitle}>
                  <p className="truncate">{v.company.name}</p>
                  <p className="caption truncate">
                    {v.company.city} · {v.company.industry}
                  </p>
                </div>
                <Menu
                  items={[
                    { label: 'Add contact', icon: <UserPlus />, onClick: () => open({ kind: 'addContact', companyId: v.company.id }) },
                    { label: 'Log activity', icon: <FileText />, onClick: () => open({ kind: 'logActivity', companyId: v.company.id }) },
                    { label: 'Schedule follow-up', icon: <CalendarPlus />, onClick: () => open({ kind: 'addTask', companyId: v.company.id }) },
                  ]}
                />
              </div>
              <div className={s.mBadges}>
                <ResearchBadge status={v.research} size="sm" />
                <EngagementBadge status={v.engagement} size="sm" />
                <Badge tone="neutral" size="sm" dot={false}>
                  {v.contacts.length} contacts
                </Badge>
              </div>
              <div className={s.mRow}>
                <span className="caption">Last</span>
                <span className="truncate">{v.lastActivity ? `${activityLabel(v.lastActivity.type).split(' /')[0]} · ${relDay(v.lastActivity.at)}` : 'Company added'}</span>
              </div>
              <div className={s.mRow}>
                <span className="caption">Next</span>
                <span className={cx('truncate', v.nextTask && isOverdue(v.nextTask) && s.overdue)}>
                  {v.nextTask ? `${v.nextTask.title} · ${isOverdue(v.nextTask) ? 'Overdue' : relDay(v.nextTask.due)}` : 'Not scheduled'}
                </span>
              </div>
              {view === 'attention' && v.attention[0] && <p className={s.mAttention}>{ATTENTION[v.attention[0]]}</p>}
            </div>
          )}
        />
      ) : (
        <DataTable
          rows={contactRows}
          columns={contactCols}
          rowKey={(c) => c.id}
          onRowClick={(c) => nav(`/app/contacts/${c.id}`)}
          empty={<EmptyState title="No contacts found" />}
          mobileCard={(c) => (
            <div className={s.mCard}>
              <div className={s.mHead}>
                <Avatar name={c.name} size={38} />
                <div className={s.mTitle}>
                  <p className="truncate">{c.name}</p>
                  <p className="caption truncate">
                    {c.designation || c.department} · {companyName(c.companyId)}
                  </p>
                </div>
                <ContactBadge status={contactStatus(c, state.activities)} size="sm" />
              </div>
              <div className={s.mRow}>
                <span className="caption">Phone</span>
                <span>{c.phone ?? '—'}</span>
              </div>
              <div className={s.mRow}>
                <span className="caption">Email</span>
                <span className="truncate">{c.email ?? '—'}</span>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
