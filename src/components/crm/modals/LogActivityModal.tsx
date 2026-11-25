import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { ACTIVITY_TYPES, OUTCOMES, activityLabel } from '@/lib/constants';
import { fmtTime, fromToday } from '@/lib/format';
import type { ActivityType, ID, Outcome } from '@/lib/types';
import { Avatar, Button, Checkbox, Choices, Field, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { ActivityIcon, channelHref } from '../meta';
import s from './modals.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  companyId?: ID;
  contactId?: ID;
  type?: ActivityType;
  taskId?: ID;
}

const OUTREACH: ActivityType[] = ['call', 'email', 'linkedin', 'whatsapp', 'meeting'];

const SUGGEST: Partial<Record<Outcome, { kind: ActivityType; title: string; days: number }>> = {
  no_answer: { kind: 'call', title: 'Try calling again', days: 1 },
  connected: { kind: 'email', title: 'Send follow-up email with case study', days: 2 },
  interested: { kind: 'meeting', title: 'Schedule demo / site visit', days: 3 },
  meeting_scheduled: { kind: 'meeting', title: 'Demo / site visit', days: 3 },
  follow_up_requested: { kind: 'call', title: 'Call back as requested', days: 2 },
  proposal_sent: { kind: 'call', title: 'Follow up on proposal', days: 4 },
};

