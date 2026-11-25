import { useEffect, useMemo } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  FileText,
  Handshake,
  ListTodo,
  LogOut,
  Plus,
  Search,
  Settings,
  UserPlus,
  CalendarPlus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ADMIN_PERMISSIONS } from '@/lib/permissions';
import { ADMIN_TABS } from '@/pages/app/admin/AdminLayout';
import type { Permission } from '@/lib/types';
import { isDueToday, isOverdue } from '@/lib/derive';
import { cx } from '@/lib/format';
import { Avatar, Count, IconButton, Menu } from '@/components/ui';
import { ModalHost } from '@/components/crm/modals/ModalHost';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import { Logo } from './Logo';
import s from './AppShell.module.css';

const NAV = [
  { to: '/app', label: 'My Day', icon: ListTodo, end: true },
  { to: '/app/companies', label: 'Companies', icon: Building2 },
  { to: '/app/opportunities', label: 'Opportunities', icon: Handshake },
  { to: '/app/calendar', label: 'My Calendar', icon: CalendarDays },
  { to: '/app/reports', label: 'Reports', icon: BarChart3 },
];

export function AppShell() {
  const { state, me, myRole, can, dispatch } = useCrm();
  const isAdmin = ADMIN_PERMISSIONS.some(can);
  const adminHome = ADMIN_TABS.find((t) => can(t.perm))?.to ?? '/app';
  const loc_ = useLocation();
  const inAdmin = loc_.pathname.startsWith('/app/admin');
  const { open, toast } = useUi();
  const nav = useNavigate();
  const loc = useLocation();

  const myOpen = useMemo(() => state.tasks.filter((t) => t.ownerId === me?.id && !t.done && !t.paused), [state.tasks, me]);
  const dueCount = myOpen.filter((t) => isOverdue(t) || isDueToday(t)).length;
  const overdue = myOpen.filter(isOverdue).length;

  // ⌘K / Ctrl+K opens global search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open({ kind: 'command' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [loc.pathname]);

  const quickAdd = (
    [
      { label: 'New company', icon: <Building2 />, onClick: () => open({ kind: 'addCompany' }), perm: 'companies.create' },
      { label: 'New contact', icon: <UserPlus />, onClick: () => open({ kind: 'addContact' }), perm: 'contacts.manage' },
      { label: 'Log activity', icon: <FileText />, onClick: () => open({ kind: 'logActivity' }), perm: 'activities.log' },
      { label: 'Add task', icon: <CalendarPlus />, onClick: () => open({ kind: 'addTask' }), perm: 'activities.log' },
      { label: 'New opportunity', icon: <Handshake />, onClick: () => open({ kind: 'addOpportunity' }), perm: 'opportunities.manage' },
      ...(isAdmin && can('users.manage') ? [{ label: 'Invite user', icon: <ShieldCheck />, onClick: () => nav('/app/admin/users'), perm: 'users.manage' }] : []),
    ] as { label: string; icon: JSX.Element; onClick: () => void; perm: Permission }[]
  ).filter((x) => can(x.perm));

  const userMenu = [
    { label: 'Reports', icon: <BarChart3 />, onClick: () => nav('/app/reports') },
    ...(isAdmin ? [{ label: 'Admin', icon: <ShieldCheck />, onClick: () => nav(adminHome) }] : []),
    { label: 'Settings', icon: <Settings />, onClick: () => nav('/app/settings') },
    {
      label: 'Reset demo data',
      icon: <RotateCcw />,
      onClick: () => {
        dispatch({ type: 'reset' });
        toast({ title: 'Demo data restored', tone: 'info' });
      },
    },
    {
      label: 'Log out',
      icon: <LogOut />,
      danger: true,
      onClick: () => {
        dispatch({ type: 'logout' });
        nav('/login');
      },
    },
  ];

  return (
    <div className={s.shell}>
      {/* ── Sidebar (tablet / desktop) ── */}
      <aside className={s.sidebar}>
        <div className={s.brand}>
          <Logo to="/app" />
        </div>
        <nav className={s.nav} aria-label="Primary">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cx(s.navItem, isActive && s.navActive)}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="nav-indicator" className={s.navIndicator} transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />}
                  <Icon size={20} strokeWidth={1.6} />
                  <span className={s.navLabel}>{label}</span>
                  {to === '/app' && dueCount > 0 && (
                    <span className={s.navCount}>
                      <Count tone={overdue ? 'red' : 'brand'}>{dueCount}</Count>
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        {isAdmin && (
          <>
            <p className={s.navSection}>Admin</p>
            <nav className={s.nav} aria-label="Admin">
              <NavLink to={adminHome} className={cx(s.navItem, inAdmin && s.navActive)}>
                {() => (
                  <>
                    {inAdmin && <motion.span layoutId="nav-indicator" className={s.navIndicator} transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />}
                    <ShieldCheck size={20} strokeWidth={1.6} />
                    <span className={s.navLabel}>Users &amp; roles</span>
                    {state.users.some((u) => u.status === 'invited') && (
                      <span className={s.navCount}>
                        <Count tone="neutral">{state.users.filter((u) => u.status === 'invited').length}</Count>
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </nav>
          </>
        )}
        <div className={s.sideFoot}>
          <NavLink to="/app/settings" className={({ isActive }) => cx(s.navItem, isActive && s.navActive)}>
            <Settings size={20} strokeWidth={1.6} />
            <span className={s.navLabel}>Settings</span>
          </NavLink>
          <div className={s.planCard}>
            <p className={s.planName}>{state.org.name}</p>
            <p className={s.planMeta}>
              {state.org.plan[0].toUpperCase() + state.org.plan.slice(1)} plan · {state.users.filter((u) => u.status !== 'suspended').length}/{state.org.seats} seats
            </p>
          </div>
        </div>
      </aside>

      {/* ── Main column ── */}
      <div className={s.main}>
        <header className={s.topbar}>
          <div className={s.mobileLogo}>
            <Logo to="/app" />
          </div>
          <button className={s.search} onClick={() => open({ kind: 'command' })}>
            <Search size={16} />
            <span className={s.searchText}>Search companies, contacts, plants…</span>
            <kbd className={s.kbd}>⌘K</kbd>
          </button>
          <div className={s.topActions}>
            <IconButton label="Search" className={s.mobileOnly} onClick={() => open({ kind: 'command' })}>
              <Search size={20} />
            </IconButton>
            {quickAdd.length > 0 && <div className={s.desktopOnly}>
              <Menu
                items={quickAdd}
                label="Quick add"
                trigger={() => (
                  <span className={s.addBtn}>
                    <Plus size={16} /> Quick add
                  </span>
                )}
              />
            </div>}
            <IconButton label={`${dueCount} tasks due`} onClick={() => nav('/app')}>
              <span className={s.bell}>
                <Bell size={20} />
                {dueCount > 0 && <span className={s.bellDot} />}
              </span>
            </IconButton>
            <Menu
              items={userMenu}
              label="Account"
              trigger={() => (
                <span className={s.me}>
                  <Avatar name={me?.name ?? 'User'} size={34} />
                  <span className={s.meText}>
                    <span className={s.meName}>{me?.name}</span>
                    <span className={s.meRole}>
                      <span className={s.meRoleDot} style={{ background: myRole?.color }} />
                      {myRole?.name ?? 'No role'}
                    </span>
                  </span>
                </span>
              )}
            />
          </div>
        </header>

        <main className={s.content}>
          <AnimatePresence mode="wait">
            <motion.div
              key={loc.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ── Bottom navigation (mobile) ── */}
      <nav className={s.bottomNav} aria-label="Primary mobile">
        {NAV.slice(0, 2).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx(s.tab, isActive && s.tabActive)}>
            <span className={s.tabIcon}>
              <Icon size={22} strokeWidth={1.6} />
              {to === '/app' && dueCount > 0 && <span className={s.tabBadge}>{dueCount}</span>}
            </span>
            {label}
          </NavLink>
        ))}
        <div className={s.fabSlot}>
          <Menu
            items={quickAdd}
            align="right"
            direction="up"
            label="Quick add"
            trigger={(o) => (
              <motion.span className={s.fab} animate={{ rotate: o ? 45 : 0 }}>
                <Plus size={24} />
              </motion.span>
            )}
          />
        </div>
        {[NAV[3], NAV[2]].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => cx(s.tab, isActive && s.tabActive)}>
            <span className={s.tabIcon}>
              <Icon size={22} strokeWidth={1.6} />
            </span>
            {label.replace('My ', '')}
          </NavLink>
        ))}
      </nav>

      <ModalHost />
    </div>
  );
}
