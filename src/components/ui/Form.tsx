import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { cx } from '@/lib/format';
import s from './Form.module.css';

/* ── Field wrapper ─────────────────────────── */

interface FieldProps {
  label?: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  span?: 1 | 2;
  children: (id: string) => ReactNode;
}

export function Field({ label, required, hint, error, span = 1, children }: FieldProps) {
  const id = useId();
  return (
    <div className={cx(s.field, span === 2 && s.span2)}>
      {label && (
        <label htmlFor={id} className={s.label}>
          {label}
          {required && <span className={s.req}>*</span>}
        </label>
      )}
      {children(id)}
      {error ? <p className={s.error}>{error}</p> : hint ? <p className={s.hint}>{hint}</p> : null}
    </div>
  );
}

/* ── Controls ──────────────────────────────── */

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leading?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, leading, className, ...rest }, ref) {
  if (leading)
    return (
      <div className={cx(s.withLeading, className)}>
        <span className={s.leading}>{leading}</span>
        <input ref={ref} className={cx(s.control, invalid && s.invalid)} aria-invalid={invalid} {...rest} />
      </div>
    );
  return <input ref={ref} className={cx(s.control, invalid && s.invalid, className)} aria-invalid={invalid} {...rest} />;
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  placeholder?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { invalid, placeholder, options, className, value, ...rest },
  ref,
) {
  return (
    <div className={cx(s.selectWrap, className)}>
      <select ref={ref} className={cx(s.control, s.select, invalid && s.invalid, !value && s.placeholder)} value={value} aria-invalid={invalid} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={18} className={s.chevron} aria-hidden />
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ invalid, className, rows = 3, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} className={cx(s.control, s.textarea, invalid && s.invalid, className)} {...rest} />;
  },
);

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={cx(s.search, className)}>
      <Search size={16} className={s.searchIcon} aria-hidden />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
      />
      {value && (
        <button type="button" aria-label="Clear search" className={s.clear} onClick={() => onChange('')}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/* ── One-click choices (instead of typing) ─── */

interface ChoiceProps<T extends string> {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  name: string;
  size?: 'sm' | 'md';
}

export function Choices<T extends string>({ value, onChange, options, name, size = 'md' }: ChoiceProps<T>) {
  return (
    <div className={s.choices} role="radiogroup" aria-label={name}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={cx(s.choice, size === 'sm' && s.choiceSm, active && s.choiceActive)}
            onClick={() => onChange(o.value)}
          >
            {active && <motion.span layoutId={`choice-${name}`} className={s.choiceBg} transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }} />}
            <span className={s.choiceInner}>
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={cx(s.checkbox, checked && s.checked, className)}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
        <motion.path
          d="M3.5 8.5l3 3 6-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0 }}
          transition={{ duration: 0.25 }}
        />
      </svg>
    </button>
  );
}

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className={s.grid}>{children}</div>;
}

export function FormSection({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className={s.section}>
      <h3 className={s.sectionTitle}>{title}</h3>
      {subtitle && <p className={s.sectionSub}>{subtitle}</p>}
      {children}
    </section>
  );
}

/** On/off switch — used for permissions. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={cx(s.switch, checked && s.switchOn)}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <motion.span className={s.knob} layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} />
    </button>
  );
}
