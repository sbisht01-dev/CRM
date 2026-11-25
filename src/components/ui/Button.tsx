import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cx } from '@/lib/format';
import s from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link' | 'danger' | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface Common {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
  loading?: boolean;
}

type ButtonProps = Common & ButtonHTMLAttributes<HTMLButtonElement>;

const classes = ({ variant = 'primary', size = 'md', block }: Common, extra?: string) =>
  cx(s.btn, s[variant], s[size], block && s.block, extra);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, iconRight, block, loading, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={classes({ variant, size, block }, className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className={s.spin} size={16} /> : icon}
      {children && <span>{children}</span>}
      {iconRight}
    </button>
  );
});

type ButtonLinkProps = Common & LinkProps;

export function ButtonLink({ variant, size, icon, iconRight, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={classes({ variant, size, block }, className)} {...rest}>
      {icon}
      {children && <span>{children}</span>}
      {iconRight}
    </Link>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'secondary';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', variant = 'ghost', className, children, ...rest },
  ref,
) {
  return (
    <button ref={ref} type="button" aria-label={label} title={label} className={cx(s.icon, s[`icon_${size}`], s[`icon_${variant}`], className)} {...rest}>
      {children}
    </button>
  );
});
