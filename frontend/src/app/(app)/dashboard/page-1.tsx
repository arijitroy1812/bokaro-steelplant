'use client';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, CheckCircle2, ClipboardList, Clock, FileText, PlusCircle, Wrench, XCircle } from 'lucide-react';
import { Alert, Empty, PageHeader, Spinner, StatCard, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { fmtDate, timeAgo } from '@/lib/utils';

const COLORS = ['#2474C6', '#F39A24', '#218653', '#D93636', '#7C3AED', '#0891B2', '#64748B', '#153B66'];

export default function Dashboard() {
  const { user, selectedPlant, can } = useApp();
  const { data: d, loading, error } = useApi<any>('/dashboard');
  if (loading) return <div className="flex justify-center py-20"><Spinner className="!h-8 !w-8" /></div>;
  if (error || !d) return <Alert>{error || 'Could not load dashboard'}</Alert>;

  const k = d.kpis;
  const cards = selectedPlant ? d.plantCards.filter((p: any) => String(p.id) === selectedPlant) : d.plantCards;
  const plantNames: string[] = selectedPlant ? d.trend.plants.filter((n: string) => cards.some((c: any) => c.name === n)) : d.trend.plants;
  const isOperator = !!d.operator && !can('approval.review');
  const eqData = [{ name: 'Operational', value: d.equipmentStatus.OPERATIONAL, c: '#218653' }, { name: 'Maintenance', value: d.equipmentStatus.MAINTENANCE, c: '#F39A24' }, { name: 'Offline', value: d.equipmentStatus.OFFLINE, c: '#94A3B8' }];

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${user?.fullName}`} actions={can('logbook.create') && <Link href="/logbook/new" className="btn-primary"><PlusCircle className="h-4 w-4" /> Create logbook</Link>} />

      {d.operator && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Current shift" value={d.operator.currentShift?.name || 'None'} hint={d.operator.currentShift ? `${d.operator.currentShift.startTime}–${d.operator.currentShift.endTime}` : 'No active shift now'} tone="royal" icon={Clock} />
          <StatCard label="Today's entries" value={d.operator.todayEntries} hint={`${d.operator.assignedPlants.map((p: any) => p.name).join(', ') || 'No plant assigned'}`} tone="primary" icon={ClipboardList} />
          <StatCard label="Drafts" value={d.operator.drafts} hint="Not yet submitted" tone="accent" icon={FileText} />
          <StatCard label="Need correction" value={d.operator.rejected} hint={`${d.operator.submitted} awaiting approval`} tone="danger" icon={XCircle} />
        </div>
      )}

      {!isOperator && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Plants" value={`${k.activePlants} / ${k.plants}`} hint="Active / total" tone="primary" icon={Building2} />
          <StatCard label="Equipment" value={k.equipment} tone="royal" icon={Wrench} />
          <StatCard label="Total entries" value={k.totalEntries} hint={`${k.todayEntries} today`} tone="royal" icon={ClipboardList} />
          <StatCard label="Pending approvals" value={k.pending} tone="accent" icon={Clock} />
          <StatCard label="Approved" value={k.approved} tone="success" icon={CheckCircle2} />
          <StatCard label="Rejected" value={k.rejected} tone="danger" icon={XCircle} />
        </div>
      )}

      <section className="card mb-5 p-4">
        <h2 className="mb-3 font-semibold text-primary">Plant overview</h2>
        {cards.length === 0 ? <Empty text="No plants available to you." /> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((p: any) => (
              <Link key={p.id} href={`/plants/${p.id}`} className="rounded-lg border border-slate-200 p-3 transition-colors hover:border-royal">
                <div className="flex items-center justify-between"><p className="font-medium">{p.name}</p><StatusBadge status={p.status} /></div>
                <p className="mt-2 text-xs text-slate-500">Today: <b className="text-slate-800">{p.todayEntries}</b> entries · <b className="text-slate-800">{p.pending}</b> pending</p>
                <p className="mt-0.5 text-xs text-slate-400">Updated {timeAgo(p.lastUpdated)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <section className="card p-4 xl:col-span-2">
          <h2 className="mb-3 font-semibold text-primary">Daily entries — last 30 days</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={d.trend.rows}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Legend />
                {plantNames.map((n, i) => <Line key={n} type="monotone" dataKey={n} stroke={COLORS[i % COLORS.length]} dot={false} strokeWidth={2} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold text-primary">Equipment status</h2>
          <div className="h-64">
            {k.equipment === 0 ? <Empty text="No equipment configured yet." /> : (
              <ResponsiveContainer><PieChart><Pie data={eqData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>{eqData.map((e) => <Cell key={e.name} fill={e.c} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <section className="card mb-5 p-4">
        <h2 className="mb-3 font-semibold text-primary">Monthly comparison</h2>
        <div className="h-56">
          <ResponsiveContainer><BarChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="month" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Legend />
            <Bar dataKey="entries" name="Entries" fill="#2474C6" radius={[4, 4, 0, 0]} /><Bar dataKey="approved" name="Approved" fill="#218653" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {can('approval.review') && (
          <section className="card p-4 lg:col-span-2">
            <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-primary">Pending approvals</h2><Link href="/approvals?status=SUBMITTED" className="text-sm text-royal">View all</Link></div>
            {d.pendingApprovals.length === 0 ? <Empty text="No entries waiting for review." /> : (
              <ul className="divide-y divide-slate-100">
                {d.pendingApprovals.map((p: any) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0"><p className="truncate font-medium">{p.equipment.name} · {p.plant.name}</p><p className="truncate text-xs text-slate-500">{p.operator.fullName} · {p.shift.name} · {fmtDate(p.logDate)}</p></div>
                    <Link href={`/logbook/${p.id}`} className="btn-primary !py-1">Review</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {!can('approval.review') && (
          <section className="card p-4 lg:col-span-2">
            <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-primary">Recent entries</h2><Link href="/logbook?view=mine" className="text-sm text-royal">View all</Link></div>
            {d.recentEntries.length === 0 ? <Empty text="No entries yet." /> : (
              <ul className="divide-y divide-slate-100">
                {d.recentEntries.map((p: any) => (
                  <li key={p.id}><Link href={`/logbook/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-slate-50">
                    <div className="min-w-0"><p className="truncate font-medium">{p.equipment.name} · {p.plant.name}</p><p className="text-xs text-slate-500">{p.shift.name} · {fmtDate(p.logDate)}</p></div><StatusBadge status={p.status} />
                  </Link></li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section className="card p-4">
          <h2 className="mb-2 font-semibold text-primary">Recent activity</h2>
          {d.recentActivities.length === 0 ? <Empty /> : (
            <ul className="space-y-2.5">{d.recentActivities.map((a: any) => <li key={a.id} className="text-sm"><p className="capitalize text-slate-700">{a.text}</p><p className="text-xs text-slate-400">{timeAgo(a.at)}</p></li>)}</ul>
          )}
        </section>
      </div>

      <section className="card mt-5 p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-primary">Notifications</h2><Link href="/notifications" className="text-sm text-royal">View all</Link></div>
        {d.notifications.length === 0 ? <Empty text="You're all caught up." /> : (
          <ul className="divide-y divide-slate-100">{d.notifications.map((n: any) => (
            <li key={n.id} className="py-2 text-sm"><Link href={n.link || '/notifications'} className={n.isRead ? 'text-slate-600' : 'font-medium text-slate-900'}>{n.title}</Link><p className="text-xs text-slate-500">{n.message} · {timeAgo(n.createdAt)}</p></li>
          ))}</ul>
        )}
      </section>
    </>
  );
}
