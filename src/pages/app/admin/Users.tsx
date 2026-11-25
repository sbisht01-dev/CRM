import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Mail, Plus, RotateCcw, Send, Trash2, UserCheck, UserPlus, Users as UsersIcon, Armchair } from 'lucide-react';
import { cx, relDay, uid } from '@/lib/format';
import type { ID, Role, User, UserStatus } from '@/lib/types';
import { isOpen } from '@/lib/pipeline';
import { Avatar, Badge, Button, EmptyState, Field, IconButton, Input, Menu, Modal, SearchInput, Select, Stat } from '@/components/ui';
import { DataTable } from '@/components/crm/DataTable';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Admin.module.css';

const STATUS: Record<UserStatus, { label: string; tone: 'green' | 'yellow' | 'neutral' }> = {
  active: { label: 'Active', tone: 'green' },
  invited: { label: 'Invited', tone: 'yellow' },
  suspended: { label: 'Suspended', tone: 'neutral' },
};

export default function Users() {
  const { state, me, dispatch, roleOf } = useCrm();
  const { toast } = useUi();
  const [q, setQ] = useState('');
  const [roleF, setRoleF] = useState('');
  const [statusF, setStatusF] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<User | null>(null);

  const status = (u: User): UserStatus => u.status ?? 'active';
  const seatsUsed = state.users.filter((u) => status(u) !== 'suspended').length;
  const activeAdmins = state.users.filter((u) => u.role === 'admin' && status(u) === 'active');
  const isLastAdmin = (u: User) => u.role === 'admin' && activeAdmins.length <= 1 && status(u) === 'active';
  const owned = (id: ID) => state.companies.filter((c) => c.ownerId === id).length;

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.users
      .filter((u) => !roleF || u.role === roleF)
      .filter((u) => !statusF || status(u) === statusF)
      .filter((u) => !term || `${u.name} ${u.email} ${u.title ?? ''}`.toLowerCase().includes(term))
      .sort((a, b) => (a.id === me?.id ? -1 : b.id === me?.id ? 1 : a.name.localeCompare(b.name)));
  }, [state.users, q, roleF, statusF, me]);

  const changeRole = (u: User, role: Role) => {
    if (isLastAdmin(u) && role !== 'admin') {
      toast({ title: 'At least one active admin is required', description: 'Promote someone else to Admin first.', tone: 'error' });
      return;
    }
    dispatch({ type: 'setUserRole', id: u.id, role });
    toast({ title: `${u.name} is now ${roleOf(role)?.name}` });
  };

  const setStatus = (u: User, st: UserStatus) => {
    if (u.id === me?.id) return toast({ title: 'You can’t suspend yourself', tone: 'error' });
    if (st === 'suspended' && isLastAdmin(u)) return toast({ title: 'At least one active admin is required', tone: 'error' });
    if (st === 'active' && status(u) === 'suspended' && seatsUsed >= state.org.seats) return toast({ title: 'No seats available', description: 'Add seats in Settings → Plan & billing.', tone: 'error' });
    dispatch({ type: 'setUserStatus', id: u.id, status: st });
    toast({ title: st === 'suspended' ? `${u.name} suspended` : `${u.name} reactivated`, description: st === 'suspended' ? 'They can no longer sign in. Their data is kept.' : undefined });
  };

  const roleOptions = state.roles.map((r) => ({ value: r.id, label: r.name }));

  return (
    <div className={s.section}>
      <div className={s.kpis}>
        <Stat label="Active users" value={state.users.filter((u) => status(u) === 'active').length} icon={<UserCheck />} tone="green" onClick={() => setStatusF(statusF === 'active' ? '' : 'active')} active={statusF === 'active'} />
        <Stat label="Pending invites" value={state.users.filter((u) => status(u) === 'invited').length} icon={<Mail />} tone="yellow" onClick={() => setStatusF(statusF === 'invited' ? '' : 'invited')} active={statusF === 'invited'} />
        <Stat label="Suspended" value={state.users.filter((u) => status(u) === 'suspended').length} icon={<Ban />} tone="neutral" onClick={() => setStatusF(statusF === 'suspended' ? '' : 'suspended')} active={statusF === 'suspended'} />
        <Stat label="Seats available" value={`${Math.max(0, state.org.seats - seatsUsed)}/${state.org.seats}`} icon={<Armchair />} tone="brand" />
      </div>

      <div className={s.toolbar}>
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or title…" className={s.search} />
        <Select aria-label="Filter by role" placeholder="All roles" value={roleF} onChange={(e) => setRoleF(e.target.value)} options={roleOptions} className={s.filter} />
        <Button icon={<UserPlus size={16} />} onClick={() => setInviteOpen(true)}>
          Invite users
        </Button>
      </div>

      <DataTable
        rows={rows}
        rowKey={(u) => u.id}
        empty={<EmptyState title="No users match these filters" />}
        columns={[
          {
            key: 'user',
            header: 'User',
            sort: (u) => u.name,
            render: (u) => (
              <span className={s.user}>
                <Avatar name={u.name} size={36} />
                <span className={s.userText}>
                  <span className={s.userName}>
                    {u.name}
                    {u.id === me?.id && (
                      <Badge size="sm" tone="brand" dot={false}>
                        You
                      </Badge>
                    )}
                  </span>
                  <span className={s.userMail}>{u.email}</span>
                </span>
              </span>
            ),
          },
          {
            key: 'role',
            header: 'Role',
            sort: (u) => roleOf(u.role)?.name ?? '',
            render: (u) => (
              <span onClick={(e) => e.stopPropagation()} className={s.roleCell}>
                <span className={s.roleDot} style={{ background: roleOf(u.role)?.color }} />
                <Select aria-label={`Role for ${u.name}`} value={u.role} disabled={u.id === me?.id} onChange={(e) => changeRole(u, e.target.value)} options={roleOptions} className={s.roleSelect} />
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            sort: (u) => status(u),
            render: (u) => <Badge tone={STATUS[status(u)].tone}>{STATUS[status(u)].label}</Badge>,
          },
          { key: 'title', header: 'Title', hideBelow: 'xl', render: (u) => u.title || '—' },
          { key: 'acc', header: 'Accounts', align: 'center', sort: (u) => owned(u.id), render: (u) => owned(u.id) },
          {
            key: 'last',
            header: 'Last active',
            hideBelow: 'lg',
            sort: (u) => (u.lastActiveAt ? +new Date(u.lastActiveAt) : 0),
            render: (u) => (status(u) === 'invited' ? `Invited ${relDay(u.invitedAt ?? new Date().toISOString()).toLowerCase()}` : u.lastActiveAt ? relDay(u.lastActiveAt) : '—'),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (u) =>
              u.id === me?.id ? null : (
                <Menu
                  items={[
                    ...(status(u) === 'invited' ? [{ label: 'Resend invite', icon: <Send />, onClick: () => (dispatch({ type: 'resendInvite', id: u.id }), toast({ title: `Invite resent to ${u.email}` })) }] : []),
                    status(u) === 'suspended'
                      ? { label: 'Reactivate', icon: <RotateCcw />, onClick: () => setStatus(u, 'active') }
                      : { label: 'Suspend access', icon: <Ban />, onClick: () => setStatus(u, 'suspended') },
                    { label: 'Remove from workspace', icon: <Trash2 />, danger: true, onClick: () => (isLastAdmin(u) ? toast({ title: 'At least one active admin is required', tone: 'error' }) : setRemoving(u)) },
                  ]}
                />
              ),
          },
        ]}
        mobileCard={(u) => (
          <div className={s.mCard}>
            <div className={s.user}>
              <Avatar name={u.name} size={38} />
              <span className={s.userText}>
                <span className={s.userName}>{u.name}</span>
                <span className={s.userMail}>{u.email}</span>
              </span>
              <Badge tone={STATUS[status(u)].tone} size="sm">
                {STATUS[status(u)].label}
              </Badge>
            </div>
            <div className={s.mRow} onClick={(e) => e.stopPropagation()}>
              <Select aria-label={`Role for ${u.name}`} value={u.role} disabled={u.id === me?.id} onChange={(e) => changeRole(u, e.target.value)} options={roleOptions} className={s.roleSelect} />
              {u.id !== me?.id && (
                <Menu
                  items={[
                    status(u) === 'suspended' ? { label: 'Reactivate', icon: <RotateCcw />, onClick: () => setStatus(u, 'active') } : { label: 'Suspend access', icon: <Ban />, onClick: () => setStatus(u, 'suspended') },
                    { label: 'Remove', icon: <Trash2 />, danger: true, onClick: () => setRemoving(u) },
                  ]}
                />
              )}
            </div>
          </div>
        )}
      />

      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} seatsLeft={state.org.seats - seatsUsed} />
      <RemoveModal user={removing} onClose={() => setRemoving(null)} />
    </div>
  );
}

