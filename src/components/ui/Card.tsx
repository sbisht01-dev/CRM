import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/format';
import s from './Card.module.css';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  inset?: boolean;
  interactive?: boolean;
}

export function Card({ padded = true, inset, interactive, className, ...rest }: CardProps) {
  return <div className={cx(s.card, padded && s.padded, inset && s.inset, interactive && s.interactive, className)} {...rest} />;
}

interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, actions, icon, className }: CardHeaderProps) {
  return (
    <div className={cx(s.header, className)}>
      {icon && <span className={s.headerIcon}>{icon}</span>}
      <div className={s.headerText}>
        <h3 className={s.title}>{title}</h3>
        {subtitle && <p className={s.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}
