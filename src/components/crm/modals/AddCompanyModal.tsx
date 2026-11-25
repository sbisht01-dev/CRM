import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import { INDUSTRIES, SOLUTIONS } from '@/lib/constants';
import { cx, uid } from '@/lib/format';
import type { Company, Plant } from '@/lib/types';
import { Button, Field, FormGrid, FormSection, IconButton, Input, Modal, Select } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { Steps } from './Steps';
import s from './modals.module.css';

const blank = {
  name: '',
  industry: '',
  revenue: '',
  city: '',
  location: '',
  email: '',
  linkedin: '',
  website: '',
  mapUrl: '',
};

type Form = typeof blank;
const REQUIRED: (keyof Form)[] = ['name', 'industry', 'city', 'location', 'email', 'website'];

export function AddCompanyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, me, dispatch } = useCrm();
  const { toast } = useUi();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(blank);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [solutions, setSolutions] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const dupe = useMemo(() => {
    const q = f.name.trim().toLowerCase();
    if (q.length < 3) return undefined;
    return state.companies.find((c) => c.name.toLowerCase().includes(q));
  }, [f.name, state.companies]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof Form, string>> = {};
    for (const k of REQUIRED) if (!f[k].trim()) e[k] = 'Required';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    if (f.revenue && isNaN(Number(f.revenue.replace(/[₹,\s]/g, '')))) e.revenue = 'Numbers only';
    return e;
  }, [f]);

  const err = (k: keyof Form) => (touched ? errors[k] : undefined);

  const reset = () => {
    setStep(0);
    setF(blank);
    setPlants([]);
    setSolutions([]);
    setTouched(false);
  };
  const close = () => {
    onClose();
    setTimeout(reset, 300);
  };

  const save = (draft = false) => {
    if (!f.name.trim()) {
      setTouched(true);
      return;
    }
    const company: Company = {
      id: uid('c'),
      name: f.name.trim(),
      industry: f.industry || 'Other',
      city: f.city.trim(),
      location: f.location.trim(),
      email: f.email.trim(),
      website: f.website.trim(),
      linkedin: f.linkedin.trim() || undefined,
      mapUrl: f.mapUrl.trim() || undefined,
      revenue: f.revenue ? Number(f.revenue.replace(/[₹,\s]/g, '')) : undefined,
      ownerId: me?.id ?? 'u_me',
      plants: plants.filter((p) => p.name.trim()),
      research: {
        manufactures: '',
        processes: '',
        challenges: '',
        notes: '',
        links: [],
        solutions: solutions.map((id) => ({ solutionId: id, status: 'pending' as const })),
      },
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'addCompany', company });
    toast({
      title: `${company.name} added`,
      description: draft ? 'Saved with partial details — you can complete it anytime.' : 'Research is now queued on My Day.',
    });
    close();
    nav(`/app/companies/${company.id}`);
  };

  const next = () => {
    setTouched(true);
    if (Object.keys(errors).length) return;
    setStep(1);
  };

  const footer = (
    <div className={s.footer}>
      {step === 0 ? (
        <>
          <Button variant="ghost" onClick={() => save(true)} disabled={!f.name.trim()}>
            Save as draft
          </Button>
          <span className={s.footerSpacer} />
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={next} style={{ minWidth: 120 }}>
            Next
          </Button>
        </>
      ) : (
        <>
          <Button variant="ghost" onClick={() => setStep(0)}>
            Back
          </Button>
          <span className={s.footerSpacer} />
          <Button onClick={() => save()} style={{ minWidth: 140 }} icon={<Check size={16} />}>
            Create company
          </Button>
        </>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={close} title="Add new Company" subtitle="Fill all the details of the company to add" footer={footer}>
      <Steps steps={['Company details', 'Plants & solutions']} current={step} />
      <AnimatePresence mode="wait" initial={false}>
        {step === 0 ? (
          <motion.div key="s0" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
            <FormSection title="Details" subtitle="Basic business information.">
              <FormGrid>
                <Field label="Name" required error={err('name')}>
                  {(id) => <Input id={id} placeholder="e.g., Acme Corporation" value={f.name} onChange={set('name')} invalid={!!err('name')} />}
                </Field>
                <Field label="Industry" required error={err('industry')}>
                  {(id) => (
                    <Select
                      id={id}
                      placeholder="e.g., SaaS, Manufacturing"
                      value={f.industry}
                      onChange={set('industry')}
                      options={INDUSTRIES.map((i) => ({ value: i, label: i }))}
                      invalid={!!err('industry')}
                    />
                  )}
                </Field>
                {dupe && (
                  <div className={s.dupe} style={{ gridColumn: '1 / -1' }}>
                    Looks like <strong>{dupe.name}</strong> already exists.{' '}
                    <Link to={`/app/companies/${dupe.id}`} onClick={close}>
                      Open its profile
                    </Link>
                  </div>
                )}
                <Field label="Annual Revenue (Optional)" error={err('revenue')}>
                  {(id) => <Input id={id} inputMode="numeric" placeholder="e.g., ₹5,000,000" value={f.revenue} onChange={set('revenue')} invalid={!!err('revenue')} />}
                </Field>
                <Field label="City" required error={err('city')}>
                  {(id) => <Input id={id} placeholder="e.g., Indore" value={f.city} onChange={set('city')} invalid={!!err('city')} />}
                </Field>
                <Field label="Location" required error={err('location')}>
                  {(id) => <Input id={id} placeholder="e.g., S.no. 123 Market, Indore" value={f.location} onChange={set('location')} invalid={!!err('location')} />}
                </Field>
              </FormGrid>
            </FormSection>
            <FormSection title="Contact & Links" subtitle="Where can this company be found online?">
              <FormGrid>
                <Field label="Email" required error={err('email')}>
                  {(id) => <Input id={id} type="email" placeholder="e.g., contact@acmecorp.com" value={f.email} onChange={set('email')} invalid={!!err('email')} />}
                </Field>
                <Field label="LinkedIn">
                  {(id) => <Input id={id} placeholder="e.g., linkedin.com/company/acmecorp" value={f.linkedin} onChange={set('linkedin')} />}
                </Field>
                <Field label="Site" required error={err('website')}>
                  {(id) => <Input id={id} placeholder="e.g., www.acmecorp.com" value={f.website} onChange={set('website')} invalid={!!err('website')} />}
                </Field>
                <Field label="Google Map URL">
                  {(id) => <Input id={id} placeholder="Paste Google Maps link here..." value={f.mapUrl} onChange={set('mapUrl')} />}
                </Field>
              </FormGrid>
            </FormSection>
          </motion.div>
        ) : (
          <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.2 }}>
            <FormSection title="Plants / Units" subtitle="Add every plant you might sell into. You can add more later.">
              <AnimatePresence initial={false}>
                {plants.map((p, i) => (
                  <motion.div key={p.id} className={s.plantRow} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <Input
                      placeholder="Plant name"
                      aria-label="Plant name"
                      value={p.name}
                      onChange={(e) => setPlants(plants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                    />
                    <Input
                      placeholder="Location"
                      aria-label="Plant location"
                      value={p.location}
                      onChange={(e) => setPlants(plants.map((x, j) => (j === i ? { ...x, location: e.target.value } : x)))}
                    />
                    <IconButton label="Remove plant" onClick={() => setPlants(plants.filter((_, j) => j !== i))}>
                      <Trash2 size={16} />
                    </IconButton>
                  </motion.div>
                ))}
              </AnimatePresence>
              <Button variant="soft" size="sm" icon={<Plus size={16} />} onClick={() => setPlants([...plants, { id: uid('p'), name: '', location: f.city }])}>
                Add plant
              </Button>
            </FormSection>
            <FormSection title="Solutions to research" subtitle="Research status is tracked per solution, not for the whole company.">
              <div className={s.solutionGrid}>
                {SOLUTIONS.map((sol) => {
                  const on = solutions.includes(sol.id);
                  return (
                    <button
                      key={sol.id}
                      type="button"
                      aria-pressed={on}
                      className={cx(s.solution, on && s.solutionOn)}
                      onClick={() => setSolutions(on ? solutions.filter((x) => x !== sol.id) : [...solutions, sol.id])}
                    >
                      <span className={s.solutionName}>
                        {sol.name}
                        {on && <Check size={16} color="var(--brand-100)" />}
                      </span>
                      <span className={s.solutionBlurb}>{sol.blurb}</span>
                    </button>
                  );
                })}
              </div>
            </FormSection>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
