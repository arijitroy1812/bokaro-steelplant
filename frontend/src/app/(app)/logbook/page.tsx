'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import PlantPills from '@/components/PlantPills';
import { DataTable, PageHeader, Pagination, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { fmtDate, fmtDateTime, todayISO } from '@/lib/utils';

const TITLES: Record<string, string> = { today: 'Daily logbook', mine: 'My entries', drafts: 'Draft entries', submitted: 'Submitted entries', all: 'All entries' };

export default function LogbookList() {
  const sp = useSearchParams();
  const router = useRouter();
  const { can, user, selectedPlant } = useApp();
  const view = sp.get('view') || 'all';
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState(view === 'today' ? todayISO() : '');
  const ownOnly = !can('logbook.view');

  const query: Record<string, any> = { page, search, plantId: selectedPlant, status, mine: view === 'mine' || view === 'drafts' || (view === 'submitted' && ownOnly) ? 1 : '' };
  if (view === 'drafts') query.status = 'DRAFT';
  if (view === 'submitted') query.status = 'SUBMITTED';
  if (view === 'today') query.date = date || todayISO(); else if (date) query.date = date;
  const { data, loading } = useApi<any>('/logbooks', query);

  return (
    <>
      <PageHeader title={TITLES[view] || 'Logbook'} actions={can('logbook.create') && <Link href="/logbook/new" className="btn-primary"><Plus className="h-4 w-4" /> Create logbook</Link>} />
      <PlantPills />
      <div className="card">
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-3">
          <input className="input !w-auto min-w-[200px]" placeholder="Search equipment, plant, operator" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <input className="input !w-auto" type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} aria-label="Date" />
          {!['drafts', 'submitted'].includes(view) && (
            <select className="input !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status"><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="SUBMITTED">Pending approval</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select>
          )}
        </div>
        <DataTable loading={loading} rows={data?.items || []} onRowClick={(r: any) => router.push(`/logbook/${r.id}`)} columns={[
          { key: 'date', label: 'Date', render: (r: any) => fmtDate(r.logDate) }, { key: 'plant', label: 'Plant', render: (r: any) => r.plant.name },
          { key: 'eq', label: 'Equipment', render: (r: any) => r.equipment.name }, { key: 'shift', label: 'Shift', render: (r: any) => r.shift.name },
          { key: 'op', label: 'Operator', render: (r: any) => r.operator.fullName },
          { key: 'oor', label: 'Out of range', render: (r: any) => (r._count.readings ? <span className="font-medium text-danger">{r._count.readings}</span> : '—') },
          { key: 'st', label: 'Status', render: (r: any) => <StatusBadge status={r.status} /> }, { key: 'up', label: 'Updated', render: (r: any) => fmtDateTime(r.updatedAt) },
        ]} />
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 20} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
