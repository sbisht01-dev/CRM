export const DAY = 86_400_000;

export const startOfDay = (d: Date | string = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const isSameDay = (a: Date | string, b: Date | string) => startOfDay(a).getTime() === startOfDay(b).getTime();

export const daysBetween = (a: Date | string, b: Date | string) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);

/** ISO string for a date offset by `days` (and optional hour/min) from today. */
export const fromToday = (days: number, hour = 10, min = 0) => {
  const d = startOfDay();
  d.setDate(d.getDate() + days);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
};

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(iso).toLocaleDateString('en-IN', opts);

export const fmtLongDate = (d: Date = new Date()) =>
  d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** "Today", "Tomorrow", "Yesterday", "in 3 days", "2 days ago", or a date. */
export const relDay = (iso: string) => {
  const n = daysBetween(new Date(), iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0 && n > -14) return `${-n} days ago`;
  if (n > 0 && n < 7) return `in ${n} days`;
  return fmtDate(iso);
};

/** Indian-grouped rupee value: ₹10,00,000 */
export const inr = (v?: number) =>
  v == null ? '—' : '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 0 });

/** Compact rupee: ₹12.5L, ₹1.2Cr */
export const inrCompact = (v?: number) => {
  if (v == null) return '—';
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${+(v / 1e3).toFixed(1)}K`;
  return `₹${v}`;
};

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Accepts "meet.google.com/abc" or a full http(s) URL; returns a safe absolute URL, or undefined if it isn't one. */
export const toWebUrl = (raw: string) => {
  const v = raw.trim();
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.hostname.includes('.') && !u.username ? u.href : undefined;
  } catch {
    return undefined;
  }
};

export const pluralize = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
