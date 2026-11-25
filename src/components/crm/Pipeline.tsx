import { Fragment, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, PauseCircle, Trophy, X, XCircle } from 'lucide-react';
import { PIPELINE, REASONS, defaultState, movePatch, needsReason, rank, stageDef, statusLabel, statusTone } from '@/lib/pipeline';
import { cx, inr } from '@/lib/format';
import type { Opportunity, Stage, StageState } from '@/lib/types';
import { Badge, Button, Choices, Field, Input, Modal } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Pipeline.module.css';

/* ── Badge: "Proposal · Negotiation" ───────── */

export function OppStatusBadge({ o, size, stageOnly }: { o: Pick<Opportunity, 'stage' | 'state'>; size?: 'sm' | 'md'; stageOnly?: boolean }) {
  return (
    <Badge tone={statusTone(o)} size={size}>
      {stageOnly ? stageDef(o.stage).label : statusLabel(o)}
    </Badge>
  );
}

/* ── Picker: stage + state (+ reason) ─────── */

export interface StageValue {
  stage: Stage;
  state?: StageState;
  reason?: string;
}

export function StagePicker({ value, onChange, id, compact }: { value: StageValue; onChange: (v: StageValue) => void; id: string; compact?: boolean }) {
  const def = stageDef(value.stage);
  const askReason = needsReason(value.stage, value.state);
  const suggestions = REASONS[value.state === 'lost' ? 'lost' : value.stage] ?? [];
  return (
    <div className={s.picker}>
      <Choices
        name={`${id}-stage`}
        size="sm"
        value={value.stage}
        onChange={(st) => onChange({ stage: st, state: defaultState(st), reason: undefined })}
        options={PIPELINE.map((x) => ({ value: x.id, label: x.label }))}
      />
      <AnimatePresence initial={false} mode="popLayout">
        {def.states.length > 0 && (
          <motion.div key={def.id} className={s.states} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {!compact && <span className={s.statesLabel}>{def.label} state</span>}
            <div className={s.stateRow}>
              {def.states.map((st, i) => {
                const on = value.state === st.id;
                const done = def.id !== 'closed' && def.states.findIndex((x) => x.id === value.state) > i;
                return (
                  <Fragment key={st.id}>
                    {i > 0 && def.id !== 'closed' && <span className={cx(s.stateLine, (done || on) && s.stateLineOn)} />}
                    <button
                      type="button"
                      className={cx(s.state, on && s.stateOn, done && s.stateDone, st.id === 'won' && on && s.won, st.id === 'lost' && on && s.lost)}
                      onClick={() => onChange({ ...value, state: st.id, reason: needsReason(value.stage, st.id) ? value.reason : undefined })}
                      aria-pressed={on}
                    >
                      <span className={s.stateDot}>
                        {st.id === 'won' ? <Trophy size={11} /> : st.id === 'lost' ? <X size={11} /> : done || on ? <Check size={11} /> : i + 1}
                      </span>
                      {st.label}
                    </button>
                  </Fragment>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {askReason && (
          <motion.div className={s.reason} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <Field label={value.state === 'lost' ? 'Why was it lost?' : value.stage === 'on_hold' ? 'Why is it on hold?' : 'Why disqualify?'} required>
              {(fid) => <Input id={fid} placeholder="Pick a reason or type your own" value={value.reason ?? ''} onChange={(e) => onChange({ ...value, reason: e.target.value })} />}
            </Field>
            <div className={s.reasonChips}>
              {suggestions.map((r) => (
                <button key={r} type="button" className={cx(s.reasonChip, value.reason === r && s.reasonChipOn)} onClick={() => onChange({ ...value, reason: r })}>
                  {r}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Progress: New → Qualification → Proposal → Closed ── */

export function StageProgress({ o }: { o: Pick<Opportunity, 'stage' | 'state' | 'reason' | 'resumeTo'> }) {
  const flow = PIPELINE.filter((x) => x.kind === 'flow');
  const ref = o.stage === 'on_hold' && o.resumeTo ? o.resumeTo : o;
  const r = rank(ref);
  const exited = o.stage === 'disqualified' || o.stage === 'on_hold';
  return (
    <div className={s.progress}>
      <div className={cx(s.track, exited && s.trackMuted)}>
        {flow.map((st) => {
          const segs = st.states.length && st.id !== 'closed' ? st.states : [{ id: st.id === 'closed' ? 'won' : st.id }];
          return (
            <div key={st.id} className={s.seg} style={{ flex: Math.max(1, segs.length) }}>
              <div className={s.bars}>
                {segs.map((x) => {
                  const xr = rank({ stage: st.id, state: x.id as StageState });
                  const fill = st.id === 'closed' ? (o.stage === 'closed' ? (o.state === 'won' ? 'won' : 'lost') : '') : xr <= r && r >= 0 ? 'on' : '';
                  return <motion.span key={x.id} className={cx(s.bar, fill === 'on' && s.barOn, fill === 'won' && s.barWon, fill === 'lost' && s.barLost)} layout />;
                })}
              </div>
              <span className={cx(s.segLabel, ref.stage === st.id && s.segLabelOn)}>{st.label}</span>
            </div>
          );
        })}
      </div>
      {exited && (
        <p className={cx(s.exit, o.stage === 'on_hold' ? s.exitHold : s.exitDq)}>
          {o.stage === 'on_hold' ? <PauseCircle size={14} /> : <XCircle size={14} />}
          {stageDef(o.stage).label}
          {o.reason ? ` — ${o.reason}` : ''}
          {o.stage === 'on_hold' && o.resumeTo ? ` · resumes at ${statusLabel(o.resumeTo)}` : ''}
        </p>
      )}
      {o.stage === 'closed' && o.state === 'lost' && o.reason && (
        <p className={cx(s.exit, s.exitDq)}>
          <XCircle size={14} /> Lost — {o.reason}
        </p>
      )}
    </div>
  );
}

/* ── Move dialog (asks Won/Lost or a reason when needed) ── */

export function MoveStageModal() {
  const { modal, close, toast } = useUi();
  const { state, dispatch } = useCrm();
  const m = modal?.kind === 'moveStage' ? modal : null;
  const o = state.opportunities.find((x) => x.id === m?.oppId);
  const [v, setV] = useState<StageValue>({ stage: 'new' });

  useEffect(() => {
    if (m && o) {
      const target = m.stage ?? o.stage;
      setV({ stage: target, state: m.state ?? (target === o.stage ? o.state : defaultState(target)), reason: target === o.stage ? o.reason : undefined });
    }
  }, [m?.oppId, m?.stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const valid = !!o && (v.stage !== 'closed' || !!v.state) && (!needsReason(v.stage, v.state) || !!v.reason?.trim());
  const save = () => {
    if (!o || !valid) return;
    dispatch({ type: 'updateOpportunity', id: o.id, patch: movePatch(o, v.stage, v.state, v.reason?.trim()) });
    toast({
      title: v.state === 'won' ? '🎉 Deal won!' : `Moved to ${statusLabel(v)}`,
      description: v.state === 'won' ? `${o.title} · ${inr(o.value)}` : o.title,
    });
    close();
  };

  return (
    <Modal
      open={!!m && !!o}
      onClose={close}
      title="Update stage"
      subtitle={o ? `${o.title} — currently ${statusLabel(o)}` : undefined}
      footer={
        <>
          {o?.stage === 'on_hold' && o.resumeTo && (
            <Button variant="soft" onClick={() => setV({ stage: o.resumeTo!.stage, state: o.resumeTo!.state })} style={{ marginRight: 'auto' }}>
              Resume at {statusLabel(o.resumeTo)}
            </Button>
          )}
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!valid}>
            {v.state === 'won' ? 'Mark as won' : 'Save stage'}
          </Button>
        </>
      }
    >
      {o && <StagePicker id="move" value={v} onChange={setV} />}
      {v.stage === 'closed' && !v.state && <p className="caption" style={{ marginTop: 12 }}>Choose Won or Lost to close this deal.</p>}
    </Modal>
  );
}
