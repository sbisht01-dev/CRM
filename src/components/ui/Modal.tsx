import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { cx } from '@/lib/format';
import s from './Modal.module.css';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  /** Hide the default header (e.g. for the command palette). */
  bare?: boolean;
  /** Pin to top instead of centring (command palette). */
  top?: boolean;
}

/** Centered dialog on desktop, bottom sheet on mobile. */
export function Modal({ open, onClose, title, subtitle, footer, size = 'md', children, bare, top }: ModalProps) {
  const isMobile = useIsMobile();
  const panel = useRef<HTMLDivElement>(null);

  // Keep the latest onClose without re-running the open effect (which would steal focus on every keystroke).
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      const first = panel.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close])');
      first?.focus();
    });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);

  const sheet = isMobile && !top;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cx(s.root, sheet && s.rootSheet, top && s.rootTop)}>
          <motion.div
            className={s.overlay}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            className={cx(s.panel, s[size], sheet && s.sheet)}
            initial={sheet ? { y: '100%' } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={sheet ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={sheet ? { y: '100%' } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.38 }}
            drag={sheet ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            {sheet && <div className={s.grabber} aria-hidden />}
            {!bare && (
              <header className={s.header}>
                <div className={s.headText}>
                  {title && <h2 className={s.title}>{title}</h2>}
                  {subtitle && <p className={s.subtitle}>{subtitle}</p>}
                </div>
                <button data-close className={s.close} onClick={onClose} aria-label="Close">
                  <X size={20} />
                </button>
              </header>
            )}
            <div className={cx(s.body, bare && s.bodyBare)}>{children}</div>
            {footer && <footer className={s.footer}>{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
