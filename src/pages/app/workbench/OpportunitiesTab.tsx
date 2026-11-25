import { ArrowRight, Handshake, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { solutionName } from '@/lib/constants';
import { isOpen, movePatch, needsReason, nextMove, statusLabel } from '@/lib/pipeline';
import type { CompanyView } from '@/lib/derive';
import { inr, relDay } from '@/lib/format';
import { Avatar, Button, Card, EmptyState } from '@/components/ui';
import { InlineEdit } from '@/components/crm/InlineEdit';
import { OppStatusBadge, StageProgress } from '@/components/crm/Pipeline';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

export function OpportunitiesTab({ view: v }: { view: CompanyView }) {
  const { state, can, dispatch } = useCrm();
  const ro = !can('opportunities.manage');
  const { open, toast } = useUi();

  if (!v.opportunities.length)
    return (
      <EmptyState
        title="No opportunities yet"
        description="They're created automatically when a contact shows interest — or add one now."
        action={
          <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'addOpportunity', companyId: v.company.id })}>
            New opportunity
          </Button>
        }
      />
    );

  return (
    <div className={s.stack}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => open({ kind: 'addOpportunity', companyId: v.company.id })}>
          New opportunity
        </Button>
      </div>
      {v.opportunities.map((o, i) => {
        const plant = v.company.plants.find((p) => p.id === o.plantId);
        const contacts = state.contacts.filter((c) => o.contactIds.includes(c.id));
        const patch = (p: Partial<typeof o>) => dispatch({ type: 'updateOpportunity', id: o.id, patch: p });
        return (
          <motion.div key={o.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}>
            <Card>
              <div className={s.oppHead}>
                <span className={s.oppIcon}>
                  <Handshake size={18} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 className={s.oppTitle}>{o.title}</h3>
                  <p className="caption">
                    {solutionName(o.solutionId)}
                    {plant ? ` · ${plant.name}` : ''} · updated {relDay(o.updatedAt).toLowerCase()}
                  </p>
                </div>
                <OppStatusBadge o={o} />
              </div>
              <div className={s.oppStages}>
                <StageProgress o={o} />
                {!ro && (
                  <div className={s.oppMove}>
                    {(() => {
                      const nx = nextMove(o);
                      if (!nx) return null;
                      const viaModal = nx.stage === 'closed' || needsReason(nx.stage, nx.state);
                      return (
                        <Button
                          size="sm"
                          iconRight={<ArrowRight size={14} />}
                          onClick={() => {
                            if (viaModal) return open({ kind: 'moveStage', oppId: o.id, stage: nx.stage, state: nx.state });
                            patch(movePatch(o, nx.stage, nx.state));
                            toast({ title: `Moved to ${statusLabel(nx)}`, description: o.title });
                          }}
                        >
                          {nx.state === 'won' ? 'Close deal' : `Advance to ${statusLabel(nx).split(' · ').pop()}`}
                        </Button>
                      );
                    })()}
                    <Button size="sm" variant="secondary" onClick={() => open({ kind: 'moveStage', oppId: o.id })}>
                      {o.stage === 'on_hold' ? 'Resume / update' : isOpen(o) ? 'Update stage' : 'Reopen'}
                    </Button>
                  </div>
                )}
              </div>
              <div className={s.fields}>
                <InlineEdit readOnly={ro}
                  label="Estimated value"
                  value={o.value ? String(o.value) : ''}
                  display={inr(o.value)}
                  onSave={(val) => patch({ value: Number(val.replace(/[₹,\s]/g, '')) || 0 })}
                />
                <InlineEdit readOnly={ro} label="Requirements" value={o.requirements} multiline onSave={(val) => patch({ requirements: val })} />
                <InlineEdit readOnly={ro} label="Next step" value={o.nextStep} onSave={(val) => patch({ nextStep: val })} />
              </div>
              {contacts.length > 0 && (
                <div className={s.oppContacts}>
                  {contacts.map((c) => (
                    <span key={c.id} className={s.oppContact}>
                      <Avatar name={c.name} size={22} /> {c.name}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
