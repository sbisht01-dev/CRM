import type { ReactNode } from 'react';
import type { Permission } from '@/lib/types';
import { useCrm } from '@/store/CrmStore';

/** Renders children only when the signed-in user's role grants `perm` (any of, if an array). */
export function Can({ perm, children, fallback = null }: { perm: Permission | Permission[]; children: ReactNode; fallback?: ReactNode }) {
  const { can } = useCrm();
  const list = Array.isArray(perm) ? perm : [perm];
  return <>{list.some(can) ? children : fallback}</>;
}
