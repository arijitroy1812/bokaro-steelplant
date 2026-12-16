'use client';
import { useState } from 'react';
import { DataTable, Modal, PageHeader, Pagination } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import { fmtDateTime } from '@/lib/utils';

const MODULES = ['AUTH', 'USER', 'ROLE', 'PLANT', 'EQUIPMENT', 'SHIFT', 'LOGBOOK', 'APPROVAL', 'REPORT', 'SETTINGS'];

export default function AuditLogs() {
  const [f, setF] = useState({ module: '', action: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [view, setView] = useState<any | null>(null);
  const { data, loading } = useApi<any>('/audit-logs', { ...f, page });
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setPage(1); };
  return (
    <>
      <PageHeader title="Audit logs" subtitle="Read-only record of security and data changes." />
      <div className="card">
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-3">
          <select className="input !w-auto" value={f.module} onChange={(e) => set('module', e.target.value)} aria-label="Module"><option value="">All modules</option>{MODULES.map((m) => <option key={m}>{m}</option>)}</select>
          <input className="input !w-auto" placeholder="Action contains…" value={f.action} onChange={(e) => set('action', e.target.value.toUpperCase())} />
          <input type="date" className="input !w-auto" value={f.from} onChange={(e) => set('from', e.target.value)} aria-label="From" />
          <input type="date" className="input !w-auto" value={f.to} onChange={(e) => set('to', e.target.value)} aria-label="To" />
        </div>
        <DataTable loading={loading} rows={data?.items || []} onRowClick={setView} columns={[
          { key: 'at', label: 'When', render: (a: any) => fmtDateTime(a.createdAt) }, { key: 'u', label: 'User', render: (a: any) => a.user?.fullName || '—' },
          { key: 'ac', label: 'Action', render: (a: any) => a.action }, { key: 'm', label: 'Module', render: (a: any) => a.module }, { key: 'r', label: 'Record', render: (a: any) => a.recordId || '—' }, { key: 'ip', label: 'IP', render: (a: any) => a.ipAddress || '—' },
        ]} />
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 25} total={data?.total || 0} onPage={setPage} />
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title={view ? `${view.action} · ${view.module}` : ''} wide>
        {view && <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div><p className="label">Previous values</p><pre className="max-h-80 overflow-auto rounded-lg bg-slate-50 p-3">{view.oldValues ? JSON.stringify(view.oldValues, null, 2) : '—'}</pre></div>
          <div><p className="label">New values</p><pre className="max-h-80 overflow-auto rounded-lg bg-slate-50 p-3">{view.newValues ? JSON.stringify(view.newValues, null, 2) : '—'}</pre></div>
        </div>}
      </Modal>
    </>
  );
}
