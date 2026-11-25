import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cx } from '@/lib/format';
import { EmptyState, Modal } from '@/components/ui';
import s from './ActionListCard.module.css';

export interface ActionListItem {
  id: string;
  primary: ReactNode;
  secondary?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
}

interface Props {
  title: string;
  subtitle: string;
  items: ActionListItem[];
  emptyText: string;
  /** How many rows to show before "View more". */
  limit?: number;
  onViewAll?: () => void;
  className?: string;
  headerAction?: ReactNode;
  /** Render without its own card chrome (used inside QueueCard). */
  flat?: boolean;
}

/** One list of action rows. `onAction` fires after any row or trailing-action click (used to close the popup). */
function Rows({ items, onAction }: { items: ActionListItem[]; onAction?: () => void }) {
  return (
    <ul className={s.list}>
      <AnimatePresence initial={false}>
        {items.map((it, i) => {
          const click = it.onClick && (() => (onAction?.(), it.onClick!()));
          return (
            <motion.li
              key={it.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 6) * 0.03 } }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
            >
              <div
                className={cx(s.row, click && s.clickable)}
                onClick={click}
                role={click ? 'button' : undefined}
                tabIndex={click ? 0 : undefined}
                onKeyDown={(e) => click && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click())}
              >
                <div className={s.text}>
                  <p className={cx(s.primary, 'truncate')}>{it.primary}</p>
                  {it.secondary && <p className={cx(s.secondary, 'truncate')}>{it.secondary}</p>}
                </div>
                {it.trailing && (
                  <div
                    className={s.trailing}
                    onClick={(e) => {
                      e.stopPropagation();
                      if ((e.target as HTMLElement).closest('a, button')) onAction?.();
                    }}
                  >
                    {it.trailing}
                  </div>
                )}
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

/**
 * The Follow-ups / Contact Discovery / Company Research / Opportunities
 * card family from the Figma components — with built-in empty state.
 * "View more" opens the full list in a popup.
 */
export function ActionListCard({ title, subtitle, items, emptyText, limit = 4, onViewAll, className, headerAction, flat }: Props) {
  const [popup, setPopup] = useState(false);
  const hasMore = items.length > limit;
  const close = () => setPopup(false);

  return (
    <section className={cx(s.card, flat && s.flat, className)}>
      <header className={s.header}>
        <div className={s.headText}>
          <h3 className={s.title}>
            {title}
            {items.length > 0 && <span className={s.count}>{items.length}</span>}
          </h3>
          <p className={s.subtitle}>{subtitle}</p>
        </div>
        {headerAction}
      </header>

      {items.length === 0 ? <EmptyState compact title={emptyText} /> : <Rows items={items.slice(0, limit)} />}

      {(hasMore || onViewAll) && items.length > 0 && (
        <div className={s.more}>
          {hasMore ? (
            <button className="link" onClick={() => setPopup(true)}>
              View more ({items.length - limit})
            </button>
          ) : (
            <button className="link" onClick={onViewAll}>
              View all
            </button>
          )}
        </div>
      )}

      <Modal
        open={popup && items.length > 0}
        onClose={close}
        size="sm"
        title={
          <span className={s.title}>
            {title}
            <span className={s.count}>{items.length}</span>
          </span>
        }
        subtitle={subtitle}
      >
        <Rows items={items} onAction={close} />
      </Modal>
    </section>
  );
}
