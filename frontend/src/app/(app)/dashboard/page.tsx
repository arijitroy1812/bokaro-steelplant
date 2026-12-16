'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BarChart3, Building2, CheckCircle2, ClipboardList, Clock, FileText, Gauge, Hourglass, PlusCircle, Wrench, XCircle, Zap } from 'lucide-react';
import { Alert, Empty, Spinner, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { cn, fmtDate, timeAgo } from '@/lib/utils';

/* Shailja palette (same as the login screen) */
const C = { navy: '#153B66', royal: '#2474C6', deep: '#0B2850', orange: '#F39A24', mist: '#EAF3FC', green: '#218653', red: '#D93636' };
const LINE = [C.royal, C.orange, C.green, C.navy, '#7FB2E5', '#F7C47A', '#6FBF97', C.deep];
const TONE: Record<string, string> = { navy: C.navy, royal: C.royal, green: C.green, orange: C.orange, red: C.red };

function Tile({ tone, icon: Icon, label, value, note, noteTone }: { tone: keyof typeof TONE; icon: any; label: string; value: React.ReactNode; note?: string; noteTone?: 'good' | 'warn' | 'bad' }) {
  const color = TONE[tone];
  const noteColor = noteTone === 'warn' ? C.orange : noteTone === 'bad' ? C.red : noteTone === 'good' ? C.green : '#64748b';
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#153B66]/5 bg-white p-5 shadow-[0_6px_20px_-10px_rgba(21,59,102,.35)] transition-shadow duration-200 hover:shadow-[0_10px_28px_-10px_rgba(21,59,102,.45)]">
      <Icon className="absolute -bottom-4 -right-3 h-24 w-24 opacity-[.07]" style={{ color }} aria-hidden />
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-md" style={{ background: color }}><Icon className="h-7 w-7" /></span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#153B66]">{label}</p>
          <p className="text-3xl font-extrabold leading-tight text-[#0B2850]">{value}</p>
          {note && <p className="truncate text-xs font-medium" style={{ color: noteColor }}>{note}</p>}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, children, action }: { icon: any; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-lg font-bold text-[#153B66]">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3FC] text-[#2474C6]"><Icon className="h-[18px] w-[18px]" /></span>{children}
      </h2>
      {action}
    </div>
  );
}

const Panel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <section className={cn('rounded-2xl border border-[#153B66]/5 bg-white p-5 shadow-[0_6px_20px_-10px_rgba(21,59,102,.3)]', className)}>{children}</section>
);
const ViewAll = ({ href }: { href: string }) => <Link href={href} className="text-sm font-semibold text-[#2474C6] hover:underline">View All →</Link>;

