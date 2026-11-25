import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Link2, Plus, Trash2, X } from 'lucide-react';
import { SOLUTIONS, solutionName } from '@/lib/constants';
import { researchProgress, researchStatus } from '@/lib/derive';
import { uid } from '@/lib/format';
import type { Company, Research, SolutionStatus } from '@/lib/types';
import { Button, Card, CardHeader, Choices, Field, IconButton, Input, Progress, Textarea } from '@/components/ui';
import { ResearchBadge } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

/** Split view: research notes on the left, per-solution status on the right. */
export function ResearchTab({ company }: { company: Company }) {
  const { dispatch, logActivity, can } = useCrm();
  const ro = !can('companies.edit');
  const { toast } = useUi();
  const [r, setR] = useState<Research>(company.research);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [link, setLink] = useState({ label: '', url: '' });
  const timer = useRef<number>();
  const pending = useRef<Research | null>(null);

  useEffect(() => {
    setR(company.research);
  }, [company.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Flush any unsaved edits if the user switches tab mid-debounce
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (pending.current) dispatch({ type: 'updateCompany', id: company.id, patch: { research: pending.current } });
    },
    [company.id, dispatch],
  );

  // Debounced autosave — no Save button to forget
  const update = (patch: Partial<Research>) => {
    const next = { ...r, ...patch };
    setR(next);
    setSaved('saving');
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dispatch({ type: 'updateCompany', id: company.id, patch: { research: next } });
      pending.current = null;
      setSaved('saved');
    }, 500);
  };

  const preview = { ...company, research: r };
  const status = researchStatus(preview);
  const pct = researchProgress(preview);
  const unselected = SOLUTIONS.filter((x) => !r.solutions.some((y) => y.solutionId === x.id));

  const setSolStatus = (id: string, st: SolutionStatus) => update({ solutions: r.solutions.map((x) => (x.solutionId === id ? { ...x, status: st } : x)) });

  const completeAll = () => {
    const next = { ...r, solutions: r.solutions.map((x) => ({ ...x, status: 'completed' as const })) };
    window.clearTimeout(timer.current);
    pending.current = null;
    setR(next);
    dispatch({ type: 'updateCompany', id: company.id, patch: { research: next } });
    logActivity({ companyId: company.id, type: 'research', outcome: 'done', notes: `Research completed for ${next.solutions.map((x) => solutionName(x.solutionId)).join(', ')}.` });
    toast({ title: 'Research marked complete', description: 'Contact discovery is next on My Day.' });
  };

  return (
    <fieldset disabled={ro} className={s.stack} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      {ro && <p className="caption">Read-only — your role can’t edit research.</p>}
      <div className={s.researchBar}>
        <ResearchBadge status={status} />
        <div className={s.researchProgress}>
          <Progress value={pct} tone={pct === 100 ? 'green' : 'brand'} />
        </div>
        <span className="caption">{pct}%</span>
        <AnimatePresence mode="wait">
          <motion.span key={saved} className={s.saveState} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'All changes saved' : ''}
          </motion.span>
        </AnimatePresence>
        {r.solutions.length > 0 && status !== 'complete' && (
          <Button size="sm" variant="soft" icon={<CheckCircle2 size={14} />} onClick={completeAll}>
            Mark complete
          </Button>
        )}
      </div>

      <div className={s.split}>
        <Card className={s.splitLeft}>
          <CardHeader title="What the company does" subtitle="Capture what they make and where it hurts." />
          <div className={s.stackSm}>
            <Field label="Manufactures">{(id) => <Textarea id={id} rows={2} placeholder="Products and output…" value={r.manufactures} onChange={(e) => update({ manufactures: e.target.value })} />}</Field>
            <Field label="Major processes">{(id) => <Textarea id={id} rows={2} placeholder="e.g., DRI kilns, casting, rolling…" value={r.processes} onChange={(e) => update({ processes: e.target.value })} />}</Field>
            <Field label="Potential business challenges & opportunities">
              {(id) => <Textarea id={id} rows={3} placeholder="Safety incidents, energy cost, gate congestion…" value={r.challenges} onChange={(e) => update({ challenges: e.target.value })} />}
            </Field>
            <Field label="Research notes">{(id) => <Textarea id={id} rows={4} placeholder="Anything worth remembering…" value={r.notes} onChange={(e) => update({ notes: e.target.value })} />}</Field>

            <div>
              <p className="label" style={{ marginBottom: 8 }}>
                Links & documents
              </p>
              <ul className={s.links2}>
                {r.links.map((l) => (
                  <li key={l.id}>
                    <Link2 size={14} />
                    <a href={l.url} target="_blank" rel="noreferrer" className="truncate">
                      {l.label || l.url}
                    </a>
                    <IconButton size="sm" label="Remove link" onClick={() => update({ links: r.links.filter((x) => x.id !== l.id) })}>
                      <X size={14} />
                    </IconButton>
                  </li>
                ))}
              </ul>
              <div className={s.addPlant}>
                <Input placeholder="Label" aria-label="Link label" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} />
                <Input placeholder="https://…" aria-label="Link URL" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
                <Button
                  variant="soft"
                  icon={<Plus size={16} />}
                  disabled={!link.url.trim()}
                  onClick={() => {
                    update({ links: [...r.links, { id: uid('l'), label: link.label.trim(), url: link.url.trim() }] });
                    setLink({ label: '', url: '' });
                  }}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card className={s.splitRight}>
          <CardHeader title="TFrenzy solutions" subtitle="Status is tracked per solution." />
          <div className={s.stackSm}>
            <AnimatePresence initial={false}>
              {r.solutions.map((sol) => (
                <motion.div key={sol.solutionId} className={s.solutionCard} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}>
                  <div className={s.solutionHead}>
                    <span className="label">{solutionName(sol.solutionId)}</span>
                    <IconButton size="sm" label="Remove solution" onClick={() => update({ solutions: r.solutions.filter((x) => x.solutionId !== sol.solutionId) })}>
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                  <Choices
                    name={`sol-${sol.solutionId}`}
                    size="sm"
                    value={sol.status}
                    onChange={(st) => setSolStatus(sol.solutionId, st)}
                    options={[
                      { value: 'pending', label: 'Pending' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'completed', label: 'Completed' },
                    ]}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
            {unselected.length > 0 && (
              <div>
                <p className="caption" style={{ marginBottom: 8 }}>
                  Add a relevant solution
                </p>
                <div className={s.solutionChips}>
                  {unselected.map((x) => (
                    <button key={x.id} className={s.addChip} onClick={() => update({ solutions: [...r.solutions, { solutionId: x.id, status: 'pending' }] })}>
                      <Plus size={13} /> {x.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </fieldset>
  );
}
