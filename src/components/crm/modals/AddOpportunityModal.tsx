import { useEffect, useState } from 'react';
import { SOLUTIONS } from '@/lib/constants';
import { needsReason } from '@/lib/pipeline';
import { StagePicker, type StageValue } from '../Pipeline';
import { uid } from '@/lib/format';
import type { ID } from '@/lib/types';
import { Button, Field, FormGrid, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './modals.module.css';

export function AddOpportunityModal({ open, onClose, companyId }: { open: boolean; onClose: () => void; companyId?: ID }) {
  const { state, me, dispatch } = useCrm();
  const { toast } = useUi();
  const [cid, setCid] = useState('');
  const [plantId, setPlantId] = useState('');
  const [solutionId, setSolutionId] = useState<string>(SOLUTIONS[0].id);
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [stage, setStage] = useState<StageValue>({ stage: 'new' });
  const [requirements, setRequirements] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [contactIds, setContactIds] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCid(companyId ?? '');
    setPlantId('');
    setTitle('');
    setValue('');
    setStage({ stage: 'new' });
    setRequirements('');
    setNextStep('');
    setContactIds([]);
    setTouched(false);
  }, [open, companyId]);

  const company = state.companies.find((c) => c.id === cid);
  const contacts = state.contacts.filter((c) => c.companyId === cid);

  const save = () => {
    setTouched(true);
    if (!cid || !title.trim() || (stage.stage === 'closed' && !stage.state) || (needsReason(stage.stage, stage.state) && !stage.reason?.trim())) return;
    const now = new Date().toISOString();
    dispatch({
      type: 'addOpportunity',
      opp: {
        id: uid('o'),
        companyId: cid,
        plantId: plantId || undefined,
        contactIds,
        solutionId,
        title: title.trim(),
        requirements,
        value: Number(value.replace(/[₹,\s]/g, '')) || 0,
        stage: stage.stage,
        state: stage.state,
        reason: stage.reason?.trim() || undefined,
        nextStep,
        ownerId: me?.id ?? 'u_me',
        createdAt: now,
        updatedAt: now,
      },
    });
    toast({ title: 'Opportunity created', description: `${title.trim()} · ${company?.name}` });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New opportunity"
      subtitle="Track the solution, requirements, value and next step."
      footer={
        <div className={s.footer}>
          <span className={s.footerSpacer} />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Create opportunity</Button>
        </div>
      }
    >
      <FormGrid>
        <Field label="Title" required error={touched && !title.trim() ? 'Required' : undefined}>
          {(id) => <Input id={id} placeholder="e.g., Melt shop PPE compliance" value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label="Company" required error={touched && !cid ? 'Required' : undefined}>
          {(id) => (
            <Select
              id={id}
              placeholder="Select company"
              value={cid}
              disabled={!!companyId}
              onChange={(e) => {
                setCid(e.target.value);
                setContactIds([]);
                setPlantId('');
              }}
              options={state.companies.map((c) => ({ value: c.id, label: c.name }))}
            />
          )}
        </Field>
        <Field label="Solution">
          {(id) => <Select id={id} value={solutionId} onChange={(e) => setSolutionId(e.target.value)} options={SOLUTIONS.map((x) => ({ value: x.id, label: x.name }))} />}
        </Field>
        <Field label="Estimated value (₹)">
          {(id) => <Input id={id} inputMode="numeric" placeholder="e.g., 25,00,000" value={value} onChange={(e) => setValue(e.target.value)} />}
        </Field>
        {company && company.plants.length > 0 && (
          <Field label="Plant" span={2}>
            {(id) => <Select id={id} placeholder="All plants" value={plantId} onChange={(e) => setPlantId(e.target.value)} options={company.plants.map((p) => ({ value: p.id, label: p.name }))} />}
          </Field>
        )}
      </FormGrid>
      {contacts.length > 0 && (
        <div className={s.group} style={{ marginTop: 16 }}>
          <span className={s.groupLabel}>Contacts involved</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {contacts.map((c) => {
              const on = contactIds.includes(c.id);
              return (
                <Button key={c.id} size="sm" variant={on ? 'primary' : 'secondary'} onClick={() => setContactIds(on ? contactIds.filter((x) => x !== c.id) : [...contactIds, c.id])}>
                  {c.name}
                </Button>
              );
            })}
          </div>
        </div>
      )}
      <div className={s.group} style={{ marginTop: 16 }}>
        <span className={s.groupLabel}>Stage</span>
        <StagePicker id="new-opp" value={stage} onChange={setStage} />
        {touched && stage.stage === 'closed' && !stage.state && <p className="caption" style={{ color: 'var(--red-ds)', marginTop: 8 }}>Choose Won or Lost.</p>}
      </div>
      <div className={s.group}>
        <FormGrid>
          <Field label="Requirements" span={2}>
            {(id) => <Textarea id={id} rows={2} placeholder="Scope, quantities, integrations…" value={requirements} onChange={(e) => setRequirements(e.target.value)} />}
          </Field>
          <Field label="Next step" span={2}>
            {(id) => <Input id={id} placeholder="e.g., Run live demo" value={nextStep} onChange={(e) => setNextStep(e.target.value)} />}
          </Field>
        </FormGrid>
      </div>
    </Modal>
  );
}