/** datetime-local value in local time */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export function LogActivityModal({ open, onClose, companyId, contactId, type, taskId }: Props) {
  const { state, me, logActivity } = useCrm();
  const { toast } = useUi();
  const task = state.tasks.find((t) => t.id === taskId);

  const [cid, setCid] = useState(companyId ?? '');
  const [pid, setPid] = useState(contactId ?? '');
  const [kind, setKind] = useState<ActivityType>(type ?? 'call');
  const [outcome, setOutcome] = useState<Outcome | undefined>();
  const [notes, setNotes] = useState('');
  const [hasNext, setHasNext] = useState(true);
  const [nextKind, setNextKind] = useState<ActivityType>('call');
  const [nextTitle, setNextTitle] = useState('');
  const [nextDue, setNextDue] = useState(toLocalInput(fromToday(1, 10)));
  const [titleEdited, setTitleEdited] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCid(companyId ?? task?.companyId ?? '');
    setPid(contactId ?? task?.contactId ?? '');
    setKind(type ?? task?.kind ?? 'call');
    setOutcome(undefined);
    setNotes('');
    setHasNext(true);
    setNextKind('call');
    setNextTitle('');
    setTitleEdited(false);
    setNextDue(toLocalInput(fromToday(1, 10)));
    setTouched(false);
  }, [open, companyId, contactId, type, task]);

  // Smart defaults for the next action, based on the outcome
  useEffect(() => {
    if (!outcome) return;
    if (outcome === 'not_interested' || outcome === 'done') {
      setHasNext(false);
      return;
    }
    setHasNext(true);
    const sug = SUGGEST[outcome];
    if (sug) {
      setNextKind(sug.kind);
      if (!titleEdited) setNextTitle(sug.title);
      setNextDue(toLocalInput(fromToday(sug.days, 10)));
    }
  }, [outcome, titleEdited]);

  const company = state.companies.find((c) => c.id === cid);
  const contacts = useMemo(() => state.contacts.filter((c) => c.companyId === cid), [state.contacts, cid]);
  const contact = contacts.find((c) => c.id === pid);
  const href = channelHref(kind, contact);
  const isOutreach = OUTREACH.includes(kind);
  const outcomes = isOutreach ? OUTCOMES.filter((o) => o.id !== 'done') : OUTCOMES.filter((o) => o.id === 'done');

  useEffect(() => {
    if (!isOutreach) setOutcome('done');
    else if (outcome === 'done') setOutcome(undefined);
  }, [isOutreach]); // eslint-disable-line react-hooks/exhaustive-deps

  const invalid = !cid || !outcome || (hasNext && !nextTitle.trim());

  const save = (andNext: boolean) => {
    setTouched(true);
    if (invalid) return;
    const res = logActivity({
      companyId: cid,
      contactId: pid || undefined,
      type: kind,
      outcome: outcome!,
      notes: notes.trim(),
      nextAction: hasNext ? { kind: nextKind, title: nextTitle.trim(), due: new Date(nextDue).toISOString() } : undefined,
      completesTaskId: taskId,
    });
    const extras = [
      res.followUp && `Follow-up set for ${new Date(res.followUp.due).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
      res.opportunity && 'Opportunity updated',
      res.pausedSequence && 'Outreach sequence paused',
    ].filter(Boolean);
    toast({ title: 'Activity saved', description: extras.join(' · ') || undefined });
    if (andNext) {
      setOutcome(undefined);
      setNotes('');
      setPid('');
      setTouched(false);
      setTitleEdited(false);
      setNextTitle('');
    } else onClose();
  };

  const footer = (
    <div className={s.footer}>
      <span className="caption" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {me && <Avatar name={me.name} size={20} />}
        {me?.name.split(' ')[0]} · Today, {fmtTime(new Date().toISOString())}
      </span>
      <span className={s.footerSpacer} />
      <Button variant="secondary" onClick={() => save(true)}>
        Save &amp; next activity
      </Button>
      <Button onClick={() => save(false)} style={{ minWidth: 130 }}>
        Save Activity
      </Button>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Complete task' : 'Log activity'}
      subtitle={task ? `How did "${task.title}" go? The outcome feeds your reports automatically.` : 'Record what happened and what comes next.'}
      footer={footer}
    >
      {!companyId && !task && (
        <div className={s.group}>
          <Field label="Company" required error={touched && !cid ? 'Pick a company' : undefined}>
            {(id) => (
              <Select
                id={id}
                placeholder="Select company"
                value={cid}
                onChange={(e) => {
                  setCid(e.target.value);
                  setPid('');
                }}
                options={state.companies.map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
          </Field>
        </div>
      )}

      {company && (
        <div className={s.group}>
          <span className={s.groupLabel}>
            Contact <small>{company.name}</small>
          </span>
          {contacts.length ? (
            <Choices
              name="contact"
              size="sm"
              value={pid}
              onChange={setPid}
              options={[{ value: '', label: 'Company-level' }, ...contacts.map((c) => ({ value: c.id, label: c.name }))]}
            />
          ) : (
            <p className="caption">No contacts yet — this will be logged against the company.</p>
          )}
        </div>
      )}

      <div className={s.group}>
        <span className={s.groupLabel}>Activity type</span>
        <Choices
          name="type"
          value={kind}
          onChange={setKind}
          options={ACTIVITY_TYPES.map((a) => ({ value: a.id, label: a.label.split(' /')[0], icon: <ActivityIcon type={a.id} size={14} /> }))}
        />
      </div>

      <AnimatePresence>
        {contact && isOutreach && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <div className={s.contextCard} style={{ marginTop: 16, marginBottom: 0 }}>
              <Avatar name={contact.name} size={36} />
              <div className={s.contextText}>
                <p>{contact.name}</p>
                <p>
                  {contact.designation || contact.department} · {contact.phone || contact.email || 'No contact details'}
                </p>
              </div>
              {href ? (
                <a className={s.channel} href={href} target="_blank" rel="noreferrer">
                  <ActivityIcon type={kind} size={14} /> Open {activityLabel(kind).split(' /')[0]}
                  <ExternalLink size={12} />
                </a>
              ) : (
                <span className="caption">Not available</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isOutreach && (
        <div className={s.group}>
          <span className={s.groupLabel}>
            Outcome {touched && !outcome && <small style={{ color: 'var(--red-ds)' }}>Select an outcome</small>}
          </span>
          <Choices name="outcome" size="sm" value={outcome} onChange={setOutcome} options={outcomes.map((o) => ({ value: o.id, label: o.label }))} />
        </div>
      )}

      <div className={s.group}>
        <Field label="Discussion notes">
          {(id) => <Textarea id={id} placeholder="Key points, objections, commitments…" value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
      </div>

      <div className={s.group}>
        <div className={s.nextBox}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: hasNext ? 14 : 0 }}>
            <Checkbox checked={hasNext} onChange={setHasNext} label="Schedule next action" />
            <span className="label">Schedule next action</span>
            <span className="caption">— a follow-up task is created automatically</span>
          </label>
          <AnimatePresence initial={false}>
            {hasNext && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
                <Choices
                  name="nextKind"
                  size="sm"
                  value={nextKind}
                  onChange={setNextKind}
                  options={ACTIVITY_TYPES.filter((a) => a.id !== 'note').map((a) => ({ value: a.id, label: a.label.split(' /')[0] }))}
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 12 }}>
                  <Field label="Next action" required error={touched && !nextTitle.trim() ? 'Describe the next action' : undefined}>
                    {(id) => (
                      <Input
                        id={id}
                        placeholder="e.g., Send pricing"
                        value={nextTitle}
                        onChange={(e) => {
                          setNextTitle(e.target.value);
                          setTitleEdited(true);
                        }}
                      />
                    )}
                  </Field>
                  <Field label="Due">
                    {(id) => <Input id={id} type="datetime-local" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />}
                  </Field>
                </div>
                <div className={s.quickDates}>
                  {[
                    ['Tomorrow', 1],
                    ['In 3 days', 3],
                    ['Next week', 7],
                    ['In 2 weeks', 14],
                  ].map(([l, d]) => (
                    <Button key={l} size="sm" variant="secondary" onClick={() => setNextDue(toLocalInput(fromToday(d as number, 10)))}>
                      {l}
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Modal>
  );
}
