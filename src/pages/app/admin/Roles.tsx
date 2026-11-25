import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { PERMISSION_GROUPS, ROLE_COLORS } from '@/lib/permissions';
import { cx, uid } from '@/lib/format';
import type { Permission, RoleDef } from '@/lib/types';
import { Avatar, Badge, Button, Card, Field, Input, Modal, Segmented, Select, Switch, Textarea } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Admin.module.css';

export default function Roles() {
  const { state, dispatch } = useCrm();
  const { toast } = useUi();
  const [view, setView] = useState<'editor' | 'matrix'>('editor');
  const [selectedId, setSelectedId] = useState(state.roles[1]?.id ?? state.roles[0].id);
  const [deleting, setDeleting] = useState<RoleDef | null>(null);
  const selected = state.roles.find((r) => r.id === selectedId) ?? state.roles[0];
  const members = (id: string) => state.users.filter((u) => u.role === id);

  const createRole = (base?: RoleDef) => {
    const role: RoleDef = {
      id: uid('role'),
      name: base ? `${base.name} (copy)` : 'New role',
      description: base?.description ?? 'Describe what this role is for.',
      permissions: base ? [...base.permissions] : ['activities.log', 'contacts.manage'],
      color: ROLE_COLORS[state.roles.length % ROLE_COLORS.length],
    };
    dispatch({ type: 'addRole', role });
    setSelectedId(role.id);
    setView('editor');
    toast({ title: base ? `Duplicated ${base.name}` : 'Role created', description: 'Adjust its permissions, then save.' });
  };

  return (
    <div className={s.section}>
      <div className={s.toolbar}>
        <Segmented
          id="roles-view"
          value={view}
          onChange={setView}
          items={[
            { value: 'editor', label: 'Roles' },
            { value: 'matrix', label: 'Compare permissions' },
          ]}
        />
        <span className={s.spacer} />
        <Button icon={<Plus size={16} />} onClick={() => createRole()}>
          New role
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {view === 'editor' ? (
          <motion.div key="editor" className={s.rolesGrid} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ul className={s.roleList}>
              {state.roles.map((r) => {
                const m = members(r.id);
                return (
                  <li key={r.id}>
                    <button className={cx(s.roleItem, r.id === selected.id && s.roleItemActive)} onClick={() => setSelectedId(r.id)}>
                      <span className={s.roleSwatch} style={{ background: r.color }}>
                        {r.locked ? <Lock size={13} /> : <ShieldCheck size={13} />}
                      </span>
                      <span className={s.roleItemText}>
                        <span className={s.roleItemName}>
                          {r.name}
                          {r.system && (
                            <Badge size="sm" tone="neutral" dot={false}>
                              System
                            </Badge>
                          )}
                        </span>
                        <span className="caption">
                          {m.length} {m.length === 1 ? 'user' : 'users'} · {r.permissions.length} permissions
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <RoleEditor key={selected.id} role={selected} onDuplicate={() => createRole(selected)} onDelete={() => setDeleting(selected)} />
          </motion.div>
        ) : (
          <motion.div key="matrix" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Matrix />
          </motion.div>
        )}
      </AnimatePresence>

      <DeleteRoleModal
        role={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          setSelectedId('sales');
        }}
      />
    </div>
  );
}

/* ── Editor ───────────────────────────────── */

function RoleEditor({ role, onDuplicate, onDelete }: { role: RoleDef; onDuplicate: () => void; onDelete: () => void }) {
  const { state, dispatch } = useCrm();
  const { toast } = useUi();
  const [draft, setDraft] = useState(role);
  useEffect(() => {
    setDraft(role);
  }, [role]);

  const dirty = useMemo(
    () => draft.name !== role.name || draft.description !== role.description || draft.color !== role.color || [...draft.permissions].sort().join() !== [...role.permissions].sort().join(),
    [draft, role],
  );
  const members = state.users.filter((u) => u.role === role.id);
  const locked = !!role.locked;
  const has = (p: Permission) => draft.permissions.includes(p);
  const toggle = (p: Permission, on: boolean) => setDraft({ ...draft, permissions: on ? [...draft.permissions, p] : draft.permissions.filter((x) => x !== p) });
  const toggleGroup = (ids: Permission[], on: boolean) =>
    setDraft({ ...draft, permissions: on ? [...new Set([...draft.permissions, ...ids])] : draft.permissions.filter((x) => !ids.includes(x)) });

  const save = () => {
    if (!draft.name.trim()) return toast({ title: 'Role name is required', tone: 'error' });
    if (state.roles.some((r) => r.id !== role.id && r.name.toLowerCase() === draft.name.trim().toLowerCase())) return toast({ title: 'A role with that name already exists', tone: 'error' });
    dispatch({ type: 'updateRole', id: role.id, patch: { name: draft.name.trim(), description: draft.description.trim(), color: draft.color, permissions: draft.permissions } });
    toast({ title: `${draft.name.trim()} saved`, description: members.length ? `Applies to ${members.length} user${members.length > 1 ? 's' : ''} immediately.` : undefined });
  };

  return (
    <Card className={s.editor}>
      <div className={s.editorHead}>
        <div className={s.editorTitle}>
          <span className={s.roleSwatchLg} style={{ background: draft.color }}>
            {locked ? <Lock size={18} /> : <ShieldCheck size={18} />}
          </span>
          <div>
            <h3>{draft.name || 'Untitled role'}</h3>
            <p className="caption">
              {draft.permissions.length} of {PERMISSION_GROUPS.flatMap((g) => g.items).length} permissions
            </p>
          </div>
        </div>
        <div className={s.editorActions}>
          <Button size="sm" variant="secondary" icon={<Copy size={14} />} onClick={onDuplicate}>
            Duplicate
          </Button>
          {!role.system && (
            <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={onDelete}>
              Delete
            </Button>
          )}
        </div>
      </div>

      {locked && (
        <div className={s.lockNote}>
          <Lock size={15} /> The Admin role always has every permission so the workspace can’t be locked out. Duplicate it to create a restricted variant.
        </div>
      )}

      <div className={s.editorFields}>
        <Field label="Role name" required>
          {(id) => <Input id={id} value={draft.name} disabled={locked} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}
        </Field>
        <Field label="Colour">
          {() => (
            <div className={s.colors}>
              {ROLE_COLORS.map((c) => (
                <button key={c} className={cx(s.color, draft.color === c && s.colorOn)} style={{ background: c }} disabled={locked} aria-label={`Colour ${c}`} onClick={() => setDraft({ ...draft, color: c })}>
                  {draft.color === c && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </Field>
        <Field label="Description" span={2}>
          {(id) => <Textarea id={id} rows={2} value={draft.description} disabled={locked} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}
        </Field>
      </div>

      <div className={s.permGroups}>
        {PERMISSION_GROUPS.map((g) => {
          const ids = g.items.map((i) => i.id);
          const on = ids.filter(has).length;
          return (
            <section key={g.id} className={s.permGroup}>
              <header className={s.permGroupHead}>
                <span className="label">{g.label}</span>
                <span className="caption">
                  {on}/{ids.length}
                </span>
                {!locked && (
                  <button className={s.groupToggle} onClick={() => toggleGroup(ids, on < ids.length)}>
                    {on < ids.length ? 'Allow all' : 'Clear'}
                  </button>
                )}
              </header>
              {g.items.map((p) => (
                <label key={p.id} className={cx(s.perm, locked && s.permLocked)}>
                  <span className={s.permText}>
                    <span className={s.permName}>{p.label}</span>
                    <span className="caption">{p.description}</span>
                  </span>
                  <Switch checked={has(p.id)} disabled={locked} onChange={(v) => toggle(p.id, v)} label={p.label} />
                </label>
              ))}
            </section>
          );
        })}
      </div>

      <div className={s.members}>
        <span className="label">Members</span>
        {members.length ? (
          <div className={s.memberList}>
            {members.map((u) => (
              <span key={u.id} className={s.member}>
                <Avatar name={u.name} size={22} /> {u.name}
              </span>
            ))}
          </div>
        ) : (
          <span className="caption">No one has this role yet — assign it from the Users tab.</span>
        )}
      </div>

      <AnimatePresence>
        {dirty && !locked && (
          <motion.div className={s.saveBar} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <span>Unsaved changes</span>
            <Button size="sm" variant="ghost" className={s.saveGhost} onClick={() => setDraft(role)}>
              Discard
            </Button>
            <Button size="sm" onClick={save}>
              Save role
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

/* ── Compare matrix (click a cell to toggle) ── */

function Matrix() {
  const { state, dispatch } = useCrm();
  const toggle = (r: RoleDef, p: Permission) => {
    if (r.locked) return;
    dispatch({ type: 'updateRole', id: r.id, patch: { permissions: r.permissions.includes(p) ? r.permissions.filter((x) => x !== p) : [...r.permissions, p] } });
  };
  return (
    <div className={s.matrixWrap}>
      <table className={s.matrix}>
        <thead>
          <tr>
            <th>Permission</th>
            {state.roles.map((r) => (
              <th key={r.id}>
                <span className={s.matrixRole}>
                  <span className={s.roleDot} style={{ background: r.color }} />
                  {r.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSION_GROUPS.map((g) => (
            <MatrixGroup key={g.id} label={g.label} cols={state.roles.length}>
              {g.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className={s.permName}>{p.label}</span>
                  </td>
                  {state.roles.map((r) => {
                    const on = r.permissions.includes(p.id);
                    return (
                      <td key={r.id} className={s.matrixCell}>
                        <button
                          className={cx(s.cellBtn, on && s.cellOn)}
                          disabled={r.locked}
                          onClick={() => toggle(r, p.id)}
                          aria-pressed={on}
                          aria-label={`${on ? 'Revoke' : 'Grant'} ${p.label} for ${r.name}`}
                          title={r.locked ? 'Admin always has every permission' : undefined}
                        >
                          {on && <Check size={14} />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </MatrixGroup>
          ))}
        </tbody>
      </table>
      <p className="caption" style={{ padding: '12px 16px' }}>
        Changes apply instantly and are recorded in the audit log.
      </p>
    </div>
  );
}

function MatrixGroup({ label, cols, children }: { label: string; cols: number; children: React.ReactNode }) {
  return (
    <>
      <tr className={s.matrixGroup}>
        <td colSpan={cols + 1}>{label}</td>
      </tr>
      {children}
    </>
  );
}

/* ── Delete with reassignment ─────────────── */

function DeleteRoleModal({ role, onClose, onDeleted }: { role: RoleDef | null; onClose: () => void; onDeleted: () => void }) {
  const { state, dispatch } = useCrm();
  const { toast } = useUi();
  const [to, setTo] = useState('sales');
  const count = role ? state.users.filter((u) => u.role === role.id).length : 0;
  return (
    <Modal
      open={!!role}
      onClose={onClose}
      size="sm"
      title={`Delete ${role?.name ?? 'role'}?`}
      subtitle="This can’t be undone."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            icon={<Trash2 size={16} />}
            onClick={() => {
              if (!role) return;
              dispatch({ type: 'removeRole', id: role.id, reassignTo: to });
              toast({ title: `${role.name} deleted`, description: count ? `${count} user${count > 1 ? 's' : ''} moved to ${state.roles.find((r) => r.id === to)?.name}.` : undefined });
              onDeleted();
            }}
          >
            Delete role
          </Button>
        </>
      }
    >
      {count > 0 ? (
        <Field label={`Move its ${count} user${count > 1 ? 's' : ''} to`}>
          {(id) => <Select id={id} value={to} onChange={(e) => setTo(e.target.value)} options={state.roles.filter((r) => r.id !== role?.id).map((r) => ({ value: r.id, label: r.name }))} />}
        </Field>
      ) : (
        <p className="muted">No users have this role.</p>
      )}
    </Modal>
  );
}
