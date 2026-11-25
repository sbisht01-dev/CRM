import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { PLANS } from '@/lib/constants';
import { cx } from '@/lib/format';
import type { PlanId } from '@/lib/types';
import { Button, Segmented } from '@/components/ui';
import s from './Marketing.module.css';

export function PricingCards({ onSelect, selected, compact }: { onSelect: (p: PlanId) => void; selected?: PlanId; compact?: boolean }) {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  return (
    <div className={s.pricing}>
      <div className={s.cycle}>
        <Segmented
          id={compact ? 'cycle-c' : 'cycle'}
          value={cycle}
          onChange={setCycle}
          items={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: 'Yearly · save 20%' },
          ]}
        />
      </div>
      <div className={s.planGrid}>
        {PLANS.map((p, i) => {
          const price = p.price ? Math.round(cycle === 'yearly' ? p.price * 0.8 : p.price) : null;
          const isSel = selected === p.id;
          return (
            <motion.div
              key={p.id}
              className={cx(s.planCard, p.highlighted && s.planHot, isSel && s.planSelected)}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {p.highlighted && <span className={s.planTag}>Most popular</span>}
              <p className={s.planName}>{p.name}</p>
              <p className={s.planTagline}>{p.tagline}</p>
              <p className={s.planPrice}>
                {price ? (
                  <>
                    ₹{price.toLocaleString('en-IN')}
                    <span>/seat/month</span>
                  </>
                ) : (
                  'Custom'
                )}
              </p>
              <p className={s.planSeats}>{p.seats}</p>
              <ul className={s.planFeatures}>
                {p.features.map((f) => (
                  <li key={f}>
                    <Check size={16} /> {f}
                  </li>
                ))}
              </ul>
              <Button block variant={p.highlighted || isSel ? 'primary' : 'secondary'} onClick={() => onSelect(p.id)}>
                {isSel ? 'Selected' : p.price ? 'Start 14-day trial' : 'Talk to sales'}
              </Button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
