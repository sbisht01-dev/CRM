import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Lock, Mail, Plus, Trash2 } from 'lucide-react';
import { INDUSTRIES } from '@/lib/constants';
import { uid } from '@/lib/format';
import type { PlanId, Role, User } from '@/lib/types';
import { Button, Choices, Field, FormGrid, IconButton, Input, Select } from '@/components/ui';
import { PricingCards } from '@/components/marketing/PricingCards';
import { Steps } from '@/components/crm/modals/Steps';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { AuthLayout } from './AuthLayout';
import s from './Auth.module.css';

const STEPS = ['Your account', 'Company', 'Team', 'Plan'];
const SIZES = ['1–5', '6–20', '21–50', '51–200', '200+'];

/** Company onboarding: enroll → company details → salespeople & roles → subscription. */
export default function Signup() {
  const { dispatch } = useCrm();
  const { toast } = useUi();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [touched, setTouched] = useState(false);
  const [acc, setAcc] = useState({ name: '', email: '', password: '', title: '' });
  const [org, setOrg] = useState({ name: '', industry: '', size: '6–20' });
  const [team, setTeam] = useState<{ id: string; name: string; email: string; role: Role }[]>([{ id: uid('i'), name: '', email: '', role: 'sales' }]);
  const [plan, setPlan] = useState<PlanId>((params.get('plan') as PlanId) || 'growth');

  const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e);
  const errors: Record<number, Record<string, string>> = {
    0: {
      ...(!acc.name.trim() && { name: 'Required' }),
      ...(!emailOk(acc.email) && { email: 'Enter a valid work email' }),
      ...(acc.password.length < 8 && { password: 'At least 8 characters' }),
    },
    1: {
      ...(!org.name.trim() && { name: 'Required' }),
      ...(!org.industry && { industry: 'Required' }),
    },
    2: Object.fromEntries(team.filter((t) => (t.name || t.email) && !emailOk(t.email)).map((t) => [t.id, 'Enter a valid email'])),
    3: {},
  };
  const err = (k: string) => (touched ? errors[step][k] : undefined);

  const go = (n: number) => {
    if (n > step) {
      setTouched(true);
      if (Object.keys(errors[step]).length) return;
    }
    setDir(n > step ? 1 : -1);
    setTouched(false);
    setStep(n);
  };

  const finish = () => {
    const admin: User = { id: uid('u'), name: acc.name.trim(), email: acc.email.trim(), role: 'admin', title: acc.title.trim() || 'Admin' };
    const invites: User[] = team.filter((t) => t.name.trim() && emailOk(t.email)).map((t) => ({ id: uid('u'), name: t.name.trim(), email: t.email.trim(), role: t.role }));
    dispatch({
      type: 'onboard',
      org: { id: uid('org'), name: org.name.trim(), industry: org.industry, plan, seats: plan === 'starter' ? 3 : plan === 'growth' ? 25 : 100 },
      admin,
      invites,
    });
    toast({ title: `Welcome to TFrenzy Sales, ${admin.name.split(' ')[0]}!`, description: invites.length ? `${invites.length} invite${invites.length > 1 ? 's' : ''} sent. Sample accounts are loaded so you can explore.` : 'Sample accounts are loaded so you can explore.' });
    nav('/app');
  };

  const slide = {
    initial: (d: number) => ({ opacity: 0, x: 24 * d }),
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: -24 * d }),
  };

  return (
    <AuthLayout title="Enroll your company" subtitle="Set up a workspace for your sales team in a few minutes." wide={step === 3}>
      <Steps steps={STEPS} current={step} />
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={step} custom={dir} variants={slide} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.22 }} className={s.form}>
          {step === 0 && (
            <>
              <FormGrid>
                <Field label="Full name" required error={err('name')}>
                  {(id) => <Input id={id} placeholder="e.g., Priya Sharma" value={acc.name} onChange={(e) => setAcc({ ...acc, name: e.target.value })} invalid={!!err('name')} />}
                </Field>
                <Field label="Job title">
                  {(id) => <Input id={id} placeholder="e.g., Head of Sales" value={acc.title} onChange={(e) => setAcc({ ...acc, title: e.target.value })} />}
                </Field>
                <Field label="Work email" required span={2} error={err('email')}>
                  {(id) => <Input id={id} type="email" leading={<Mail size={16} />} placeholder="you@company.com" value={acc.email} onChange={(e) => setAcc({ ...acc, email: e.target.value })} invalid={!!err('email')} />}
                </Field>
                <Field label="Password" required span={2} error={err('password')} hint="At least 8 characters.">
                  {(id) => <Input id={id} type="password" leading={<Lock size={16} />} placeholder="••••••••" value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} invalid={!!err('password')} />}
                </Field>
              </FormGrid>
              <p className={s.fine}>You'll be the workspace Admin. You can change roles later.</p>
            </>
          )}

          {step === 1 && (
            <FormGrid>
              <Field label="Company name" required span={2} error={err('name')}>
                {(id) => <Input id={id} placeholder="e.g., Acme Automation Pvt. Ltd." value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} invalid={!!err('name')} />}
              </Field>
              <Field label="Industry" required span={2} error={err('industry')}>
                {(id) => <Select id={id} placeholder="Select industry" value={org.industry} onChange={(e) => setOrg({ ...org, industry: e.target.value })} options={[...INDUSTRIES, 'Industrial AI / IoT'].map((x) => ({ value: x, label: x }))} invalid={!!err('industry')} />}
              </Field>
              <Field label="Sales team size" span={2}>
                {() => <Choices name="size" value={org.size} onChange={(v) => setOrg({ ...org, size: v })} options={SIZES.map((x) => ({ value: x, label: x }))} />}
              </Field>
            </FormGrid>
          )}

          {step === 2 && (
            <>
              <p className={s.fine} style={{ marginTop: 0 }}>
                Add salespeople and managers. They'll get an email invite — you can skip this and invite later.
              </p>
              <AnimatePresence initial={false}>
                {team.map((t, i) => (
                  <motion.div key={t.id} className={s.inviteRow} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <Input placeholder="Name" aria-label="Teammate name" value={t.name} onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                    <Input
                      placeholder="email@company.com"
                      aria-label="Teammate email"
                      type="email"
                      value={t.email}
                      invalid={touched && !!errors[2][t.id]}
                      onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)))}
                    />
                    <Select
                      aria-label="Role"
                      value={t.role}
                      onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, role: e.target.value as Role } : x)))}
                      options={[
                        { value: 'sales', label: 'Salesperson' },
                        { value: 'manager', label: 'Manager' },
                        { value: 'admin', label: 'Admin' },
                      ]}
                    />
                    <IconButton label="Remove" onClick={() => setTeam(team.filter((_, j) => j !== i))} disabled={team.length === 1}>
                      <Trash2 size={16} />
                    </IconButton>
                  </motion.div>
                ))}
              </AnimatePresence>
              <Button variant="soft" size="sm" icon={<Plus size={16} />} onClick={() => setTeam([...team, { id: uid('i'), name: '', email: '', role: 'sales' }])} style={{ alignSelf: 'flex-start' }}>
                Add teammate
              </Button>
            </>
          )}

          {step === 3 && <PricingCards compact selected={plan} onSelect={setPlan} />}
        </motion.div>
      </AnimatePresence>

      <div className={s.nav}>
        {step > 0 ? (
          <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => go(step - 1)}>
            Back
          </Button>
        ) : (
          <span className={s.switch} style={{ margin: 0 }}>
            Have an account? <Link to="/login">Log in</Link>
          </span>
        )}
        {step < 3 ? (
          <Button iconRight={<ArrowRight size={16} />} onClick={() => go(step + 1)} style={{ minWidth: 140 }}>
            {step === 2 && !team.some((t) => t.name || t.email) ? 'Skip for now' : 'Continue'}
          </Button>
        ) : (
          <Button iconRight={<ArrowRight size={16} />} onClick={finish} style={{ minWidth: 180 }}>
            Create workspace
          </Button>
        )}
      </div>
    </AuthLayout>
  );
}
