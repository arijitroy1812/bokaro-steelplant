'use client';
import Link from 'next/link';
import { useState } from 'react';
import { DataTable, PageHeader, Pagination, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { fmtDate, fmtDateTime } from '@/lib/utils';

export default function ApprovalHistory() {
  const { selectedPlant } = useApp();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const { data, loading } = useApi<any>('/approvals/history', { page, action, plantId: selectedPlant });
  return (
    <>
      <PageHeader title="Approval history" />
      <div className="card">
        <div className="border-b border-slate-100 p-3">
          <select className="input !w-auto" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="Action"><option value="">All actions</option><option value="SUBMITTED">Submitted</option><option value="RESUBMITTED">Resubmitted</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="AMENDMENT_REOPENED">Reopened</option></select>
        </div>
        <DataTable loading={loading} rows={data?.items || []} columns={[
          { key: 'at', label: 'When', render: (h: any) => fmtDateTime(h.createdAt) }, { key: 'ac', label: 'Action', render: (h: any) => <StatusBadge status={h.action} /> },
          { key: 'by', label: 'By', render: (h: any) => h.actor.fullName },
          { key: 'lb', label: 'Entry', render: (h: any) => <Link className="text-royal hover:underline" href={`/logbook/${h.logbook.id}`}>#{h.logbook.id} · {h.logbook.equipment.name}</Link> },
          { key: 'pl', label: 'Plant', render: (h: any) => h.logbook.plant.name }, { key: 'd', label: 'Log date', render: (h: any) => fmtDate(h.logbook.logDate) },
          { key: 'r', label: 'Remarks', render: (h: any) => h.remarks || '—' },
        ]} />
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 20} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