/* ── Invite ───────────────────────────────── */

function InviteModal({ open, onClose, seatsLeft }: { open: boolean; onClose: () => void; seatsLeft: number }) {
  const { state, dispatch, roleOf } = useCrm();
  const { toast } = useUi();
  const blank = () => ({ id: uid('i'), name: '', email: '', role: 'sales' as Role });
  const [rows, setRows] = useState([blank()]);
  const [touched, setTouched] = useState(false);

  const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e);
  const taken = (e: string) => state.users.some((u) => u.email.toLowerCase() === e.trim().toLowerCase());
  const filled = rows.filter((r) => r.name.trim() || r.email.trim());
  const errorOf = (r: (typeof rows)[0]) => (!r.name.trim() ? 'Name required' : !emailOk(r.email) ? 'Valid email required' : taken(r.email) ? 'Already in workspace' : '');
  const invalid = !filled.length || filled.some(errorOf) || filled.length > seatsLeft;

  const close = () => {
    onClose();
    setTimeout(() => (setRows([blank()]), setTouched(false)), 300);
  };
  const send = () => {
    setTouched(true);
    if (invalid) return;
    filled.forEach((r) =>
      dispatch({ type: 'addUser', user: { id: uid('u'), name: r.name.trim(), email: r.email.trim(), role: r.role, status: 'invited', invitedAt: new Date().toISOString() } }),
    );
    toast({ title: `${filled.length} invite${filled.length > 1 ? 's' : ''} sent`, description: 'They’ll appear as Invited until they sign in.' });
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Invite users"
      subtitle={`Invited users get an email to join. ${Math.max(0, seatsLeft)} seat${seatsLeft === 1 ? '' : 's'} available.`}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button icon={<Send size={16} />} onClick={send} disabled={touched && invalid}>
            Send {filled.length > 1 ? `${filled.length} invites` : 'invite'}
          </Button>
        </>
      }
    >
      <div className={s.inviteList}>
        <AnimatePresence initial={false}>
          {rows.map((r, i) => {
            const err = touched && (r.name || r.email) ? errorOf(r) : '';
            return (
              <motion.div key={r.id} className={s.inviteRow} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <Field label={i === 0 ? 'Name' : undefined} error={err && err.startsWith('Name') ? err : undefined}>
                  {(id) => <Input id={id} placeholder="Full name" aria-label="Name" value={r.name} onChange={(e) => setRows(rows.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))} />}
                </Field>
                <Field label={i === 0 ? 'Work email' : undefined} error={err && !err.startsWith('Name') ? err : undefined}>
                  {(id) => <Input id={id} type="email" placeholder="name@company.com" aria-label="Email" value={r.email} onChange={(e) => setRows(rows.map((x) => (x.id === r.id ? { ...x, email: e.target.value } : x)))} />}
                </Field>
                <Field label={i === 0 ? 'Role' : undefined} hint={roleOf(r.role)?.description}>
                  {(id) => (
                    <Select id={id} aria-label="Role" value={r.role} onChange={(e) => setRows(rows.map((x) => (x.id === r.id ? { ...x, role: e.target.value } : x)))} options={state.roles.map((x) => ({ value: x.id, label: x.name }))} />
                  )}
                </Field>
                <IconButton label="Remove row" className={cx(s.rowRemove, i === 0 && s.rowRemoveFirst)} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>
                  <Trash2 size={16} />
                </IconButton>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className={s.inviteFoot}>
        <Button variant="soft" size="sm" icon={<Plus size={16} />} onClick={() => setRows([...rows, blank()])} disabled={rows.length >= Math.max(1, seatsLeft)}>
          Add another
        </Button>
        {filled.length > seatsLeft && <span className={s.warn}>Not enough seats — add seats in Settings → Plan & billing.</span>}
      </div>
    </Modal>
  );
}

/* ── Remove with transfer ─────────────────── */

function RemoveModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { state, dispatch } = useCrm();
  const { toast } = useUi();
  const [to, setTo] = useState('');
  const counts = user
    ? {
        companies: state.companies.filter((c) => c.ownerId === user.id).length,
        tasks: state.tasks.filter((t) => t.ownerId === user.id && !t.done).length,
        deals: state.opportunities.filter((o) => o.ownerId === user.id && isOpen(o)).length,
      }
    : { companies: 0, tasks: 0, deals: 0 };
  const needsTransfer = counts.companies + counts.tasks + counts.deals > 0;
  const others = state.users.filter((u) => u.id !== user?.id && (u.status ?? 'active') === 'active');

  const confirm = () => {
    if (!user || (needsTransfer && !to)) return;
    dispatch({ type: 'removeUser', id: user.id, transferTo: to || undefined });
    toast({ title: `${user.name} removed`, description: needsTransfer ? `Their work now belongs to ${state.users.find((u) => u.id === to)?.name}.` : undefined });
    setTo('');
    onClose();
  };

  return (
    <Modal
      open={!!user}
      onClose={onClose}
      size="sm"
      title="Remove user"
      subtitle={user ? `${user.name} will lose access immediately and free up a seat.` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" icon={<Trash2 size={16} />} onClick={confirm} disabled={needsTransfer && !to}>
            Remove user
          </Button>
        </>
      }
    >
      {needsTransfer ? (
        <>
          <div className={s.transfer}>
            <UsersIcon size={18} />
            <p>
              They own <strong>{counts.companies}</strong> companies, <strong>{counts.tasks}</strong> open tasks and <strong>{counts.deals}</strong> active deals. Choose who takes them over so nothing is orphaned.
            </p>
          </div>
          <Field label="Transfer everything to" required>
            {(id) => <Select id={id} placeholder="Select a teammate" value={to} onChange={(e) => setTo(e.target.value)} options={others.map((u) => ({ value: u.id, label: u.name }))} />}
          </Field>
        </>
      ) : (
        <p className="muted">They don’t own any accounts, tasks or deals.</p>
      )}
    </Modal>
  );
}
