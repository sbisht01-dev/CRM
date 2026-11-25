import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Segmented } from '@/components/ui';
import { ActionListCard, type ActionListItem } from './ActionListCard';
import s from './QueueCard.module.css';

export interface Queue {
  id: string;
  /** Short tab label */
  label: string;
  title: string;
  subtitle: string;
  emptyText: string;
  items: ActionListItem[];
}

const STORAGE_KEY = 'tfrenzy.myday.queue';
const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/**
 * Several work queues in one card — tabs on top, the Figma list component
 * underneath. Swipe left/right on touch to move between queues.
 */
export function QueueCard({ queues }: { queues: Queue[] }) {
  const initial = queues.find((q) => q.id === read()) ?? queues.find((q) => q.items.length) ?? queues[0];
  const [active, setActive] = useState(initial.id);
  const [dir, setDir] = useState(1);
  const idx = Math.max(0, queues.findIndex((q) => q.id === active));
  const q = queues[idx];

  const go = (id: string) => {
    const next = queues.findIndex((x) => x.id === id);
    if (next === idx) return;
    setDir(next > idx ? 1 : -1);
    setActive(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* per-viewer convenience only */
    }
  };

  return (
    <section className={s.card}>
      <Segmented
        id="queue-tabs"
        stretch
        value={q.id}
        onChange={go}
        items={queues.map((x) => ({ value: x.id, label: x.label, count: x.items.length || undefined }))}
        className={s.tabs}
      />
      <div className={s.body}>
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={q.id}
            custom={dir}
            initial={{ opacity: 0, x: 24 * dir }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 * dir }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            dragDirectionLock
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 && idx < queues.length - 1) go(queues[idx + 1].id);
              if (info.offset.x > 60 && idx > 0) go(queues[idx - 1].id);
            }}
            className={s.pane}
          >
            <ActionListCard flat title={q.title} subtitle={q.subtitle} items={q.items} emptyText={q.emptyText} limit={4} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className={s.dots} aria-hidden>
        {queues.map((x) => (
          <span key={x.id} className={x.id === q.id ? s.dotOn : s.dot} />
        ))}
      </div>
    </section>
  );
}
