import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CalendarCheck2,
  Check,
  ChevronDown,
  FileSearch,
  Handshake,
  ListTodo,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui';
import { PricingCards } from '@/components/marketing/PricingCards';
import { useCrm } from '@/store/CrmStore';
import { cx } from '@/lib/format';
import s from '@/components/marketing/Marketing.module.css';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};

const FEATURES = [
  { icon: ListTodo, title: 'My Day', body: 'Open the app and see exactly what to do: overdue follow-ups, today’s calls, research queue and hot deals — prioritised for you.' },
  { icon: Building2, title: 'Company Workbench', body: 'Research, contacts, outreach and history on one screen. Never lose track of which company, which person, or what’s next.' },
  { icon: AlertTriangle, title: 'Needs Attention', body: 'Automatically finds stuck accounts — researched but no contacts, interest with no meeting, 14 days of silence.' },
  { icon: Zap, title: 'Automatic follow-ups', body: 'Choose a next action and the task, reminder and pipeline update happen on their own. Sequences pause when contacts reply.' },
  { icon: Handshake, title: 'Opportunity pipeline', body: 'Interest becomes an opportunity, tied to plant, contacts and solution. Drag deals across stages; forecasts update live.' },
  { icon: BarChart3, title: 'Invisible reporting', body: 'No end-of-day forms. Every logged call, email and meeting feeds manager dashboards automatically.' },
];

const STEPS = ['Login', 'My Day', 'Select task', 'Company Workbench', 'Log outcome', 'Next task'];

const FAQ = [
  { q: 'Who is TFrenzy Sales built for?', a: 'B2B teams selling solutions into plants and factories — steel, mining, cement, power, chemicals. It handles multi-plant accounts and solution-wise research out of the box.' },
  { q: 'How does onboarding work?', a: 'Enroll your company, invite salespeople with roles (Admin, Manager, Salesperson), pick a plan — and your team is working in under 10 minutes. Import existing accounts from CSV anytime.' },
  { q: 'Do salespeople need to update statuses manually?', a: 'No. Research, engagement and pipeline statuses are derived from the work they record. That’s the whole point.' },
  { q: 'Is our data secure?', a: 'Each company gets an isolated workspace with role-based access. Enterprise plans add SSO, audit logs and India data residency.' },
  { q: 'Does it work on mobile?', a: 'Yes — every screen is designed mobile-first, so field teams can log site visits and calls straight from the plant floor.' },
];

