import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DEPARTMENTS, SOURCES } from '@/lib/constants';
import { uid } from '@/lib/format';
import type { Contact, ID } from '@/lib/types';
import { Button, Checkbox, Choices, Field, FormGrid, FormSection, Input, Modal, Select } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { Steps } from './Steps';
import s from './modals.module.css';

const blank = { name: '', companyId: '', designation: '', department: '', source: '', email: '', phone: '', linkedin: '', plantId: '', verified: false };
type Form = typeof blank;

export function AddContactModal({ open, onClose, companyId }: { open: boolean; onClose: () => void; companyId?: ID }) {
  const { state, dispatch } = useCrm();
  const { toast, open: openModal } = useUi();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>({ ...blank, companyId: companyId ?? '' });
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) setF((x) => ({ ...x, companyId: companyId ?? x.companyId }));
  }, [open, companyId]);

  const company = state.companies.find((c) => c.id === f.companyId);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const errors = useMemo(() => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (!f.name.trim()) e.name = 'Required';
    if (!f.companyId) e.companyId = 'Required';
    if (!f.department.trim()) e.department = 'Required';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    if (f.phone && f.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a valid phone number';
    return e;
  }, [f]);
  const err = (k: keyof Form) => (touched ? errors[k] : undefined);

  const reset = (keepCompany = false) => {
    setStep(0);
    setTouched(false);
    setF({ ...blank, companyId: keepCompany ? f.companyId : companyId ?? '' });
  };
  const close = () => {
    onClose();
    setTimeout(() => reset(), 300);
  };

  const save = (mode: 'close' | 'another' | 'activity') => {
    setTouched(true);
    if (Object.keys(errors).length) {
      setStep(0);
      return;
    }
    const contact: Contact = {
      id: uid('ct'),
      companyId: f.companyId,
      plantId: f.plantId || undefined,
      name: f.name.trim(),
      designation: f.designation.trim(),
      department: f.department.trim(),
      email: f.email.trim() || undefined,
      phone: f.phone.trim() || undefined,
      linkedin: f.linkedin.trim() || undefined,
      source: f.source || undefined,
      verified: f.verified,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'addContact', contact });
    const pending = !contact.email && !contact.phone;
    toast({
      title: `${contact.name} added to ${company?.name ?? 'company'}`,
      description: pending ? 'Marked as Details Pending — add an email or phone when you find it.' : 'Ready for outreach.',
      tone: pending ? 'info' : 'success',
    });
    if (mode === 'another') reset(true);
    else if (mode === 'activity') {
      reset();
      openModal({ kind: 'logActivity', companyId: contact.companyId, contactId: contact.id });
    } else close();
  };

  const footer = (
    <div className={s.footer}>
      {step === 0 ? (
        <>
          <Button variant="ghost" onClick={() => save('another')}>
            Save &amp; add another
          </Button>
          <span className={s.footerSpacer} />
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            style={{ minWidth: 120 }}
            onClick={() => {
              setTouched(true);
              if (!Object.keys(errors).length) setStep(1);
            }}
          >
            Next
          </Button>
        </>
      ) : (
        <>
          <Button variant="ghost" onClick={() => setStep(0)}>
            Back
          </Button>
          <span className={s.footerSpacer} />
          <Button variant="secondary" onClick={() => save('another')}>
            Save &amp; add another
          </Button>
          <Button onClick={() => save('activity')}>Save &amp; log activity</Button>
        </>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={close} title="Add new Contact" subtitle="Enter the contact's professional information." footer={footer}>
      <Steps steps={['Details', 'Profile & plant']} current={step} />
      <AnimatePresence mode="wait" initial={false}>
        {step === 0 ? (
          <motion.div key="0" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
            <FormSection title="Details" subtitle="Basic professional profile.">
              <FormGrid>
                <Field label="Name" required error={err('name')}>
                  {(id) => <Input id={id} placeholder="e.g., Jane Doe" value={f.name} onChange={set('name')} invalid={!!err('name')} />}
                </Field>
                <Field label="Company" required error={err('companyId')}>
                  {(id) => (
                    <Select
                      id={id}
                      placeholder="Company"
                      value={f.companyId}
                      onChange={set('companyId')}
                      disabled={!!companyId}
                      invalid={!!err('companyId')}
                      options={state.companies.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  )}
                </Field>
                <Field label="Designation">
                  {(id) => <Input id={id} placeholder="e.g., Regional Sales Director" value={f.designation} onChange={set('designation')} />}
                </Field>
                <Field label="Department" required error={err('department')}>
                  {(id) => (
                    <>
                      <Input id={id} list="departments" placeholder="e.g., Enterprise Sales" value={f.department} onChange={set('department')} invalid={!!err('department')} />
                      <datalist id="departments">
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d} />
                        ))}
                      </datalist>
                    </>
                  )}
                </Field>
                <Field label="Source">
                  {(id) => <Select id={id} placeholder="e.g., Cold Outbound" value={f.source} onChange={set('source')} options={SOURCES.map((x) => ({ value: x, label: x }))} />}
                </Field>
              </FormGrid>
            </FormSection>
            <FormSection title="Communication" subtitle="How can your team reach them? Missing details are fine — we'll flag the contact.">
              <FormGrid>
                <Field label="Email" error={err('email')}>
                  {(id) => <Input id={id} type="email" placeholder="e.g., jane.doe@company.com" value={f.email} onChange={set('email')} invalid={!!err('email')} />}
                </Field>
                <Field label="Phone" error={err('phone')}>
                  {(id) => <Input id={id} type="tel" placeholder="e.g., +91 98765 43210" value={f.phone} onChange={set('phone')} invalid={!!err('phone')} />}
                </Field>
              </FormGrid>
            </FormSection>
          </motion.div>
        ) : (
          <motion.div key="1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.2 }}>
            <FormSection title="Profile" subtitle="Optional but useful for outreach.">
              <FormGrid>
                <Field label="LinkedIn" span={2}>
                  {(id) => <Input id={id} placeholder="e.g., linkedin.com/in/janedoe" value={f.linkedin} onChange={set('linkedin')} />}
                </Field>
              </FormGrid>
            </FormSection>
            {company && company.plants.length > 0 && (
              <FormSection title="Plant" subtitle="Which unit does this person work at?">
                <Choices
                  name="plant"
                  value={f.plantId}
                  onChange={(v) => setF({ ...f, plantId: v })}
                  options={[{ value: '', label: 'Corporate / HQ' }, ...company.plants.map((p) => ({ value: p.id, label: p.name }))]}
                />
              </FormSection>
            )}
            <FormSection title="Verification">
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <Checkbox checked={f.verified} onChange={(v) => setF({ ...f, verified: v })} label="Verified" />
                <span>I've verified these contact details</span>
              </label>
            </FormSection>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
