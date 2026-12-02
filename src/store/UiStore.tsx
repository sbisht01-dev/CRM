import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { ActivityType, ID, Permission, Stage, StageState } from '@/lib/types';
import { useCrm } from './CrmStore';

/** Global modals — any page can open these without prop drilling. */
export type ModalState =
  | { kind: 'addCompany' }
  | { kind: 'addContact'; companyId?: ID }
  | { kind: 'logActivity'; companyId?: ID; contactId?: ID; type?: ActivityType; taskId?: ID }
  /** `schedule` limits the modal to calls and meetings (My Calendar). */
  | { kind: 'addTask'; companyId?: ID; contactId?: ID; due?: string; schedule?: boolean }
  | { kind: 'addOpportunity'; companyId?: ID }
  | { kind: 'moveStage'; oppId: ID; stage?: Stage; state?: StageState }
  | { kind: 'command' }
  | null;

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'error';
  action?: { label: string; onClick: () => void };
}

/** Permission required to open each global modal. */
export const MODAL_PERMISSION: Partial<Record<NonNullable<ModalState>['kind'], Permission>> = {
  addCompany: 'companies.create',
  addContact: 'contacts.manage',
  logActivity: 'activities.log',
  addTask: 'activities.log',
  addOpportunity: 'opportunities.manage',
  moveStage: 'opportunities.manage',
};

interface UiApi {
  modal: ModalState;
  open: (m: Exclude<ModalState, null>) => void;
  close: () => void;
  toasts: Toast[];
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
}

const Ctx = createContext<UiApi | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const { can } = useCrm();
  const [modal, setModal] = useState<ModalState>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((list) => [...list.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  // Every "Add / Log / New" button funnels through here, so one guard covers the whole app.
  const open = useCallback(
    (m: Exclude<ModalState, null>) => {
      const need = MODAL_PERMISSION[m.kind];
      if (need && !can(need)) {
        toast({ title: 'You don’t have access to do that', description: 'Ask an admin to update your role’s permissions.', tone: 'error' });
        return;
      }
      setModal(m);
    },
    [can, toast],
  );

  const api = useMemo<UiApi>(
    () => ({ modal, open, close: () => setModal(null), toasts, toast, dismiss }),
    [modal, open, toasts, toast, dismiss],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUi must be used inside <UiProvider>');
  return v;
}