export default function Landing() {
  const { dispatch } = useCrm();
  const nav = useNavigate();
  const [faq, setFaq] = useState<number | null>(0);

  const demo = () => {
    dispatch({ type: 'login', userId: 'u_me' });
    nav('/app');
  };

  return (
    <main>
      {/* ── Hero ───────────────────────────── */}
      <section className={s.hero}>
        <div className={s.heroGlow} aria-hidden />
        <motion.div className={s.heroText} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
          <span className={s.pill}>
            <Sparkles size={14} /> The sales workbench for industrial teams
          </span>
          <h1 className={s.heroTitle}>
            Know who to call next.
            <br />
            <span className={s.gradient}>Everything else is automatic.</span>
          </h1>
          <p className={s.heroSub}>
            TFrenzy Sales puts research, decision-makers, outreach and follow-ups on one calm screen — so your team spends time selling, not maintaining a CRM.
          </p>
          <div className={s.heroCta}>
            <ButtonLink to="/signup" size="lg" iconRight={<ArrowRight size={18} />}>
              Start 14-day free trial
            </ButtonLink>
            <Button size="lg" variant="secondary" onClick={demo}>
              Explore live demo
            </Button>
          </div>
          <p className={s.heroNote}>
            <Check size={14} /> No credit card <Check size={14} /> Set up in 10 minutes <Check size={14} /> Cancel anytime
          </p>
        </motion.div>

        <motion.div className={s.mock} initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}>
          <div className={s.mockBar}>
            <span />
            <span />
            <span />
            <p>app.tfrenzy.in/my-day</p>
          </div>
          <div className={s.mockBody}>
            <div className={s.mockSide}>
              {[ListTodo, Building2, Handshake, CalendarCheck2, BarChart3].map((I, i) => (
                <span key={i} className={cx(i === 0 && s.mockSideOn)}>
                  <I size={16} />
                </span>
              ))}
            </div>
            <div className={s.mockMain}>
              <p className={s.mockDate}>Friday, 9 October</p>
              <p className={s.mockGreet}>Good morning, Ananya!</p>
              <div className={s.mockStats}>
                {[
                  ['3', 'Overdue', 'red'],
                  ['8', 'Due today', 'blue'],
                  ['5', 'Research', 'yellow'],
                  ['2', 'Meetings', 'brand'],
                ].map(([v, l, t]) => (
                  <div key={l} className={s.mockStat}>
                    <span className={cx(s.mockDot, s[`t_${t}`])} />
                    <strong>{v}</strong>
                    <small>{l}</small>
                  </div>
                ))}
              </div>
              <div className={s.mockTasks}>
                {[
                  ['Call', 'Aarti Steel Ltd.', 'Overdue', 'red'],
                  ['Email', 'Jindal Stainless', '10:30 AM', 'blue'],
                  ['Research', 'Rungta Mines', '2:00 PM', 'blue'],
                ].map(([k, c, t, tone], i) => (
                  <motion.div key={c} className={s.mockTask} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.12 }}>
                    <div>
                      <strong>{k}</strong>
                      <small>{c}</small>
                    </div>
                    <span className={cx(s.mockTime, s[`t_${tone}`])}>{t}</span>
                    <em>Open Workbench →</em>
                  </motion.div>
                ))}
              </div>
            </div>
            <div className={s.mockFollow}>
              <p>Follow-ups</p>
              {['Ganeswar Panigrahi', 'Meera Iyer', 'Ritu Agrawal'].map((n) => (
                <div key={n}>
                  <strong>{n}</strong>
                  <small>Today</small>
                </div>
              ))}
            </div>
          </div>
          <motion.div className={cx(s.float, s.float1)} animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <span className={s.floatIcon}>
              <CalendarCheck2 size={16} />
            </span>
            Follow-up created automatically
          </motion.div>
          <motion.div className={cx(s.float, s.float2)} animate={{ y: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}>
            <span className={cx(s.floatIcon, s.floatGreen)}>
              <Handshake size={16} />
            </span>
            Jindal Stainless → Technical Evaluation
          </motion.div>
        </motion.div>
      </section>

      {/* ── Proof strip ───────────────────── */}
      <section className={s.strip}>
        <p>Built for teams selling into</p>
        <div>
          {['Steel & Metals', 'Mining', 'Cement', 'Power', 'Chemicals', 'Automotive'].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────── */}
      <section id="product" className={s.section}>
        <motion.div {...fadeUp} className={s.sectionHead}>
          <span className={s.eyebrow}>Product</span>
          <h2>Everything useful, right in front of you.</h2>
          <p>Nothing you don’t need. Each screen answers one question: what should I do next?</p>
        </motion.div>
        <div className={s.features}>
          {FEATURES.map((f, i) => (
            <motion.article key={f.title} className={s.feature} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.08 }}>
              <span className={s.featureIcon}>
                <f.icon size={22} strokeWidth={1.7} />
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* ── Flow ─────────────────────────── */}
      <section id="how" className={cx(s.section, s.flowSection)}>
        <motion.div {...fadeUp} className={s.sectionHead}>
          <span className={s.eyebrow}>How it works</span>
          <h2>A day that flows, not a CRM to feed.</h2>
          <p>Your salesperson’s everyday journey takes six steps — and reporting happens in the background.</p>
        </motion.div>
        <div className={s.flow}>
          {STEPS.map((st, i) => (
            <motion.div key={st} className={s.flowStep} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.07 }}>
              <span className={s.flowNum}>{i + 1}</span>
              <span>{st}</span>
            </motion.div>
          ))}
        </div>
        <div className={s.split}>
          <motion.div {...fadeUp} className={s.splitCard}>
            <span className={s.featureIcon}>
              <FileSearch size={22} />
            </span>
            <h3>Research per solution</h3>
            <p>Track AI Camera, ANPR, Energy Monitoring and Digital Twin research separately for every plant — with notes, links and documents side-by-side.</p>
          </motion.div>
          <motion.div {...fadeUp} className={s.splitCard}>
            <span className={s.featureIcon}>
              <Phone size={22} />
            </span>
            <h3>One-tap outreach</h3>
            <p>Call, email, WhatsApp or LinkedIn straight from the contact. Record the outcome in two taps; the next action schedules itself.</p>
          </motion.div>
          <motion.div {...fadeUp} className={s.splitCard}>
            <span className={s.featureIcon}>
              <Users size={22} />
            </span>
            <h3>Built for teams</h3>
            <p>Role-based access for Admins, Managers and Salespeople. Managers see every account, owner and deal — filter by team, industry or product.</p>
          </motion.div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────── */}
      <section id="pricing" className={s.section}>
        <motion.div {...fadeUp} className={s.sectionHead}>
          <span className={s.eyebrow}>Pricing</span>
          <h2>Simple, per-seat pricing.</h2>
          <p>Every plan includes unlimited companies, contacts and activities.</p>
        </motion.div>
        <PricingCards onSelect={(p) => nav(`/signup?plan=${p}`)} />
      </section>

      {/* ── FAQ ─────────────────────────── */}
      <section id="faq" className={cx(s.section, s.faqSection)}>
        <motion.div {...fadeUp} className={s.sectionHead}>
          <span className={s.eyebrow}>FAQ</span>
          <h2>Questions, answered.</h2>
        </motion.div>
        <div className={s.faq}>
          {FAQ.map((f, i) => (
            <div key={f.q} className={s.faqItem}>
              <button className={s.faqQ} onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i}>
                {f.q}
                <motion.span animate={{ rotate: faq === i ? 180 : 0 }}>
                  <ChevronDown size={18} />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {faq === i && (
                  <motion.p className={s.faqA} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                    {f.a}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ─────────────────────────── */}
      <section className={s.cta}>
        <motion.div {...fadeUp} className={s.ctaInner}>
          <ShieldCheck size={28} />
          <h2>Give your team a calmer, faster sales day.</h2>
          <p>Enroll your company in minutes. Invite your salespeople. Start selling.</p>
          <div className={s.heroCta}>
            <ButtonLink to="/signup" size="lg" variant="secondary" iconRight={<ArrowRight size={18} />}>
              Start free trial
            </ButtonLink>
            <Button size="lg" variant="ghost" className={s.ctaGhost} onClick={demo}>
              Try the demo
            </Button>
          </div>
        </motion.div>
      </section>

    </main>
  );
}
