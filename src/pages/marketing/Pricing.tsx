import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { PricingCards } from '@/components/marketing/PricingCards';
import s from '@/components/marketing/Marketing.module.css';

const COMPARE = [
  ['My Day workspace', true, true, true],
  ['Company Workbench & research', true, true, true],
  ['Automatic follow-ups & reminders', true, true, true],
  ['Opportunity pipeline', false, true, true],
  ['Needs Attention intelligence', false, true, true],
  ['Manager dashboard & team reports', false, true, true],
  ['Role-based access', false, true, true],
  ['SSO & audit logs', false, false, true],
  ['Custom fields & solution catalogue', false, false, true],
] as const;

export default function Pricing() {
  const nav = useNavigate();
  return (
    <main>
      <section className={s.section} style={{ paddingTop: 140 }}>
        <motion.div className={s.sectionHead} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <span className={s.eyebrow}>Pricing</span>
          <h2>Plans that grow with your team.</h2>
          <p>Start with a 14-day trial on any plan. No credit card required.</p>
        </motion.div>
        <PricingCards onSelect={(p) => nav(`/signup?plan=${p}`)} />
      </section>
      <section className={s.section}>
        <div className={s.compare}>
          <table>
            <thead>
              <tr>
                <th>Features</th>
                <th>Starter</th>
                <th>Growth</th>
                <th>Enterprise</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([f, ...v]) => (
                <tr key={f}>
                  <td>{f}</td>
                  {v.map((x, i) => (
                    <td key={i}>{x ? <Check size={18} className={s.yes} /> : <span className={s.no}>—</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
