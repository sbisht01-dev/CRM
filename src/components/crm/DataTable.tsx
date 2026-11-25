import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { cx } from '@/lib/format';
import { Checkbox, EmptyState } from '@/components/ui';
import { useIsMobile } from '@/hooks/useMediaQuery';
import s from './DataTable.module.css';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Return a comparable value to enable sorting on this column. */
  sort?: (row: T) => string | number;
  width?: string;
  align?: 'left' | 'right' | 'center';
  /** Hide this column below the given viewport width (e.g. tablet). */
  hideBelow?: 'lg' | 'xl' | 'xxl';
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  mobileCard: (row: T) => ReactNode;
  selectable?: boolean;
  selected?: Set<string>;
  onSelect?: (ids: Set<string>) => void;
  empty?: ReactNode;
  pageSize?: number;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  mobileCard,
  selectable,
  selected = new Set(),
  onSelect,
  empty,
  pageSize = 25,
}: Props<T>) {
  const isMobile = useIsMobile();
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [limit, setLimit] = useState(pageSize);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    return [...rows].sort((a, b) => {
      const x = col.sort!(a);
      const y = col.sort!(b);
      return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
    });
  }, [rows, sort, columns]);

  const visible = sorted.slice(0, limit);
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(rowKey(r)));

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    onSelect?.(next);
  };

  if (!rows.length) return <>{empty ?? <EmptyState title="Nothing to show" />}</>;

  const more = sorted.length > limit && (
    <div className={s.more}>
      <button className="link" onClick={() => setLimit((l) => l + pageSize)}>
        Show {Math.min(pageSize, sorted.length - limit)} more
      </button>
    </div>
  );

  if (isMobile)
    return (
      <div className={s.cards}>
        <AnimatePresence initial={false}>
          {visible.map((r, i) => (
            <motion.div
              key={rowKey(r)}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.025 } }}
              exit={{ opacity: 0 }}
              className={cx(s.card, onRowClick && s.clickable)}
              onClick={() => onRowClick?.(r)}
            >
              {mobileCard(r)}
            </motion.div>
          ))}
        </AnimatePresence>
        {more}
      </div>
    );

  return (
    <div className={s.scroller}>
      <table className={s.table}>
        <thead>
          <tr>
            {selectable && (
              <th className={s.check}>
                <Checkbox
                  checked={allSelected}
                  label="Select all"
                  onChange={(v) => onSelect?.(v ? new Set(rows.map(rowKey)) : new Set())}
                />
              </th>
            )}
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  style={{ width: c.width, textAlign: c.align }}
                  className={cx(c.hideBelow && s[`hide_${c.hideBelow}`])}
                  aria-sort={active ? (sort!.dir === 1 ? 'ascending' : 'descending') : undefined}
                >
                  {c.sort ? (
                    <button
                      className={cx(s.sortBtn, active && s.sortActive)}
                      onClick={() => setSort(active ? (sort!.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 })}
                    >
                      {c.header}
                      {active ? sort!.dir === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} /> : <ChevronsUpDown size={13} className={s.sortIdle} />}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          <AnimatePresence initial={false}>
            {visible.map((r, i) => {
              const id = rowKey(r);
              return (
                <motion.tr
                  key={id}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: Math.min(i, 12) * 0.015 } }}
                  exit={{ opacity: 0 }}
                  className={cx(onRowClick && s.clickable, selected.has(id) && s.selectedRow)}
                  onClick={() => onRowClick?.(r)}
                >
                  {selectable && (
                    <td className={s.check} onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.has(id)} label="Select row" onChange={() => toggle(id)} />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} style={{ textAlign: c.align }} className={cx(c.hideBelow && s[`hide_${c.hideBelow}`])}>
                      {c.render(r)}
                    </td>
                  ))}
                </motion.tr>
              );
            })}
          </AnimatePresence>
        </tbody>
      </table>
      {more}
    </div>
  );
}
