import type { ReactNode } from 'react';
import type { Tone } from '@/lib/constants';
import { cx } from '@/lib/format';
import s from './Badge.module.css';

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  size?: 'sm' | 'md';
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Status pill — the "● Not Started" chip from the Figma tables. */
export function Badge({ tone = 'neutral', dot = true, size = 'md', icon, children, className }: BadgeProps) {
  return (
    <span className={cx(s.badge, s[tone], s[size], className)}>
      {icon ?? (dot && <span className={s.dot} aria-hidden />)}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Tiny count bubble, e.g. on nav items. */
export function Count({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'red' | 'neutral' }) {
  return <span className={cx(s.count, s[`count_${tone}`])}>{children}</span>;
}
