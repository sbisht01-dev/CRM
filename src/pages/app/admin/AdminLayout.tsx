import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, ShieldCheck, Users } from 'lucide-react';
import type { Permission } from '@/lib/types';
import { cx } from '@/lib/format';
import { PageHeader } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import s from './Admin.module.css';

export const ADMIN_TABS: { to: string; label: string; icon: typeof Users; perm: Permission }[] = [
  { to: '/app/admin/users', label: 'Users', icon: Users, perm: 'users.manage' },
  { to: '/app/admin/roles', label: 'Roles & permissions', icon: ShieldCheck, perm: 'roles.manage' },
  { to: '/app/admin/audit', label: 'Audit log', icon: History, perm: 'audit.view' },
];

/** Admin area — only the tabs the user's role allows are shown. */
export default function AdminLayout() {
  const { can, state } = useCrm();
  const loc = useLocation();
  const nav = useNavigate();
  const tabs = ADMIN_TABS.filter((t) => can(t.perm));
  const current = ADMIN_TABS.find((t) => loc.pathname.startsWith(t.to));
  // Redirect in an effect (not during render) so it plays nicely with page transitions.
  const target = !tabs.length ? '/app' : !current || !can(current.perm) ? tabs[0].to : null;
  useEffect(() => {
    if (target) nav(target, { replace: true });
  }, [target, nav]);
  if (target) return null;

  return (
    <div className={s.page}>
      <PageHeader
        eyebrow={
          <>
            <ShieldCheck size={14} /> Admin
          </>
        }
        title="Workspace administration"
        subtitle={`Manage who can access ${state.org.name} and what they can do.`}
      />
      <nav className={s.tabs} aria-label="Admin sections">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => cx(s.tab, isActive && s.tabActive)}>
            {({ isActive }) => (
              <>
                <Icon size={16} />
                {label}
                {isActive && <motion.span layoutId="admin-tab" className={s.tabLine} transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
