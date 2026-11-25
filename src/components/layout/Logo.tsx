import { Link } from 'react-router-dom';
import s from './Logo.module.css';

export function Logo({ to = '/', compact }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className={s.logo} aria-label="TFrenzy Sales home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill="var(--brand-100)" />
        <path d="M9 10h14v3.2h-5.4V23h-3.2v-9.8H9z" fill="#fff" />
        <circle cx="23" cy="21" r="2.2" fill="var(--brand-50)" />
      </svg>
      {!compact && (
        <span className={s.word}>
          TFrenzy<span className={s.suffix}>Sales</span>
        </span>
      )}
    </Link>
  );
}
