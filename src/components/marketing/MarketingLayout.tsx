import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu as MenuIcon, X } from 'lucide-react';
import { ButtonLink } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';
import { cx } from '@/lib/format';
import s from './Marketing.module.css';

const LINKS = [
  { to: '/#product', label: 'Product' },
  { to: '/#how', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/#faq', label: 'FAQ' },
];

export function MarketingLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    setOpen(false);
    if (loc.hash) document.querySelector(loc.hash)?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0 });
  }, [loc]);

  return (
    <div className={s.site}>
      <header className={cx(s.nav, scrolled && s.navScrolled)}>
        <div className={s.navInner}>
          <Logo />
          <nav className={s.navLinks}>
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={s.navLink}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className={s.navCta}>
            <Link to="/login" className={s.navLink}>
              Log in
            </Link>
            <ButtonLink to="/signup" size="sm">
              Start free trial
            </ButtonLink>
          </div>
          <button className={s.burger} aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav className={s.mobileMenu} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              {LINKS.map((l) => (
                <Link key={l.to} to={l.to}>
                  {l.label}
                </Link>
              ))}
              <Link to="/login">Log in</Link>
              <ButtonLink to="/signup" block>
                Start free trial
              </ButtonLink>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <Outlet />
      <footer className={s.footer}>
        <div className={s.footerInner}>
          <div>
            <Logo />
            <p className={s.footerTag}>The sales workbench for industrial solution teams.</p>
          </div>
          <div className={s.footerCols}>
            <div>
              <p>Product</p>
              <Link to="/#product">Features</Link>
              <Link to="/pricing">Pricing</Link>
              <Link to="/login">Live demo</Link>
            </div>
            <div>
              <p>Company</p>
              <a href="#">About</a>
              <a href="#">Security</a>
              <a href="#">Contact</a>
            </div>
            <div>
              <p>Legal</p>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
              <a href="#">DPDP compliance</a>
            </div>
          </div>
        </div>
        <p className={s.copy}>© {new Date().getFullYear()} TFrenzy Technologies. All rights reserved.</p>
      </footer>
    </div>
  );
}
