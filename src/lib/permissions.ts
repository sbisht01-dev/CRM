import type { Permission, RoleDef } from './types';

export interface PermissionGroup {
  id: string;
  label: string;
  items: { id: Permission; label: string; description: string }[];
}

/** The permission catalogue shown in the role editor, grouped by module. */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'accounts',
    label: 'Accounts',
    items: [
      { id: 'companies.view_all', label: 'View all companies', description: 'See every account, not only the ones they own.' },
      { id: 'companies.create', label: 'Create companies', description: 'Add new companies and plants.' },
      { id: 'companies.edit', label: 'Edit company details', description: 'Change business details, research and plants.' },
      { id: 'companies.assign', label: 'Assign owners', description: 'Reassign accounts between salespeople, in bulk or one by one.' },
      { id: 'contacts.manage', label: 'Manage contacts', description: 'Add and edit decision-makers.' },
    ],
  },
  {
    id: 'selling',
    label: 'Selling',
    items: [
      { id: 'activities.log', label: 'Log activities', description: 'Record calls, emails, meetings and schedule follow-ups.' },
      { id: 'opportunities.manage', label: 'Manage opportunities', description: 'Create deals and move them between stages.' },
    ],
  },
  {
    id: 'data',
    label: 'Data & reports',
    items: [
      { id: 'reports.team', label: 'Team reports', description: 'See team dashboards and filter by salesperson.' },
      { id: 'data.export', label: 'Export data', description: 'Download companies and contacts as CSV.' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      { id: 'users.manage', label: 'Manage users', description: 'Invite, suspend and remove users; change their role.' },
      { id: 'roles.manage', label: 'Manage roles', description: 'Create roles and set their permissions.' },
      { id: 'billing.manage', label: 'Manage billing', description: 'Change plan and seats.' },
      { id: 'audit.view', label: 'View audit log', description: 'See who changed users, roles and access.' },
    ],
  },
];

export const ALL_PERMISSIONS: Permission[] = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export const permissionLabel = (p: Permission) => PERMISSION_GROUPS.flatMap((g) => g.items).find((i) => i.id === p)?.label ?? p;

const SELLING: Permission[] = ['companies.create', 'companies.edit', 'contacts.manage', 'activities.log', 'opportunities.manage'];

export const SYSTEM_ROLES: RoleDef[] = [
  {
    id: 'admin',
    name: 'Admin',
    description: 'Full access, including users, roles and billing.',
    permissions: ALL_PERMISSIONS,
    system: true,
    locked: true,
    color: '#4654F5',
  },
  {
    id: 'manager',
    name: 'Manager',
    description: 'Sees the whole team, reassigns accounts and runs reports.',
    permissions: [...SELLING, 'companies.view_all', 'companies.assign', 'reports.team', 'data.export'],
    system: true,
    color: '#0066CC',
  },
  {
    id: 'sales',
    name: 'Salesperson',
    description: 'Works their own accounts end-to-end.',
    permissions: [...SELLING, 'companies.view_all'],
    system: true,
    color: '#248A3D',
  },
];

/** Colours offered for custom roles. */
export const ROLE_COLORS = ['#4654F5', '#0066CC', '#248A3D', '#8A6700', '#D70015', '#7B84F9', '#434344'];

/** Any of these unlocks the Admin area. */
export const ADMIN_PERMISSIONS: Permission[] = ['users.manage', 'roles.manage', 'audit.view'];
