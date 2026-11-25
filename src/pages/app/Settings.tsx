import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CreditCard, ShieldCheck } from 'lucide-react';
import { PLANS } from '@/lib/constants';
import { cx } from '@/lib/format';
import { Button, Card, CardHeader, PageHeader, Progress, Segmented } from '@/components/ui';
import { InlineEdit } from '@/components/crm/InlineEdit';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Settings.module.css';

export default function Settings() {
  const { state, me, myRole, can, dispatch } = useCrm();
  const { toast } = useUi();
  const nav = useNavigate();
  const canBilling = can('billing.manage');
  const [tab, setTab] = useState<'workspace' | 'billing'>('workspace');
  const plan = PLANS.find((p) => p.id === state.org.plan)!;
  const seatsUsed = state.users.filter((u) => u.status !== 'suspended').length;

  return (
    <div className={s.page}>
      <PageHeader title="Settings" subtitle={`${state.org.name} workspace`} />
      <Segmented
        id="settings"
        variant="underline"
        value={tab}
        onChange={setTab}
        items={[{ value: 'workspace', label: 'Workspace' }, ...(canBilling ? [{ value: 'billing' as const, label: 'Plan & billing' }] : [])]}
      />

      {tab === 'workspace' && (
        <div className={s.stack}>
        <Card className={s.narrow}>
          <CardHeader title="Workspace profile" subtitle="Shown to your team and on invoices." />
          <div className={s.fields}>
            <InlineEdit label="Company name" value={state.org.name} onSave={(v) => v && dispatch({ type: 'updateOrg', patch: { name: v } })} />
            <InlineEdit label="Industry" value={state.org.industry} onSave={(v) => dispatch({ type: 'updateOrg', patch: { industry: v } })} />
            <InlineEdit label="Your name" value={me?.name ?? ''} onSave={(v) => me && v && dispatch({ type: 'updateUser', id: me.id, patch: { name: v } })} />
            <InlineEdit label="Your title" value={me?.title ?? ''} onSave={(v) => me && dispatch({ type: 'updateUser', id: me.id, patch: { title: v } })} />
          </div>
        </Card>
        <Card className={s.narrow}>
          <CardHeader title="Your access" subtitle={`${myRole?.name ?? 'No role'} · ${myRole?.permissions.length ?? 0} permissions`} icon={<ShieldCheck size={18} />} />
          <p className="caption">{myRole?.description}</p>
          <div className={s.seatRow}>
            <span className="caption">
              {seatsUsed} of {state.org.seats} seats used
            </span>
            <Progress value={(seatsUsed / state.org.seats) * 100} />
          </div>
          {can('users.manage') ? (
            <Button variant="soft" iconRight={<ArrowRight size={16} />} onClick={() => nav('/app/admin/users')} style={{ marginTop: 16 }}>
              Manage users &amp; roles
            </Button>
          ) : (
            <p className="caption" style={{ marginTop: 12 }}>
              Need more access? Ask a workspace admin to update your role.
            </p>
          )}
        </Card>
        </div>
      )}

      {tab === 'billing' && canBilling && (
        <div className={s.stack}>
          <Card className={s.current}>
            <div className={s.currentRow}>
              <span className={s.cardIcon}>
                <CreditCard size={20} />
              </span>
              <div style={{ flex: 1 }}>
                <p className="label">
                  {plan.name} plan · {plan.price ? `₹${plan.price.toLocaleString('en-IN')}/seat/month` : 'Custom pricing'}
                </p>
                <p className="caption">
                  {state.org.seats} seats · renews on {new Date(Date.now() + 18 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch({ type: 'updateOrg', patch: { seats: state.org.seats + 5 } });
                  toast({ title: '5 seats added' });
                }}
              >
                Add 5 seats
              </Button>
            </div>
          </Card>
          <div className={s.plans}>
            {PLANS.map((p) => {
              const current = p.id === state.org.plan;
              return (
                <Card key={p.id} className={cx(s.plan, current && s.planCurrent)}>
                  <p className="label">{p.name}</p>
                  <p className={s.price}>{p.price ? <>₹{p.price.toLocaleString('en-IN')}<span>/seat/mo</span></> : 'Let’s talk'}</p>
                  <p className="caption">{p.seats}</p>
                  <ul className={s.features}>
                    {p.features.map((f) => (
                      <li key={f}>
                        <Check size={14} /> {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    block
                    variant={current ? 'secondary' : 'primary'}
                    disabled={current}
                    onClick={() => {
                      dispatch({ type: 'updateOrg', patch: { plan: p.id } });
                      toast({ title: `Switched to ${p.name}` });
                    }}
                  >
                    {current ? 'Current plan' : p.price ? `Switch to ${p.name}` : 'Contact sales'}
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