const stColor = (s: string) => (s === 'ACTIVE' ? C.green : s === 'MAINTENANCE' ? C.orange : C.red);
const stLabel = (s: string) => (s === 'ACTIVE' ? 'Online' : s === 'MAINTENANCE' ? 'Maintenance' : 'Offline');
const eqColor = (k: string) => (/OPERATIONAL|ACTIVE|RUNNING/i.test(k) ? C.green : /MAINT|STANDBY|WARN/i.test(k) ? C.orange : /FAULT|BREAK|DOWN|OFF|INACTIVE/i.test(k) ? C.red : C.royal);
const pretty = (s: string) => s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export default function Dashboard() {
  const { user, selectedPlant, can } = useApp();
  const { data: d, loading, error } = useApi<any>('/dashboard');
  const [range, setRange] = useState<7 | 30 | 'month'>(7);
  if (loading) return <div className="flex justify-center py-20"><Spinner className="!h-8 !w-8" /></div>;
  if (error || !d) return <Alert>{error || 'Could not load dashboard'}</Alert>;

  const k = d.kpis;
  const cards = selectedPlant ? d.plantCards.filter((p: any) => String(p.id) === selectedPlant) : d.plantCards;
  const names: string[] = cards.map((c: any) => c.name);
  const days = range === 'month' ? new Date().getDate() : range;
  const rows = d.trend.rows.slice(-days);
  const reviewer = can('approval.review');
  const isOperator = !!d.operator && !reviewer;
  const online = k.plants ? Math.round((k.activePlants / k.plants) * 1000) / 10 : 0;
  const status = [
    { name: 'Online', value: d.plantStatus.ACTIVE, c: C.green },
    { name: 'Maintenance', value: d.plantStatus.MAINTENANCE, c: C.orange },
    { name: 'Offline', value: d.plantStatus.INACTIVE, c: C.red },
  ];
  const thisMonth = d.monthly[d.monthly.length - 1];
  const monthKey = ['month', 'label', 'name', 'date'].find((x) => d.monthly[0] && x in d.monthly[0]);
  const eq = Object.entries(d.equipmentStatus || {}) as [string, number][];
  const eqTotal = eq.reduce((a, [, v]) => a + (Number(v) || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#153B66]">Dashboard</h1>
          <p className="text-sm text-slate-500">Welcome back, {user?.fullName}</p>
        </div>
        {can('logbook.create') && <Link href="/logbook/new" className="btn-primary"><PlusCircle className="h-4 w-4" /> Create logbook</Link>}
      </div>

      {/* KPI cards */}
      {isOperator ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Tile tone="royal" icon={Clock} label="Current shift" value={d.operator.currentShift?.name || 'None'} note={d.operator.currentShift ? `${d.operator.currentShift.startTime} – ${d.operator.currentShift.endTime}` : 'No active shift now'} />
          <Tile tone="green" icon={ClipboardList} label="Today's entries" value={d.operator.todayEntries} note={d.operator.assignedPlants.map((p: any) => p.name).join(', ') || 'No plant assigned'} />
          <Tile tone="navy" icon={FileText} label="Drafts" value={d.operator.drafts} note={`${d.operator.submitted} awaiting approval`} />
          <Tile tone={d.operator.rejected ? 'red' : 'orange'} icon={XCircle} label="Need correction" value={d.operator.rejected} note={`${d.operator.approved} approved`} noteTone={d.operator.rejected ? 'bad' : undefined} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Tile tone="royal" icon={Building2} label="Total Plants" value={k.plants} note={`${k.activePlants} active`} noteTone="good" />
          <Tile tone="green" icon={ClipboardList} label="Total Logbook Entries" value={k.totalEntries} note={`${thisMonth?.entries ?? 0} this month · ${k.todayEntries} today`} noteTone="good" />
          <Tile tone="orange" icon={Hourglass} label="Pending Approvals" value={k.pending} note={k.pending ? 'Requires action' : 'All reviewed'} noteTone={k.pending ? 'warn' : 'good'} />
          <Tile tone="navy" icon={Gauge} label="Plants Online" value={`${online}%`} note={`${k.approved} approved · ${k.rejected} rejected`} />
        </div>
      )}

      {/* Performance + plant overview */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionTitle icon={BarChart3} action={
            <div role="tablist" aria-label="Range" className="flex rounded-full bg-[#EAF3FC] p-1 text-sm font-semibold">
              {([[7, '7 Days'], [30, '30 Days'], ['month', 'This Month']] as const).map(([v, t]) => (
                <button key={v} role="tab" aria-selected={range === v} onClick={() => setRange(v as any)}
                  className={cn('rounded-full px-3 py-1 transition-colors', range === v ? 'bg-[#2474C6] text-white shadow' : 'text-[#153B66] hover:bg-white/70')}>{t}</button>
              ))}
            </div>
          }>Chiller Performance</SectionTitle>
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={rows} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbe6f3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} fontSize={11} tickLine={false} stroke="#64748b" />
                <YAxis allowDecimals={false} fontSize={11} tickLine={false} axisLine={false} stroke="#64748b" />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #EAF3FC' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                {names.map((n, i) => <Line key={n} type="monotone" dataKey={n} stroke={LINE[i % LINE.length]} strokeWidth={2.5} dot={{ r: 2.5 }} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <SectionTitle icon={Building2} action={can('plant.view') ? <ViewAll href="/plants" /> : undefined}>Plant Overview</SectionTitle>
          {cards.length === 0 ? <Empty text="No plants available." /> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
              {cards.map((p: any) => (
                <Link key={p.id} href={`/plants/${p.id}`} title={`${p.todayEntries} entries today · ${p.pending} pending · updated ${timeAgo(p.lastUpdated)}`}
                  className="rounded-xl border border-[#2474C6]/10 bg-[#EAF3FC]/60 p-3 text-center transition duration-200 hover:-translate-y-0.5 hover:border-[#2474C6]/40 hover:bg-white hover:shadow-md">
                  <Building2 className="mx-auto h-7 w-7 text-[#2474C6]" />
                  <p className="mt-1 text-sm font-bold text-[#153B66]">{p.name}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `${stColor(p.status)}1A`, color: stColor(p.status) }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: stColor(p.status) }} />{stLabel(p.status)}
                  </p>
                  {p.pending > 0 && <p className="mt-1 text-[11px] font-semibold text-[#F39A24]">{p.pending} pending</p>}
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Activities, approvals, status */}
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Panel>
          <SectionTitle icon={Zap}>Recent Activities</SectionTitle>
          {d.recentActivities.length === 0 ? <Empty /> : (
            <ul className="divide-y divide-[#EAF3FC]">
              {d.recentActivities.slice(0, 6).map((a: any) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <span className="flex min-w-0 items-start gap-2.5 capitalize text-[#153B66]"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2474C6]" />{a.text}</span>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionTitle icon={CheckCircle2} action={<ViewAll href={reviewer ? '/approvals?status=SUBMITTED' : '/logbook?view=mine'} />}>{reviewer ? 'Pending Approvals' : 'Recent Entries'}</SectionTitle>
          {reviewer ? (
            d.pendingApprovals.length === 0 ? <Empty text="Nothing waiting for review." /> : (
              <div className="overflow-x-auto rounded-xl border border-[#EAF3FC]"><table className="min-w-full text-sm">
                <thead className="bg-[#EAF3FC] text-left text-xs text-[#153B66]"><tr><th className="px-3 py-2 font-semibold">Plant</th><th className="px-3 py-2 font-semibold">Equipment</th><th className="px-3 py-2 font-semibold">By</th><th /></tr></thead>
                <tbody className="divide-y divide-[#EAF3FC] text-[#153B66]">
                  {d.pendingApprovals.slice(0, 5).map((p: any) => (
                    <tr key={p.id}><td className="px-3 py-2">{p.plant.name}</td><td className="px-3 py-2">{p.equipment.name}</td><td className="px-3 py-2">{p.operator.fullName}</td>
                      <td className="px-3 py-2 text-right"><Link href={`/logbook/${p.id}`} className="inline-block rounded-lg bg-[#2474C6] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#153B66]">Review</Link></td></tr>
                  ))}
                </tbody></table></div>
            )
          ) : (
            d.recentEntries.length === 0 ? <Empty text="No entries yet." /> : (
              <ul className="divide-y divide-[#EAF3FC]">{d.recentEntries.slice(0, 5).map((p: any) => (
                <li key={p.id}><Link href={`/logbook/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-[#EAF3FC]/50"><span className="min-w-0"><span className="block truncate font-semibold text-[#153B66]">{p.equipment.name}</span><span className="text-xs text-slate-500">{p.shift.name} · {fmtDate(p.logDate)}</span></span><StatusBadge status={p.status} /></Link></li>
              ))}</ul>
            )
          )}
        </Panel>

        <Panel className="lg:col-span-2 xl:col-span-1">
          <SectionTitle icon={Activity}>System Status</SectionTitle>
          {k.plants === 0 ? <Empty text="No plants yet." /> : (
            <div className="flex items-center gap-4">
              <div className="relative h-40 w-40 shrink-0">
                <ResponsiveContainer><PieChart><Pie data={status} dataKey="value" innerRadius={50} outerRadius={72} paddingAngle={2} stroke="none">{status.map((s) => <Cell key={s.name} fill={s.c} />)}</Pie></PieChart></ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-xl font-extrabold text-[#0B2850]">{online}%</span><span className="text-[11px] text-slate-500">Online</span></div>
              </div>
              <ul className="flex-1 space-y-2 text-sm text-[#153B66]">{status.map((s) => <li key={s.name} className="flex items-center justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.c }} />{s.name}</span><b>{s.value}</b></li>)}</ul>
            </div>
          )}
          {!isOperator && k.equipment > 0 && <p className="mt-3 rounded-lg bg-[#218653]/10 px-3 py-2 text-xs font-medium text-[#218653]">{d.equipmentStatus.OPERATIONAL} of {k.equipment} equipment operational</p>}
        </Panel>
      </div>

      {/* Equipment monitoring + monthly performance */}
      {!isOperator && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <SectionTitle icon={Wrench}>Equipment Monitoring</SectionTitle>
            {eqTotal === 0 ? <Empty text="No equipment yet." /> : (
              <ul className="space-y-3.5">
                {eq.map(([key, val]) => (
                  <li key={key}>
                    <div className="mb-1 flex justify-between text-sm font-medium text-[#153B66]"><span>{pretty(key)}</span><span>{val} <span className="text-slate-400">/ {eqTotal}</span></span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#EAF3FC]"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${(Number(val) / eqTotal) * 100}%`, background: eqColor(key) }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <SectionTitle icon={BarChart3}>Monthly Performance</SectionTitle>
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={d.monthly} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dbe6f3" vertical={false} />
                  <XAxis dataKey={monthKey} fontSize={11} tickLine={false} stroke="#64748b" />
                  <YAxis allowDecimals={false} fontSize={11} tickLine={false} axisLine={false} stroke="#64748b" />
                  <Tooltip cursor={{ fill: '#EAF3FC' }} contentStyle={{ borderRadius: 12, border: '1px solid #EAF3FC' }} />
                  <Bar dataKey="entries" name="Entries" fill={C.royal} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}