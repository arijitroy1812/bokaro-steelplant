'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Alert, DataTable, Modal, PageHeader, Spinner, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function PlantDetails() {
  const { id } = useParams<{ id: string }>();
  const { can } = useApp();
  const { data: p, loading, error, reload } = useApi<any>(`/plants/${id}`);
  const canAssign = can('plant.manage') && can('user.view');
  const { data: users } = useApi<any>(canAssign ? '/users' : null, { pageSize: 200 });
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [err, setErr] = useState('');

  if (loading) return <Spinner />;
  if (error || !p) return <Alert>{error || 'Not found'}</Alert>;
  const assigned = p.assignments.map((a: any) => a.user);

  async function saveUsers() {
    try { await api(`/plants/${id}/users`, { method: 'PUT', body: { userIds: sel } }); setOpen(false); reload(); }
    catch (e) { setErr(errMsg(e)); }
  }

  return (
    <>
      <PageHeader title={p.name} subtitle={`${p.code}${p.location ? ` · ${p.location}` : ''}`} actions={<><StatusBadge status={p.status} />{canAssign && <button className="btn-secondary" onClick={() => { setSel(assigned.map((u: any) => u.id)); setErr(''); setOpen(true); }}>Manage users</button>}</>} />
      {p.description && <p className="card mb-5 p-4 text-sm text-slate-600">{p.description}</p>}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between p-4 pb-0"><h2 className="font-semibold text-primary">Equipment</h2>{can('equipment.view') && <Link className="text-sm text-royal" href={`/equipment?plantId=${id}`}>Manage</Link>}</div>
          <DataTable rows={p.equipment} empty="No equipment configured for this plant." columns={[
            { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category', render: (e: any) => e.category?.name || '—' },
            { key: 'params', label: 'Reading fields', render: (e: any) => e._count.parameters }, { key: 'status', label: 'Status', render: (e: any) => <StatusBadge status={e.status} /> },
          ]} />
        </section>
        <section className="card p-4">
          <h2 className="mb-2 font-semibold text-primary">Assigned users</h2>
          {assigned.length === 0 ? <p className="text-sm text-slate-500">No users assigned.</p> : (
            <ul className="divide-y divide-slate-100 text-sm">{assigned.map((u: any) => <li key={u.id} className="flex justify-between py-2"><span>{u.fullName}<span className="block text-xs text-slate-400">{u.employeeId}</span></span><span className="text-xs text-slate-500">{u.role.label}</span></li>)}</ul>
          )}
        </section>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Assign users to plant">
        {err && <Alert>{err}</Alert>}
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {(users?.items || []).map((u: any) => (
            <li key={u.id}><label className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" checked={sel.includes(u.id)} onChange={(e) => setSel(e.target.checked ? [...sel, u.id] : sel.filter((x) => x !== u.id))} />{u.fullName} <span className="text-xs text-slate-400">{u.role.label}</span></label></li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end gap-2"><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={saveUsers}>Save assignments</button></div>
      </Modal>
    </>
  );
}
