'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Alert, DataTable, Field, Modal, PageHeader } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { cn, errMsg, fmtDate, todayISO } from '@/lib/utils';

export default function Shifts() {
  const tab = useSearchParams().get('tab') || 'list';
  const { can, user } = useApp();
  const manage = can('shift.manage');
  const { data: shifts, loading, reload } = useApi<any>('/shifts');
  const [date, setDate] = useState(todayISO());
  const { data: asg, loading: aLoading, reload: reloadA } = useApi<any>(tab === 'assign' ? '/shifts/assignments' : null, { date });
  const { data: users } = useApi<any>(tab === 'assign' && manage && can('user.view') ? '/users' : null, { pageSize: 200 });
  const [edit, setEdit] = useState<any | null>(null);
  const [form, setForm] = useState<any | null>(null);
  const [error, setError] = useState('');

  async function saveShift(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body = { name: edit.name, startTime: edit.startTime, endTime: edit.endTime, isActive: edit.isActive };
    try { edit.id ? await api(`/shifts/${edit.id}`, { method: 'PUT', body }) : await api('/shifts', { method: 'POST', body }); setEdit(null); reload(); }
    catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  async function saveAssign(e: React.FormEvent) {
    e.preventDefault(); setError('');
    try { await api('/shifts/assignments', { method: 'POST', body: { userId: Number(form.userId), plantId: Number(form.plantId), shiftId: Number(form.shiftId), assignedDate: form.assignedDate } }); setForm(null); reloadA(); }
    catch (err) { setError(errMsg(err)); }
  }

  const tabs = [['list', 'Shift list'], ...(manage ? [['config', 'Configuration']] : []), ['assign', 'Assignments']];
  return (
    <>
      <PageHeader title="Shift management" actions={tab === 'config' && manage ? <button className="btn-primary" onClick={() => { setError(''); setEdit({ name: '', startTime: '06:00', endTime: '14:00', isActive: true }); }}><Plus className="h-4 w-4" /> Add shift</button> : tab === 'assign' && manage ? <button className="btn-primary" onClick={() => { setError(''); setForm({ userId: '', plantId: user?.plants[0]?.id || '', shiftId: '', assignedDate: date }); }}><Plus className="h-4 w-4" /> Assign</button> : undefined} />
      <div className="mb-4 flex gap-1 border-b border-slate-200">{tabs.map(([k, l]) => <Link key={k} href={`/shifts?tab=${k}`} className={cn('border-b-2 px-4 py-2 text-sm', tab === k ? 'border-royal font-medium text-royal' : 'border-transparent text-slate-500')}>{l}</Link>)}</div>

      {tab !== 'assign' ? (
        <div className="card">
          <DataTable loading={loading} rows={shifts?.items || []} columns={[
            { key: 'name', label: 'Shift' }, { key: 't', label: 'Time', render: (s: any) => `${s.startTime} – ${s.endTime}` }, { key: 'a', label: 'Active', render: (s: any) => (s.isActive ? 'Yes' : 'No') },
            ...(tab === 'config' && manage ? [{ key: 'e', label: '', render: (s: any) => <button className="text-sm text-royal" onClick={() => { setError(''); setEdit(s); }}>Edit</button> }] : []),
          ]} />
        </div>
      ) : (
        <div className="card">
          <div className="border-b border-slate-100 p-3"><input type="date" className="input !w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" /></div>
          <DataTable loading={aLoading} rows={asg?.items || []} empty="No assignments for this date." columns={[
            { key: 'd', label: 'Date', render: (a: any) => fmtDate(a.assignedDate) }, { key: 'u', label: 'Employee', render: (a: any) => `${a.user.fullName} (${a.user.employeeId})` },
            { key: 'p', label: 'Plant', render: (a: any) => a.plant.name }, { key: 's', label: 'Shift', render: (a: any) => a.shift.name },
            ...(manage ? [{ key: 'x', label: '', render: (a: any) => <button className="text-sm text-danger" onClick={async () => { await api(`/shifts/assignments/${a.id}`, { method: 'DELETE' }); reloadA(); }}>Remove</button> }] : []),
          ]} />
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit shift' : 'Add shift'}>
        {edit && <form onSubmit={saveShift} className="space-y-3">{error && <Alert>{error}</Alert>}
          <Field label="Name"><input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Start"><input type="time" className="input" value={edit.startTime} onChange={(e) => setEdit({ ...edit, startTime: e.target.value })} /></Field><Field label="End"><input type="time" className="input" value={edit.endTime} onChange={(e) => setEdit({ ...edit, endTime: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Active</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary">Save shift</button></div></form>}
      </Modal>
      <Modal open={!!form} onClose={() => setForm(null)} title="Assign shift">
        {form && <form onSubmit={saveAssign} className="space-y-3">{error && <Alert>{error}</Alert>}
          <Field label="Employee"><select className="input" required value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}><option value="">Select</option>{users?.items.map((u: any) => <option key={u.id} value={u.id}>{u.fullName} ({u.employeeId})</option>)}</select></Field>
          <Field label="Plant"><select className="input" required value={form.plantId} onChange={(e) => setForm({ ...form, plantId: e.target.value })}>{user?.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Shift"><select className="input" required value={form.shiftId} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}><option value="">Select</option>{shifts?.items.filter((s: any) => s.isActive).map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Date"><input type="date" className="input" required value={form.assignedDate} onChange={(e) => setForm({ ...form, assignedDate: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary">Assign</button></div></form>}
      </Modal>
    </>
  );
}
