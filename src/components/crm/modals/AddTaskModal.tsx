import { useEffect, useState } from 'react';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { fromToday, toWebUrl, uid } from '@/lib/format';
import type { ActivityType, ID } from '@/lib/types';
import { Button, Choices, Field, FormGrid, Input, Modal, Select } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { ActivityIcon } from '../meta';
import s from './modals.module.css';

const toLocal = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

interface Props {
  open: boolean;
  onClose: () => void;
  companyId?: ID;
  contactId?: ID;
  due?: string;
  /** Calendar mode: only calls and meetings, with an optional link for meetings. */
  schedule?: boolean;
}

const SCHEDULE_KINDS: ActivityType[] = ['call', 'meeting'];

export function AddTaskModal({ open, onClose, companyId, contactId, due, schedule }: Props) {
  const { state, me, dispatch } = useCrm();
  const { toast } = useUi();
  const [cid, setCid] = useState('');
  const [pid, setPid] = useState('');
  const [kind, setKind] = useState<ActivityType>('call');
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState(toLocal(fromToday(0, 15)));
  const [link, setLink] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCid(companyId ?? '');
    setPid(contactId ?? '');
    setKind('call');
    setTitle('');
    setWhen(toLocal(due ?? fromToday(0, 15)));
    setLink('');
    setTouched(false);
  }, [open, companyId, contactId, due]);

  const contacts = state.contacts.filter((c) => c.companyId === cid);

  const kinds = ACTIVITY_TYPES.filter((a) => (schedule ? SCHEDULE_KINDS.includes(a.id) : a.id !== 'note'));
  const hasLink = !!schedule && kind === 'meeting' && !!link.trim();
  const url = hasLink ? toWebUrl(link) : undefined;
  const badLink = hasLink && !url;

  const save = () => {
    setTouched(true);
    if (!cid || !title.trim() || !when || badLink) return;
    dispatch({
      type: 'addTask',
      task: { id: uid('t'), companyId: cid, contactId: pid || undefined, kind, title: title.trim(), due: new Date(when).toISOString(), done: false, ownerId: me?.id ?? 'u_me', link: url },
    });
    toast({ title: schedule ? `${kind === 'meeting' ? 'Meeting' : 'Call'} scheduled` : 'Task scheduled', description: title.trim() });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={schedule ? 'Add call or meeting' : 'Add task'}
      subtitle={schedule ? 'Put a call or meeting on your calendar.' : 'Plan a call, email, meeting or research block.'}
      footer={
        <div className={s.footer}>
          <span className={s.footerSpacer} />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{schedule ? `Add ${kind}` : 'Add task'}</Button>
        </div>
      }
    >
      <div className={s.group}>
        <span className={s.groupLabel}>Type</span>
        <Choices
          name="taskKind"
          size="sm"
          value={kind}
          onChange={setKind}
          options={kinds.map((a) => ({ value: a.id, label: a.label.split(' /')[0], icon: schedule ? <ActivityIcon type={a.id} size={14} /> : undefined }))}
        />
      </div>
      <div className={s.group}>
        <FormGrid>
          <Field label={schedule ? 'Title' : 'What needs to be done?'} required span={2} error={touched && !title.trim() ? 'Required' : undefined}>
            {(id) => <Input id={id} placeholder={kind === 'meeting' ? 'e.g., Demo with plant head' : 'e.g., Call EHS head about pilot'} value={title} onChange={(e) => setTitle(e.target.value)} />}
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
          <Field label={schedule ? 'Date & time' : 'Due'} error={touched && !when ? 'Required' : undefined}>
            {(id) => <Input id={id} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />}
          </Field>
          {schedule && kind === 'meeting' && (
            <Field label="Meeting link" span={2} hint="Optional — Google Meet, Zoom, Teams…" error={touched && badLink ? 'Enter a valid link' : undefined}>
              {(id) => <Input id={id} type="url" inputMode="url" placeholder="https://…" value={link} invalid={touched && badLink} onChange={(e) => setLink(e.target.value)} />}
            </Field>
          )}
        </FormGrid>
      </div>
    </Modal>
  );
}
