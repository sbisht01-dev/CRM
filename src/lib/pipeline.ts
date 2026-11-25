/**
 * Opportunity pipeline — Stage → State, as defined by the sales team:
 *
 *   New
 *   Qualification  → Requirement Discovery · Solution Discussion · Technical Evaluation
 *   Proposal       → Submitted · Negotiation · Approval
 *   Closed         → Won · Lost
 *   Disqualified
 *   On Hold
 *
 * Every screen reads stages through this module, so changing the pipeline
 * here changes it everywhere.
 */
import type { Tone } from './constants';
import type { Opportunity, Stage, StageState } from './types';

export interface StateDef {
  id: StageState;
  label: string;
  probability: number;
  tone?: Tone;
}

export interface StageDef {
  id: Stage;
  label: string;
  tone: Tone;
  description: string;
  probability: number;
  states: StateDef[];
  /** Main flow vs. side exits (Disqualified, On Hold). */
  kind: 'flow' | 'exit';
  /** Ask the user for a reason when entering this stage. */
  needsReason?: boolean;
}

export const PIPELINE: StageDef[] = [
  { id: 'new', label: 'New', tone: 'neutral', kind: 'flow', probability: 0.05, description: 'Interest captured, not yet qualified.', states: [] },
  {
    id: 'qualification',
    label: 'Qualification',
    tone: 'blue',
    kind: 'flow',
    probability: 0.2,
    description: 'Understanding the need and fit.',
    states: [
      { id: 'requirement_discovery', label: 'Requirement Discovery', probability: 0.15 },
      { id: 'solution_discussion', label: 'Solution Discussion', probability: 0.25 },
      { id: 'technical_evaluation', label: 'Technical Evaluation', probability: 0.35 },
    ],
  },
  {
    id: 'proposal',
    label: 'Proposal',
    tone: 'brand',
    kind: 'flow',
    probability: 0.5,
    description: 'Commercials on the table.',
    states: [
      { id: 'submitted', label: 'Submitted', probability: 0.5 },
      { id: 'negotiation', label: 'Negotiation', probability: 0.65 },
      { id: 'approval', label: 'Approval', probability: 0.8 },
    ],
  },
  {
    id: 'closed',
    label: 'Closed',
    tone: 'green',
    kind: 'flow',
    probability: 1,
    description: 'Decision made.',
    states: [
      { id: 'won', label: 'Won', probability: 1, tone: 'green' },
      { id: 'lost', label: 'Lost', probability: 0, tone: 'red' },
    ],
  },
  { id: 'disqualified', label: 'Disqualified', tone: 'red', kind: 'exit', needsReason: true, probability: 0, description: 'Not a fit — no budget, need or authority.', states: [] },
  { id: 'on_hold', label: 'On Hold', tone: 'yellow', kind: 'exit', needsReason: true, probability: 0, description: 'Paused by the customer; resume later.', states: [] },
];

export const stageDef = (s: Stage) => PIPELINE.find((x) => x.id === s) ?? PIPELINE[0];
export const stateDef = (st?: StageState) => PIPELINE.flatMap((s) => s.states).find((x) => x.id === st);

/** Default state when entering a stage (Closed has no default — the user must pick Won or Lost). */
export const defaultState = (s: Stage): StageState | undefined => (s === 'closed' ? undefined : stageDef(s).states[0]?.id);

/** True while a deal is being worked (New, Qualification, Proposal). */
export const isActive = (o: Pick<Opportunity, 'stage'>) => o.stage === 'new' || o.stage === 'qualification' || o.stage === 'proposal';
/** True until a deal is closed or disqualified (includes On Hold). */
export const isOpen = (o: Pick<Opportunity, 'stage'>) => o.stage !== 'closed' && o.stage !== 'disqualified';
export const isWon = (o: Pick<Opportunity, 'stage' | 'state'>) => o.stage === 'closed' && o.state === 'won';
export const isLost = (o: Pick<Opportunity, 'stage' | 'state'>) => o.stage === 'closed' && o.state === 'lost';

export const probability = (o: Pick<Opportunity, 'stage' | 'state'>) => stateDef(o.state)?.probability ?? stageDef(o.stage).probability;

/** "Proposal · Negotiation", "Closed · Won", "On Hold" */
export const statusLabel = (o: Pick<Opportunity, 'stage' | 'state'>) => {
  const st = stateDef(o.state);
  return st ? `${stageDef(o.stage).label} · ${st.label}` : stageDef(o.stage).label;
};

export const statusTone = (o: Pick<Opportunity, 'stage' | 'state'>): Tone => stateDef(o.state)?.tone ?? stageDef(o.stage).tone;

/** Linear position along the main flow — used to only ever move deals forward automatically. */
const ORDER: (Stage | StageState)[] = ['new', 'requirement_discovery', 'solution_discussion', 'technical_evaluation', 'submitted', 'negotiation', 'approval', 'won'];
export const rank = (o: Pick<Opportunity, 'stage' | 'state'>) => ORDER.indexOf(o.state ?? o.stage);

/** Does this move need a reason (Lost, Disqualified, On Hold)? */
export const needsReason = (stage: Stage, state?: StageState) => !!stageDef(stage).needsReason || state === 'lost';

export const REASONS: Partial<Record<Stage | StageState, string[]>> = {
  lost: ['Lost to competitor', 'Price too high', 'No budget this year', 'Went with in-house solution', 'No decision'],
  disqualified: ['No budget', 'No real need', 'Not the decision-maker', 'Too small / out of scope', 'Duplicate'],
  on_hold: ['Budget freeze', 'Plant shutdown / capex pause', 'Waiting on customer approval', 'Customer reorganising', 'Timing — revisit next quarter'],
};

/** Build the patch for moving a deal; remembers where On Hold deals should resume. */
export function movePatch(o: Pick<Opportunity, 'stage' | 'state'>, stage: Stage, state?: StageState, reason?: string): Partial<Opportunity> {
  const patch: Partial<Opportunity> = { stage, state: state ?? defaultState(stage), reason: needsReason(stage, state) ? reason : undefined };
  if (stage === 'on_hold') patch.resumeTo = o.stage === 'on_hold' ? undefined : { stage: o.stage, state: o.state };
  else patch.resumeTo = undefined;
  if (!stageDef(stage).states.length) patch.state = undefined;
  return patch;
}

/** The natural next step along the main flow (null when closed/exited). */
export function nextMove(o: Pick<Opportunity, 'stage' | 'state'>): { stage: Stage; state?: StageState } | null {
  if (!isActive(o)) return null;
  const def = stageDef(o.stage);
  const i = def.states.findIndex((x) => x.id === o.state);
  if (i >= 0 && i < def.states.length - 1) return { stage: o.stage, state: def.states[i + 1].id };
  if (o.stage === 'new') return { stage: 'qualification', state: 'requirement_discovery' };
  if (o.stage === 'qualification') return { stage: 'proposal', state: 'submitted' };
  return { stage: 'closed', state: 'won' };
}
