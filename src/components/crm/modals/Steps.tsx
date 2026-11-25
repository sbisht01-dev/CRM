import { Check } from 'lucide-react';
import { Fragment } from 'react';
import { cx } from '@/lib/format';
import s from './modals.module.css';

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className={s.steps}>
      {steps.map((label, i) => (
        <Fragment key={label}>
          {i > 0 && <span className={s.stepLine} />}
          <span className={cx(s.step, i === current && s.stepActive, i < current && s.stepDone)}>
            <span className={s.stepNum}>{i < current ? <Check size={12} /> : i + 1}</span>
            <span className={s.stepLabel}>{label}</span>
          </span>
        </Fragment>
      ))}
    </div>
  );
}
