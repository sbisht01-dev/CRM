import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cx, initials } from '@/lib/format';
import s from './Misc.module.css';

/* ── Avatar ───────────────────────────────── */

const AVATAR_TINTS = ['#4654F5', '#0066CC', '#248A3D', '#8A6700', '#7B84F9', '#434344'];
const tint = (name: string) => AVATAR_TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TINTS.length];

export function Avatar({ name, size = 32, square }: { name: string; size?: number; square?: boolean }) {
  const c = tint(name);
  return (
    <span
      className={cx(s.avatar, square && s.square)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), color: c, background: `${c}14` }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ── Empty state (illustration from the Figma components) ── */

export function EmptyIllustration({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 96 72" fill="none" aria-hidden>
      <ellipse cx="50" cy="40" rx="40" ry="28" fill="#EEF0FF" />
      <rect x="44" y="10" width="34" height="38" rx="5" fill="#fff" stroke="#A7AEFD" strokeWidth="1.5" />
      <rect x="44" y="10" width="34" height="9" rx="4" fill="#D7DAFE" />
      <circle cx="52" cy="10" r="2" fill="#4654F5" />
      <circle cx="70" cy="10" r="2" fill="#4654F5" />
      <rect x="54" y="27" width="14" height="12" rx="2.5" stroke="#7B84F9" strokeWidth="1.5" />
      <path d="M57.5 33l2.3 2.3 4.2-4.6" stroke="#4654F5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 58h48" stroke="#D9DBE9" strokeWidth="2" strokeLinecap="round" />
      <rect x="20" y="44" width="22" height="4" rx="2" fill="#7B84F9" />
      <path d="M23 48v10M39 48v10" stroke="#A7AEFD" strokeWidth="2" strokeLinecap="round" />
      <circle cx="31" cy="30" r="6" fill="#fff" stroke="#4654F5" strokeWidth="1.5" />
      <circle cx="29" cy="29.5" r="1" fill="#4654F5" />
      <circle cx="33" cy="29.5" r="1" fill="#4654F5" />
      <path d="M27 37c1-1 7-1 8 0l1.5 7h-11z" fill="#4654F5" />
      <path d="M80 50c2-6 6-8 8-8-1 4-3 7-8 8z" fill="#A7AEFD" />
      <path d="M80 50c-1-5 0-9 3-11 0 4-1 8-3 11z" fill="#7B84F9" />
      <path d="M22 18l2-3M26 16l1-4M18 20l-1-3" stroke="#4654F5" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  compact,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <motion.div className={cx(s.empty, compact && s.emptyCompact)} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <EmptyIllustration size={compact ? 64 : 88} />
      <p className={s.emptyTitle}>{title}</p>
      {description && <p className={s.emptyDesc}>{description}</p>}
      {action && <div className={s.emptyAction}>{action}</div>}
    </motion.div>
  );
}

/* ── Progress ─────────────────────────────── */

export function Progress({ value, tone = 'brand', size = 6 }: { value: number; tone?: 'brand' | 'green' | 'yellow'; size?: number }) {
  return (
    <div className={s.track} style={{ height: size }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={cx(s.bar, s[`bar_${tone}`])}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function Ring({ value, size = 44, stroke = 5, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={s.ring} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--brand-50)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--brand-100)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * Math.min(100, value)) / 100 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className={s.ringLabel}>{children}</span>
    </div>
  );
}

/* ── Stat / KPI tile ───────────────────────── */

export function Stat({
  label,
  value,
  tone = 'neutral',
  icon,
  onClick,
  active,
  hint,
}: {
  label: string;
  value: ReactNode;
  tone?: 'neutral' | 'red' | 'yellow' | 'brand' | 'green' | 'blue';
  icon?: ReactNode;
  onClick?: () => void;
  active?: boolean;
  hint?: ReactNode;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx(s.stat, onClick && s.statClickable, active && s.statActive)} onClick={onClick}>
      <span className={cx(s.statIcon, s[`tone_${tone}`])}>{icon}</span>
      <span className={s.statText}>
        <span className={s.statValue}>{value}</span>
        <span className={s.statLabel}>{label}</span>
      </span>
      {hint && <span className={s.statHint}>{hint}</span>}
    </Tag>
  );
}

/* ── Page header ───────────────────────────── */

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className={s.pageHeader}>
      <div className={s.pageHeaderText}>
        {eyebrow && <div className={s.eyebrow}>{eyebrow}</div>}
        <h1 className={s.pageTitle}>{title}</h1>
        {subtitle && <p className={s.pageSubtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={s.pageActions}>{actions}</div>}
    </div>
  );
}

/* ── Key/value list ───────────────────────── */

export function KeyValue({ items }: { items: { k: string; v: ReactNode }[] }) {
  return (
    <dl className={s.kv}>
      {items.map((i) => (
        <div key={i.k} className={s.kvRow}>
          <dt>{i.k}</dt>
          <dd>{i.v || <span className={s.kvEmpty}>Not added</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── Skeleton ─────────────────────────────── */
export function Skeleton({ w = '100%', h = 14 }: { w?: number | string; h?: number }) {
  return <span className={s.skeleton} style={{ width: w, height: h }} />;
}
