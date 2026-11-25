import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUi } from '@/store/UiStore';
import s from './Toaster.module.css';

const ICON = { success: CheckCircle2, info: Info, error: XCircle };

export function Toaster() {
  const { toasts, dismiss } = useUi();
  return (
    <div className={s.root} aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICON[t.tone ?? 'success'];
          return (
            <motion.div
              key={t.id}
              layout
              className={s.toast}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
            >
              <Icon size={18} className={s[t.tone ?? 'success']} />
              <div className={s.text}>
                <p className={s.title}>{t.title}</p>
                {t.description && <p className={s.desc}>{t.description}</p>}
              </div>
              {t.action && (
                <button
                  className={s.action}
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button className={s.close} aria-label="Dismiss" onClick={() => dismiss(t.id)}>
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
