import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import type { ID } from '@/lib/types';
import { isOpen } from '@/lib/pipeline';
import { Button, EmptyState, Segmented } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { WorkbenchHeader } from './WorkbenchHeader';
import { OverviewTab } from './OverviewTab';
import { ResearchTab } from './ResearchTab';
import { OpportunitiesTab } from './OpportunitiesTab';
import { ContactsPanel } from './ContactsPanel';
import { ActivityPanel } from './ActivityPanel';
import s from './Workbench.module.css';

type Tab = 'overview' | 'research' | 'opportunities';

/**
 * One primary working screen: header, company information,
 * contacts, and activities & follow-ups — no page hopping.
 */
export default function CompanyWorkbench() {
  const { id } = useParams();
  const { viewOf, dispatch, can, me } = useCrm();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'overview';
  const [contactId, setContactId] = useState<ID | null>(null);
  const v = viewOf(id ?? '');

  useEffect(() => {
    if (v) dispatch({ type: 'touch', companyId: v.company.id });
    setContactId(null);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v || (!can('companies.view_all') && v.company.ownerId !== me?.id))
    return (
      <EmptyState
        title={v ? 'You don’t have access to this company' : 'Company not found'}
        description="It may have been removed or you don't have access."
        action={
          <Link to="/app/companies">
            <Button variant="secondary">Back to companies</Button>
          </Link>
        }
      />
    );

  const setTab = (t: Tab) => {
    const p = new URLSearchParams(params);
    t === 'overview' ? p.delete('tab') : p.set('tab', t);
    setParams(p, { replace: true });
  };

  const openOpps = v.opportunities.filter(isOpen).length;

  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <Link to="/app/companies">Companies</Link>
        <ChevronRight size={14} />
        <span className="truncate">{v.company.name}</span>
      </nav>

      <WorkbenchHeader view={v} />

      <div className={s.grid}>
        <section className={s.main}>
          <Segmented
            id="wb-tabs"
            variant="underline"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: 'Overview' },
              { value: 'research', label: 'Research', count: v.company.research.solutions.length || undefined },
              { value: 'opportunities', label: 'Opportunities', count: openOpps || undefined },
            ]}
          />
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={s.tabBody}>
              {tab === 'overview' && <OverviewTab view={v} onOpenResearch={() => setTab('research')} />}
              {tab === 'research' && <ResearchTab company={v.company} />}
              {tab === 'opportunities' && <OpportunitiesTab view={v} />}
            </motion.div>
          </AnimatePresence>
        </section>

        <aside className={s.side}>
          <ContactsPanel view={v} selected={contactId} onSelect={setContactId} />
          <ActivityPanel view={v} contactId={contactId} onClearContact={() => setContactId(null)} />
        </aside>
      </div>
    </div>
  );
}
