import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import s from './Auth.module.css';

export function AuthLayout({ title, subtitle, children, wide }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={s.wrap}>
      <aside className={s.brand}>
        <Logo />
        <div className={s.brandBody}>
          <h2>Your team’s calmest, most productive sales day.</h2>
          <ul>
            {['Prioritised My Day for every salesperson', 'Company Workbench — research to deal on one screen', 'Follow-ups and reports that run themselves'].map((t) => (
              <li key={t}>
                <CheckCircle2 size={18} /> {t}
              </li>
            ))}
          </ul>
        </div>
        <blockquote className={s.quote}>
          “We stopped asking for end-of-day reports. The dashboard just knows.”
          <span>— Head of Sales, industrial automation company</span>
        </blockquote>
      </aside>
      <main className={s.panel}>
        <div className={s.mobileLogo}>
          <Logo />
        </div>
        <motion.div className={wide ? s.inner + ' ' + s.innerWide : s.inner} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
          <h1 className={s.title}>{title}</h1>
          {subtitle && <p className={s.subtitle}>{subtitle}</p>}
          {children}
        </motion.div>
      </main>
    </div>
  );
}
