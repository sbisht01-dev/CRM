import { useEffect, useState } from 'react';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { fromToday, uid } from '@/lib/format';
import type { ActivityType, ID } from '@/lib/types';
import { Button, Choices, Field, FormGrid, Input, Modal, Select } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './modals.module.css';

const toLocal = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export function AddTaskModal({ open, onClose, companyId, contactId, due }: { open: boolean; onClose: () => void; companyId?: ID; contactId?: ID; due?: string }) {
  const { state, me, dispatch } = useCrm();
  const { toast } = useUi();
  const [cid, setCid] = useState('');
  const [pid, setPid] = useState('');
  const [kind, setKind] = useState<ActivityType>('call');
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState(toLocal(fromToday(0, 15)));
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCid(companyId ?? '');
    setPid(contactId ?? '');
    setKind('call');
    setTitle('');
    setWhen(toLocal(due ?? fromToday(0, 15)));
    setTouched(false);
  }, [open, companyId, contactId, due]);

  const contacts = state.contacts.filter((c) => c.companyId === cid);

  const save = () => {
    setTouched(true);
    if (!cid || !title.trim()) return;
    dispatch({
      type: 'addTask',
      task: { id: uid('t'), companyId: cid, contactId: pid || undefined, kind, title: title.trim(), due: new Date(when).toISOString(), done: false, ownerId: me?.id ?? 'u_me' },
    });
    toast({ title: 'Task scheduled', description: title.trim() });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Add task"
      subtitle="Plan a call, email, meeting or research block."
      footer={
        <div className={s.footer}>
          <span className={s.footerSpacer} />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Add task</Button>
        </div>
      }
    >
      <div className={s.group}>
        <span className={s.groupLabel}>Type</span>
        <Choices name="taskKind" size="sm" value={kind} onChange={setKind} options={ACTIVITY_TYPES.filter((a) => a.id !== 'note').map((a) => ({ value: a.id, label: a.label.split(' /')[0] }))} />
      </div>
      <div className={s.group}>
        <FormGrid>
          <Field label="What needs to be done?" required span={2} error={touched && !title.trim() ? 'Required' : undefined}>
            {(id) => <Input id={id} placeholder="e.g., Call EHS head about pilot" value={title} onChange={(e) => setTitle(e.target.value)} />}
          </Field>
          <Field label="Company" required span={2} error={touched && !cid ? 'Required' : undefined}>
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
          <Field label="Contact">
            {(id) => <Select id={id} placeholder="Company-level" value={pid} onChange={(e) => setPid(e.target.value)} options={contacts.map((c) => ({ value: c.id, label: c.name }))} disabled={!cid} />}
          </Field>
          <Field label="Due">
            {(id) => <Input id={id} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />}
          </Field>
        </FormGrid>
      </div>
    </Modal>
  );
}
