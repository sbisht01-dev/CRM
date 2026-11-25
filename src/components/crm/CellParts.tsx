import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { cx } from '@/lib/format';
import s from './CellParts.module.css';

/** "Company Name / contact@…" primary cell with copy button (Figma). */
export function NameCell({ name, sub, onCopy, leading }: { name: ReactNode; sub?: string; onCopy?: boolean; leading?: ReactNode }) {
  return (
    <div className={s.name}>
      {leading}
      <div className={s.nameText}>
        <span className={s.primary}>{name}</span>
        {sub && <span className={s.sub}>{sub}</span>}
      </div>
      {onCopy && sub && <CopyButton value={sub} />}
    </div>
  );
}

export function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={cx(s.copy, done && s.copied)}
      aria-label={`Copy ${value}`}
      title="Copy"
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(value).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
    >
      {done ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

export function Stacked({ top, bottom }: { top: ReactNode; bottom?: ReactNode }) {
  return (
    <div className={s.stacked}>
      <span className={s.top}>{top}</span>
      {bottom && <span className={s.bottom}>{bottom}</span>}
    </div>
  );
}
