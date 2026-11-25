import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, FileSearch, Mail, Phone, UserPlus, Users } from 'lucide-react';
import { PIPELINE, isOpen } from '@/lib/pipeline';
import { DAY, daysBetween, fmtDate, inrCompact, startOfDay } from '@/lib/format';
import { Avatar, Card, CardHeader, PageHeader, Segmented, Stat } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';
import s from './Reports.module.css';

type Range = '7' | '14' | '30';

export default function Reports() {
  const { state, me, can, views } = useCrm();
  const team_ = can('reports.team');
  const [range, setRange] = useState<Range>('14');
  const [scope, setScope] = useState<'me' | 'team'>(team_ ? 'team' : 'me');
  const [hover, setHover] = useState<number | null>(null);
  const n = Number(range);

  const inRange = (iso: string) => daysBetween(iso, new Date()) < n;
  const acts = state.activities.filter((a) => inRange(a.at) && (scope === 'team' || a.userId === me?.id));
  const count = (t: string) => acts.filter((a) => a.type === t).length;
  const contactsAdded = state.contacts.filter((c) => inRange(c.createdAt)).length;

  // Daily series
  const series = useMemo(() => {
    const start = startOfDay().getTime() - (n - 1) * DAY;
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(start + i * DAY);
      return { d, v: acts.filter((a) => daysBetween(d, a.at) === 0).length };
    });
  }, [acts, n]);
  const max = Math.max(4, ...series.map((x) => x.v));

  // Funnel — derived from recorded work
  const funnel = [
    { label: 'Companies', v: views.length },
    { label: 'Research complete', v: views.filter((v) => v.research === 'complete').length },
    { label: 'Contacts found', v: views.filter((v) => v.contacts.length > 0).length },
    { label: 'Outreach started', v: views.filter((v) => v.engagement !== 'not_contacted').length },
    { label: 'Interested', v: views.filter((v) => v.engagement === 'interested').length },
    { label: 'Opportunity', v: views.filter((v) => v.opportunities.length > 0).length },
  ];

  const sum = (list: typeof state.opportunities) => list.reduce((a, o) => a + o.value, 0);
  const byStage = PIPELINE.map((st) => {
    const list = state.opportunities.filter((o) => o.stage === st.id);
    return {
      ...st,
      value: sum(list),
      n: list.length,
      rows: st.states.map((x) => {
        const sub = list.filter((o) => o.state === x.id);
        return { ...x, value: sum(sub), n: sub.length };
      }),
    };
  });
  const stageMax = Math.max(1, ...byStage.map((x) => x.value));

  const team = state.users
    .filter((u) => u.status !== 'invited' && (team_ || u.id === me?.id))
    .map((u) => {
      const a = state.activities.filter((x) => x.userId === u.id && inRange(x.at));
      return {
        u,
        calls: a.filter((x) => x.type === 'call').length,
        emails: a.filter((x) => x.type === 'email').length,
        meetings: a.filter((x) => x.type === 'meeting').length,
        research: a.filter((x) => x.type === 'research').length,
        pipeline: state.opportunities.filter((o) => o.ownerId === u.id && isOpen(o)).reduce((s2, o) => s2 + o.value, 0),
        overdue: state.tasks.filter((t) => t.ownerId === u.id && !t.done && startOfDay(t.due) < startOfDay()).length,
      };
    })
    .sort((a, b) => b.calls + b.emails + b.meetings - (a.calls + a.emails + a.meetings));

  // chart geometry
  const W = 640;
  const H = 200;
  const pad = { l: 28, r: 8, t: 12, b: 24 };
  const bw = (W - pad.l - pad.r) / n;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, Math.round(max / 2), max];

  return (
    <div className={s.page}>
      <PageHeader
        title="Reports"
        subtitle="Activity and performance — built automatically from logged work. No end-of-day forms."
        actions={
          <div className={s.filters}>
            {team_ && <Segmented id="r-scope" value={scope} onChange={setScope} items={[{ value: 'me', label: 'Me' }, { value: 'team', label: 'Team' }]} />}
            <Segmented id="r-range" value={range} onChange={setRange} items={[{ value: '7', label: '7d' }, { value: '14', label: '14d' }, { value: '30', label: '30d' }]} />
          </div>
        }
      />

      <div className={s.kpis}>
        <Stat label="Calls" value={count('call')} icon={<Phone />} tone="green" />
        <Stat label="Emails" value={count('email')} icon={<Mail />} tone="blue" />
        <Stat label="Meetings" value={count('meeting')} icon={<Users />} tone="yellow" />
        <Stat label="Research done" value={count('research')} icon={<FileSearch />} tone="brand" />
        <Stat label="Contacts added" value={contactsAdded} icon={<UserPlus />} tone="neutral" />
        <Stat label="Companies" value={state.companies.filter((c) => inRange(c.createdAt)).length} icon={<Building2 />} tone="neutral" hint="new" />
      </div>

      <div className={s.row}>
        <Card className={s.wide}>
          <CardHeader title="Activities per day" subtitle={`${acts.length} logged in the last ${n} days`} />
          <div className={s.chartWrap}>
            <svg viewBox={`0 0 ${W} ${H}`} className={s.chart} role="img" aria-label={`Activities per day, last ${n} days`} onMouseLeave={() => setHover(null)}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className={s.grid} />
                  <text x={pad.l - 8} y={y(t) + 4} className={s.tick} textAnchor="end">
                    {t}
                  </text>
                </g>
              ))}
              {series.map((p, i) => {
                const x = pad.l + i * bw;
                const h = Math.max(6, H - pad.b - y(p.v));
                const barW = Math.max(4, bw - 4);
                return (
                  <g key={i} onMouseEnter={() => setHover(i)}>
                    <rect x={x} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
                    {p.v > 0 && (
                      <motion.path
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        d={`M${x + 2},${H - pad.b} v${-(h - 4)} q0,-4 4,-4 h${barW - 8} q4,0 4,4 v${h - 4} z`}
                        className={hover === i ? s.barActive : s.bar}
                      />
                    )}
                    {(i % Math.ceil(n / 7) === 0 || i === n - 1) && (
                      <text x={x + bw / 2} y={H - 6} textAnchor="middle" className={s.tick}>
                        {fmtDate(p.d.toISOString())}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {hover != null && (
              <div className={s.tooltip} style={{ left: `${((pad.l + hover * bw + bw / 2) / W) * 100}%` }}>
                <strong>{series[hover].v}</strong> activities
                <span>{series[hover].d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Account funnel" subtitle="Derived from recorded work" />
          <ul className={s.funnel}>
            {funnel.map((f, i) => (
              <li key={f.label}>
                <div className={s.funnelLabel}>
                  <span>{f.label}</span>
                  <strong>{f.v}</strong>
                </div>
                <div className={s.track}>
                  <motion.div className={s.fill} initial={{ width: 0 }} animate={{ width: `${(f.v / Math.max(1, funnel[0].v)) * 100}%` }} transition={{ delay: i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className={s.row}>
        <Card className={s.wide}>
          <CardHeader title={team_ ? 'Team performance' : 'Your performance'} subtitle={`Last ${n} days`} />
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Salesperson</th>
                  <th>Calls</th>
                  <th>Emails</th>
                  <th>Meetings</th>
                  <th>Research</th>
                  <th>Open pipeline</th>
                  <th>Overdue</th>
                </tr>
              </thead>
              <tbody>
                {team.map((r) => (
                  <tr key={r.u.id} className={r.u.id === me?.id ? s.meRow : undefined}>
                    <td>
                      <span className={s.person}>
                        <Avatar name={r.u.name} size={28} />
                        <span>
                          {r.u.name}
                          {r.u.id === me?.id && <span className={s.you}>You</span>}
                        </span>
                      </span>
                    </td>
                    <td>{r.calls}</td>
                    <td>{r.emails}</td>
                    <td>{r.meetings}</td>
                    <td>{r.research}</td>
                    <td>{inrCompact(r.pipeline)}</td>
                    <td className={r.overdue ? s.bad : undefined}>{r.overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Pipeline by stage" subtitle="Stage → state, by estimated value" />
          <ul className={s.funnel}>
            {byStage.map((st, i) => (
              <li key={st.id}>
                <div className={s.funnelLabel}>
                  <span>
                    {st.label} <span className="caption">· {st.n}</span>
                  </span>
                  <strong>{inrCompact(st.value)}</strong>
                </div>
                <div className={s.track}>
                  <motion.div
                    className={st.id === 'disqualified' || st.id === 'on_hold' ? s.fillMuted : s.fill}
                    initial={{ width: 0 }}
                    animate={{ width: `${(st.value / stageMax) * 100}%` }}
                    transition={{ delay: i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                {st.rows.length > 0 && (
                  <ul className={s.subStates}>
                    {st.rows.map((x) => (
                      <li key={x.id}>
                        <span>{x.label}</span>
                        <span className="caption">
                          {x.n} · {inrCompact(x.value)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
