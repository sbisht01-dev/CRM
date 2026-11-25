import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Handshake, IndianRupee, PauseCircle, Plus, Target, Trophy } from 'lucide-react';
import { solutionName } from '@/lib/constants';
import { PIPELINE, defaultState, isActive, isLost, isOpen, isWon, movePatch, needsReason, nextMove, probability, rank, stageDef, statusLabel } from '@/lib/pipeline';
import { cx, inr, inrCompact, relDay } from '@/lib/format';
import type { Opportunity, Stage } from '@/lib/types';
import { Avatar, Button, Menu, PageHeader, Segmented, Stat } from '@/components/ui';
import { DataTable } from '@/components/crm/DataTable';
import { Stacked } from '@/components/crm/CellParts';
import { OppStatusBadge } from '@/components/crm/Pipeline';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Opportunities.module.css';

export default function Opportunities() {
  const { state, me, can, userName, dispatch } = useCrm();
  const { open, toast } = useUi();
  const nav = useNavigate();
  const [mode, setMode] = useState<'board' | 'list'>('board');
  const [scope, setScope] = useState<'mine' | 'team'>(can('reports.team') ? 'team' : 'mine');
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);

  const opps = useMemo(() => state.opportunities.filter((o) => scope === 'team' || o.ownerId === me?.id), [state.opportunities, scope, me]);
  const company = (id: string) => state.companies.find((c) => c.id === id);
  const active = opps.filter(isActive);
  const pipeline = active.reduce((a, o) => a + o.value, 0);
  const weighted = active.reduce((a, o) => a + o.value * probability(o), 0);
  const won = opps.filter(isWon);
  const lost = opps.filter(isLost);
  const onHold = opps.filter((o) => o.stage === 'on_hold');

  /** Move to a stage; anything needing Won/Lost or a reason goes through the dialog. */
  const move = (o: Opportunity, stage: Stage, st = stage === o.stage ? o.state : defaultState(stage)) => {
    if (!can('opportunities.manage')) return toast({ title: 'You don’t have access to move deals', tone: 'error' });
    if (stage === o.stage && st === o.state) return;
    if ((stage === 'closed' && !st) || needsReason(stage, st)) return open({ kind: 'moveStage', oppId: o.id, stage, state: st });
    dispatch({ type: 'updateOpportunity', id: o.id, patch: movePatch(o, stage, st) });
    toast({ title: st === 'won' ? '🎉 Deal won!' : `Moved to ${statusLabel({ stage, state: st })}`, description: st === 'won' ? `${o.title} · ${inr(o.value)}` : o.title });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Opportunities"
        subtitle="New → Qualification → Proposal → Closed — updated automatically from recorded activity."
        actions={
          can('opportunities.manage') && (
            <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'addOpportunity' })}>
              New Opportunity
            </Button>
          )
        }
      />

      <div className={s.stats}>
        <Stat label="Open pipeline" value={inrCompact(pipeline)} icon={<IndianRupee />} tone="brand" />
        <Stat label="Weighted forecast" value={inrCompact(weighted)} icon={<Target />} tone="blue" />
        <Stat label="Active deals" value={active.length} icon={<Handshake />} tone="yellow" hint={onHold.length ? `${onHold.length} on hold` : undefined} />
        <Stat label="Win rate" value={won.length + lost.length ? `${Math.round((won.length / (won.length + lost.length)) * 100)}%` : '—'} icon={<Trophy />} tone="green" />
      </div>

      <div className={s.toolbar}>
        <Segmented id="opp-mode" value={mode} onChange={setMode} items={[{ value: 'board', label: 'Board' }, { value: 'list', label: 'List' }]} />
        {can('companies.view_all') && <Segmented id="opp-scope" value={scope} onChange={setScope} items={[{ value: 'mine', label: 'My deals' }, { value: 'team', label: 'Team' }]} />}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'board' ? (
          <motion.div key="board" className={s.board} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {PIPELINE.map((st) => {
              const items = opps.filter((o) => o.stage === st.id).sort((a, b) => rank(b) - rank(a) || b.value - a.value);
              const total = items.reduce((a, o) => a + o.value, 0);
              return (
                <section
                  key={st.id}
                  className={cx(s.col, st.kind === 'exit' && s.colExit, over === st.id && s.colOver)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(st.id);
                  }}
                  onDragLeave={() => setOver((x) => (x === st.id ? null : x))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const o = opps.find((x) => x.id === e.dataTransfer.getData('text/plain'));
                    if (o) move(o, st.id);
                    setOver(null);
                  }}
                >
                  <header className={s.colHead}>
                    <span className={cx(s.colDot, s[`tone_${st.tone}`])} />
                    <span className={s.colName}>{st.label}</span>
                    <span className={s.colCount}>{items.length}</span>
                    <span className={s.colTotal}>{inrCompact(total)}</span>
                  </header>
                  {st.states.length > 0 && (
                    <div className={s.colStates}>
                      {st.states.map((x) => {
                        const n = items.filter((o) => o.state === x.id).length;
                        return (
                          <span key={x.id} className={cx(s.colState, n > 0 && s.colStateOn, x.id === 'won' && n > 0 && s.colStateWon, x.id === 'lost' && n > 0 && s.colStateLost)}>
                            {x.label} <b>{n}</b>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div className={s.colBody}>
                    {items.map((o) => (
                      <DealCard
                        key={o.id}
                        o={o}
                        companyName={company(o.companyId)?.name}
                        ownerName={userName(o.ownerId)}
                        dragging={dragging === o.id}
                        onDrag={setDragging}
                        onEnd={() => (setDragging(null), setOver(null))}
                        onMove={(stage, st2) => move(o, stage, st2)}
                        onUpdate={() => open({ kind: 'moveStage', oppId: o.id })}
                        onOpen={() => nav(`/app/companies/${o.companyId}?tab=opportunities`)}
                      />
                    ))}
                    {!items.length && <p className={s.drop}>{st.kind === 'exit' ? st.description : 'Drop deals here'}</p>}
                  </div>
                </section>
              );
            })}
          </motion.div>
        ) : (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <DataTable
              rows={[...opps].sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || rank(b) - rank(a) || b.value - a.value)}
              rowKey={(o) => o.id}
              onRowClick={(o) => nav(`/app/companies/${o.companyId}?tab=opportunities`)}
              columns={[
                { key: 't', header: 'Opportunity', sort: (o) => o.title, render: (o) => <Stacked top={<strong style={{ fontWeight: 500 }}>{o.title}</strong>} bottom={company(o.companyId)?.name} /> },
                { key: 'sol', header: 'Solution', hideBelow: 'lg', render: (o) => solutionName(o.solutionId) },
                { key: 'stage', header: 'Stage · State', sort: (o) => PIPELINE.findIndex((x) => x.id === o.stage) * 10 + rank(o), render: (o) => <OppStatusBadge o={o} /> },
                { key: 'p', header: 'Probability', align: 'center', hideBelow: 'xl', sort: (o) => probability(o), render: (o) => `${Math.round(probability(o) * 100)}%` },
                { key: 'v', header: 'Value', sort: (o) => o.value, align: 'right', render: (o) => inr(o.value) },
                { key: 'n', header: 'Next step / reason', hideBelow: 'lg', render: (o) => (o.reason && !isActive(o) ? <span style={{ color: 'var(--neutral-ds)' }}>{o.reason}</span> : o.nextStep || '—') },
                { key: 'u', header: 'Updated', sort: (o) => +new Date(o.updatedAt), hideBelow: 'xl', render: (o) => relDay(o.updatedAt) },
                { key: 'o', header: 'Owner', hideBelow: 'xxl', render: (o) => userName(o.ownerId) },
              ]}
              mobileCard={(o) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontWeight: 600 }}>{o.title}</strong>
                    <span>{inrCompact(o.value)}</span>
                  </div>
                  <p className="caption">
                    {company(o.companyId)?.name} · {solutionName(o.solutionId)}
                  </p>
                  <OppStatusBadge o={o} size="sm" />
                </div>
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface DealCardProps {
  o: Opportunity;
  companyName?: string;
  ownerName: string;
  dragging: boolean;
  onDrag: (id: string) => void;
  onEnd: () => void;
  onMove: (s: Stage, st?: Opportunity['state']) => void;
  onUpdate: () => void;
  onOpen: () => void;
}

function DealCard({ o, companyName, ownerName, dragging, onDrag, onEnd, onMove, onUpdate, onOpen }: DealCardProps) {
  const def = stageDef(o.stage);
  const idx = def.states.findIndex((x) => x.id === o.state);
  const nx = nextMove(o);
  return (
    <motion.div layout layoutId={o.id} transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}>
      <article
        className={cx(s.card, dragging && s.dragging, o.state === 'won' && s.cardWon, o.state === 'lost' && s.cardLost)}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', o.id);
          e.dataTransfer.effectAllowed = 'move';
          onDrag(o.id);
        }}
        onDragEnd={onEnd}
        onClick={onOpen}
      >
        <div className={s.cardTop}>
          <p className={s.cardTitle}>{o.title}</p>
          <Menu
            items={[
              ...(nx ? [{ label: nx.state === 'won' ? 'Close deal…' : `Advance to ${statusLabel(nx).split(' · ').pop()}`, icon: <ArrowRight />, onClick: () => onMove(nx.stage, nx.state) }] : []),
              { label: 'Update stage…', icon: <Handshake />, onClick: onUpdate },
              ...(o.stage !== 'on_hold' && isOpen(o) ? [{ label: 'Put on hold…', icon: <PauseCircle />, onClick: () => onMove('on_hold') }] : []),
            ]}
          />
        </div>
        <p className="caption truncate">{companyName}</p>

        {def.states.length > 0 && o.stage !== 'closed' && (
          <div className={s.state}>
            <div className={s.stateBars}>
              {def.states.map((x, i) => (
                <span key={x.id} className={cx(s.stateBar, i <= idx && s.stateBarOn)} />
              ))}
            </div>
            <span className={s.stateName}>{def.states[idx]?.label}</span>
          </div>
        )}
        {o.stage === 'closed' && <OppStatusBadge o={o} size="sm" />}
        {o.reason && !isActive(o) && <p className={s.reason}>{o.reason}</p>}
        {o.stage === 'on_hold' && o.resumeTo && <p className="caption">Resumes at {statusLabel(o.resumeTo)}</p>}

        <div className={s.cardMeta}>
          <span className={s.value}>{o.value ? inrCompact(o.value) : '—'}</span>
          <span className={s.solution}>{solutionName(o.solutionId)}</span>
        </div>
        <div className={s.cardFoot}>
          <span className="caption truncate">{isActive(o) ? o.nextStep || 'No next step' : relDay(o.updatedAt)}</span>
          <Avatar name={ownerName} size={22} />
        </div>
      </article>
    </motion.div>
  );
}
