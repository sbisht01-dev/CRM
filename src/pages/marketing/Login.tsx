import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Lock, Mail, ShieldCheck, Users } from 'lucide-react';
import { seedUsers } from '@/data/seed';
import type { User } from '@/lib/types';
import { Button, Field, Input } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { AuthLayout } from './AuthLayout';
import { cx } from '@/lib/format';
import s from './Auth.module.css';

const DEMOS = [
  { role: 'sales', userId: 'u_me', label: 'Salesperson', icon: Briefcase, blurb: 'My Day, own accounts, outreach & follow-ups' },
  { role: 'manager', userId: 'u_mgr', label: 'Manager', icon: Users, blurb: 'Whole team view, reassign accounts, team reports' },
  { role: 'admin', userId: 'u_adm', label: 'Admin', icon: ShieldCheck, blurb: 'Everything + users, roles & permissions, audit log' },
] as const;

export default function Login() {
  const { state, dispatch } = useCrm();
  const { toast } = useUi();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const enter = (userId: string, opts?: { admin?: boolean }) => {
    setLoading(true);
    setTimeout(() => {
      dispatch({ type: 'login', userId });
      const u = state.users.find((x) => x.id === userId) ?? seedUsers.find((x) => x.id === userId);
      toast({
        title: `Welcome back, ${u?.name.split(' ')[0]}`,
        description: opts?.admin ? 'You have full access, plus Users, Roles & permissions and the Audit log.' : undefined,
        tone: 'info',
        action: opts?.admin ? { label: 'Open Admin', onClick: () => nav('/app/admin/users') } : undefined,
      });
      nav('/app');
    }, 450);
  };

  /**
   * Demo sign-in by role. Picks an active user with that role; if an admin has
   * removed, suspended or re-roled the demo user, it is quietly restored.
   */
  const demoLogin = (demo: (typeof DEMOS)[number]) => {
    const active = state.users.find((u) => u.role === demo.role && (u.status ?? 'active') === 'active');
    if (active && (active.id === demo.userId || !state.users.some((u) => u.id === demo.userId))) return enter(active.id, { admin: demo.role === 'admin' });
    const seed = seedUsers.find((u) => u.id === demo.userId)!;
    const existing = state.users.find((u) => u.id === demo.userId);
    if (existing) dispatch({ type: 'updateUser', id: existing.id, patch: { role: demo.role, status: 'active' } });
    else dispatch({ type: 'addUser', user: { ...seed, role: demo.role, status: 'active' } as User });
    enter(demo.userId, { admin: demo.role === 'admin' });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || pw.length < 4) {
      setErr('That email and password don’t match. Try a demo account below.');
      return;
    }
    if (u.status === 'suspended') {
      setErr('This account has been suspended. Contact your workspace admin.');
      return;
    }
    enter(u.id);
  };


  return (
    <AuthLayout title="Welcome back" subtitle="Log in to your workspace.">
      <form className={s.form} onSubmit={submit} noValidate>
        <Field label="Work email" error={err || undefined}>
          {(id) => <Input id={id} type="email" autoComplete="email" leading={<Mail size={16} />} placeholder="you@company.com" value={email} onChange={(e) => (setEmail(e.target.value), setErr(''))} />}
        </Field>
        <Field label="Password">
          {(id) => <Input id={id} type="password" autoComplete="current-password" leading={<Lock size={16} />} placeholder="••••••••" value={pw} onChange={(e) => (setPw(e.target.value), setErr(''))} />}
        </Field>
        <Button type="submit" size="lg" block loading={loading} iconRight={<ArrowRight size={18} />}>
          Log in
        </Button>
      </form>

      <div className={s.divider}>
        <span>or try a demo login</span>
      </div>
      <div className={s.demos}>
        {DEMOS.map((d) => {
          const u = state.users.find((x) => x.id === d.userId) ?? seedUsers.find((x) => x.id === d.userId)!;
          const role = state.roles.find((r) => r.id === d.role);
          return (
            <button key={d.role} className={cx(s.demo, d.role === 'admin' && s.demoAdmin)} onClick={() => demoLogin(d)} disabled={loading}>
              <span className={s.demoIcon} style={{ background: role?.color }}>
                <d.icon size={18} />
              </span>
              <span>
                <strong>
                  {role?.name ?? d.label}
                  <span className={s.demoWho}>{u.name}</span>
                </strong>
                <small>{d.blurb}</small>
              </span>
              <ArrowRight size={16} className={s.demoArrow} />
            </button>
          );
        })}
      </div>
      <p className={s.fine} style={{ textAlign: 'center' }}>
        Prefer typing? Use any demo email (e.g. <code>neha@tfrenzy.example</code>) with any password of 4+ characters.
      </p>
      <p className={s.switch}>
        New to TFrenzy Sales? <Link to="/signup">Enroll your company</Link>
      </p>
    </AuthLayout>
  );
}
