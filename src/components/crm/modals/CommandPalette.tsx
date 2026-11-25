import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CalendarPlus, CornerDownLeft, FileText, Plus, Search, UserPlus } from 'lucide-react';
import { solutionName } from '@/lib/constants';
import { cx } from '@/lib/format';
import { Avatar, Modal } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './CommandPalette.module.css';

interface Item {
  id: string;
  group: string;
  icon: ReactNode;
  label: string;
  hint?: string;
  run: () => void;
}

/** ⌘K — global search across company, industry, city, plant, contact or solution. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, can, me } = useCrm();
  const { open: openModal } = useUi();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => {
      onClose();
      nav(to);
    };
    const actions: Item[] = [
      { id: 'a1', group: 'Actions', icon: <Plus size={16} />, label: 'Add company', run: () => openModal({ kind: 'addCompany' }) },
      { id: 'a2', group: 'Actions', icon: <UserPlus size={16} />, label: 'Add contact', run: () => openModal({ kind: 'addContact' }) },
      { id: 'a3', group: 'Actions', icon: <FileText size={16} />, label: 'Log activity', run: () => openModal({ kind: 'logActivity' }) },
      { id: 'a4', group: 'Actions', icon: <CalendarPlus size={16} />, label: 'Add task', run: () => openModal({ kind: 'addTask' }) },
    ];
    const term = q.trim().toLowerCase();
    if (!term) return actions;

    const visible = can('companies.view_all') ? state.companies : state.companies.filter((c) => c.ownerId === me?.id);
    const companies: Item[] = visible
      .filter((c) =>
        [c.name, c.industry, c.city, c.location, ...c.plants.map((p) => p.name + ' ' + p.location), ...c.research.solutions.map((x) => solutionName(x.solutionId))]
          .join(' ')
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 6)
      .map((c) => ({ id: c.id, group: 'Companies', icon: <Building2 size={16} />, label: c.name, hint: `${c.industry} · ${c.city}`, run: go(`/app/companies/${c.id}`) }));

    const contacts: Item[] = state.contacts
      .filter((c) => visible.some((x) => x.id === c.companyId))
      .filter((c) => [c.name, c.designation, c.department, c.email].join(' ').toLowerCase().includes(term))
      .slice(0, 6)
      .map((c) => ({
        id: c.id,
        group: 'Contacts',
        icon: <Avatar name={c.name} size={22} />,
        label: c.name,
        hint: `${c.designation || c.department} · ${state.companies.find((x) => x.id === c.companyId)?.name ?? ''}`,
        run: go(`/app/contacts/${c.id}`),
      }));

    return [...companies, ...contacts, ...actions.filter((a) => a.label.toLowerCase().includes(term))];
  }, [q, state, nav, onClose, openModal, can, me]);

  useEffect(() => {
    setIdx(0);
  }, [q]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && items[idx]) {
      e.preventDefault();
      items[idx].run();
    }
  };

  let lastGroup = '';
  return (
    <Modal open={open} onClose={onClose} bare top size="sm">
      <div className={s.inputRow}>
        <Search size={18} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search companies, plants, contacts, solutions…" aria-label="Search" />
        <kbd>esc</kbd>
      </div>
      <div className={s.list} role="listbox">
        {items.length === 0 && <p className={s.empty}>No results for “{q}”.</p>}
        {items.map((it, i) => {
          const header = it.group !== lastGroup ? <p className={s.group}>{it.group}</p> : null;
          lastGroup = it.group;
          return (
            <div key={it.id}>
              {header}
              <button role="option" aria-selected={i === idx} className={cx(s.item, i === idx && s.active)} onMouseEnter={() => setIdx(i)} onClick={it.run}>
                <span className={s.icon}>{it.icon}</span>
                <span className={s.label}>
                  {it.label}
                  {it.hint && <span className={s.hint}>{it.hint}</span>}
                </span>
                {i === idx && <CornerDownLeft size={14} className={s.enter} />}
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
