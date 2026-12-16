'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { DataTable, PageHeader, Pagination, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { fmtDate, fmtDateTime } from '@/lib/utils';

const TITLES: Record<string, string> = { SUBMITTED: 'Pending approvals', APPROVED: 'Approved entries', REJECTED: 'Rejected entries' };

export default function Approvals() {
  const status = useSearchParams().get('status') || 'SUBMITTED';
  const router = useRouter();
  const { selectedPlant } = useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, loading } = useApi<any>('/logbooks', { status, page, search, plantId: selectedPlant });
  return (
    <>
      <PageHeader title={TITLES[status] || 'Approvals'} actions={<Link href="/approvals/history" className="btn-secondary">Approval history</Link>} />
      <div className="card">
        <div className="border-b border-slate-100 p-3"><input className="input !w-auto min-w-[240px]" placeholder="Search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <DataTable loading={loading} rows={data?.items || []} onRowClick={(r: any) => router.push(`/logbook/${r.id}`)} empty={status === 'SUBMITTED' ? 'Nothing is waiting for review.' : undefined} columns={[
          { key: 'date', label: 'Date', render: (r: any) => fmtDate(r.logDate) }, { key: 'plant', label: 'Plant', render: (r: any) => r.plant.name },
          { key: 'eq', label: 'Equipment', render: (r: any) => r.equipment.name }, { key: 'shift', label: 'Shift', render: (r: any) => r.shift.name },
          { key: 'op', label: 'Operator', render: (r: any) => r.operator.fullName },
          { key: 'oor', label: 'Out of range', render: (r: any) => (r._count.readings ? <span className="font-medium text-danger">{r._count.readings}</span> : '—') },
          { key: 'sub', label: 'Submitted', render: (r: any) => fmtDateTime(r.submittedAt) }, { key: 'st', label: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
          { key: 'a', label: '', render: (r: any) => <span className="text-sm text-royal">{r.status === 'SUBMITTED' ? 'Review' : 'View'}</span> },
        ]} />
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 20} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
