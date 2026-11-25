import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MoreVertical } from 'lucide-react';
import { cx } from '@/lib/format';
import s from './Menu.module.css';

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  danger?: boolean;
}

interface MenuProps {
  items: MenuItem[];
  trigger?: (open: boolean) => ReactNode;
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  label?: string;
}

export function Menu({ items, trigger, align = 'right', direction = 'down', label = 'More actions' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className={s.root} ref={root} onClick={(e) => e.stopPropagation()}>
      <button type="button" className={trigger ? s.customTrigger : s.trigger} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {trigger ? trigger(open) : <MoreVertical size={18} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            className={cx(s.menu, s[align], direction === 'up' && s.up)}
            initial={{ opacity: 0, y: direction === 'up' ? 4 : -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: direction === 'up' ? 4 : -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
          >
            {items.map((it) => (
              <button
                key={it.label}
                role="menuitem"
                type="button"
                className={cx(s.item, it.danger && s.danger)}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              >
                {it.icon}
                {it.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
