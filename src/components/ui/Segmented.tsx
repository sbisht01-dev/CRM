import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cx } from '@/lib/format';
import s from './Segmented.module.css';

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: ReactNode; count?: number }[];
  id: string;
  variant?: 'pill' | 'underline';
  className?: string;
  stretch?: boolean;
}

/** Tabs / toggles with a sliding indicator. */
export function Segmented<T extends string>({ value, onChange, items, id, variant = 'pill', className, stretch }: SegmentedProps<T>) {
  return (
    <div className={cx(s.root, s[variant], stretch && s.stretch, className)} role="tablist">
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            type="button"
            aria-selected={active}
            className={cx(s.item, active && s.active)}
            onClick={() => onChange(it.value)}
          >
            {active && (
              <motion.span layoutId={`seg-${id}`} className={s.indicator} transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }} />
            )}
            <span className={s.label}>
              {it.label}
              {it.count != null && <span className={s.count}>{it.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
