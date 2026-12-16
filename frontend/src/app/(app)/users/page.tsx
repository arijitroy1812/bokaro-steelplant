'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert, DataTable, Field, Modal, PageHeader, Pagination, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg, fmtDateTime } from '@/lib/utils';

const blank = { employeeId: '', username: '', fullName: '', email: '', mobile: '', password: '', roleId: '', plantIds: [] as number[], supervisorId: '', isActive: true };

export default function Users() {
  const { can, user } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const manage = can('user.manage');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleId, setRoleId] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, reload } = useApi<any>('/users', { page, search, roleId, status });
  const { data: roles } = useApi<any>('/roles');
  const { data: sups } = useApi<any>('/users', { pageSize: 200 });
  const [edit, setEdit] = useState<any | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [tempPw, setTempPw] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (sp.get('new') === '1' && manage) setEdit({ ...blank }); }, [sp, manage]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body: any = { employeeId: edit.employeeId, username: edit.username, fullName: edit.fullName, email: edit.email || null, mobile: edit.mobile || null, roleId: Number(edit.roleId), plantIds: edit.plantIds, supervisorId: edit.supervisorId ? Number(edit.supervisorId) : null, isActive: edit.isActive };
    try {
      if (edit.id) await api(`/users/${edit.id}`, { method: 'PUT', body });
      else await api('/users', { method: 'POST', body: { ...body, password: edit.password } });
      setEdit(null); reload(); router.replace('/users');
    } catch (err: any) { setError(err.details?.map((d: any) => d.message).join('; ') || errMsg(err)); }
  }
  async function openDetail(u: any) {
    setTempPw(''); setDetail(u);
    try { setActivity((await api(`/users/${u.id}/activity`)).items); } catch { setActivity([]); }
  }
  const toggle = async (u: any) => { await api(`/users/${u.id}/status`, { method: 'PATCH', body: { isActive: !u.isActive } }); setDetail(null); reload(); };
  const reset = async (u: any) => setTempPw((await api(`/users/${u.id}/reset-password`, { method: 'POST' })).temporaryPassword);

  return (
    <>
      <PageHeader title="Users" actions={manage && <button className="btn-primary" onClick={() => { setError(''); setEdit({ ...blank }); }}><Plus className="h-4 w-4" /> Add user</button>} />
      <div className="card">
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-3">
          <input className="input !w-auto min-w-[220px]" placeholder="Search name, ID, email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select className="input !w-auto" value={roleId} onChange={(e) => { setRoleId(e.target.value); setPage(1); }} aria-label="Role"><option value="">All roles</option>{roles?.items.map((r: any) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
          <select className="input !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status"><option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <DataTable loading={loading} rows={data?.items || []} onRowClick={openDetail} columns={[
          { key: 'e', label: 'Employee ID', render: (u: any) => u.employeeId }, { key: 'n', label: 'Name', render: (u: any) => <span className="font-medium">{u.fullName}</span> },
          { key: 'r', label: 'Role', render: (u: any) => u.role.label }, { key: 'p', label: 'Plants', render: (u: any) => u.plants.map((p: any) => p.code).join(', ') || '—' },
          { key: 'l', label: 'Last login', render: (u: any) => fmtDateTime(u.lastLoginAt) }, { key: 's', label: 'Status', render: (u: any) => <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
        ]} />
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 20} total={data?.total || 0} onPage={setPage} />
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.fullName || ''} wide>
        {detail && <div className="space-y-4 text-sm">
          <dl className="grid gap-2 sm:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Employee ID / username</dt><dd>{detail.employeeId} / {detail.username}</dd></div>
            <div><dt className="text-xs text-slate-500">Role</dt><dd>{detail.role.label}</dd></div>
            <div><dt className="text-xs text-slate-500">Email</dt><dd>{detail.email || '—'}</dd></div><div><dt className="text-xs text-slate-500">Mobile</dt><dd>{detail.mobile || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Supervisor</dt><dd>{detail.supervisor?.fullName || '—'}</dd></div><div><dt className="text-xs text-slate-500">Plants</dt><dd>{detail.plants.map((p: any) => p.name).join(', ') || '—'}</dd></div>
          </dl>
          {tempPw && <Alert kind="success">Temporary password: <b className="font-mono">{tempPw}</b> — share it securely; the user must change it at next login.</Alert>}
          {manage && <div className="flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => { setError(''); setEdit({ ...detail, email: detail.email || '', mobile: detail.mobile || '', roleId: detail.role.id, plantIds: detail.plants.map((p: any) => p.id), supervisorId: detail.supervisorId || '' }); setDetail(null); }}>Edit</button>
            <button className="btn-secondary" onClick={() => reset(detail)}>Reset password</button>
            {detail.id !== user?.id && <button className={detail.isActive ? 'btn-danger' : 'btn-success'} onClick={() => toggle(detail)}>{detail.isActive ? 'Deactivate' : 'Activate'}</button>}
          </div>}
          <div><h3 className="mb-1 font-semibold">Recent activity & login history</h3>
            <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">{activity.length === 0 ? <li className="p-3 text-slate-500">No activity recorded.</li> : activity.map((a) => <li key={a.id} className="flex justify-between gap-3 px-3 py-1.5 text-xs"><span>{a.action}</span><span className="text-slate-400">{fmtDateTime(a.createdAt)}</span></li>)}</ul></div>
        </div>}
      </Modal>

      <Modal open={!!edit} onClose={() => { setEdit(null); router.replace('/users'); }} title={edit?.id ? 'Edit user' : 'Add user'} wide>
        {edit && <form onSubmit={save} className="space-y-3">{error && <Alert>{error}</Alert>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee ID"><input className="input" required value={edit.employeeId} onChange={(e) => setEdit({ ...edit, employeeId: e.target.value })} /></Field>
            <Field label="Username"><input className="input" required value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></Field>
            <Field label="Full name"><input className="input" required value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} /></Field>
            <Field label="Email"><input className="input" type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
            <Field label="Mobile"><input className="input" value={edit.mobile} onChange={(e) => setEdit({ ...edit, mobile: e.target.value })} /></Field>
            {!edit.id && <Field label="Initial password" hint="8+ characters with a letter and a number. The user must change it at first login."><input className="input" type="password" required autoComplete="new-password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>}
            <Field label="Role"><select className="input" required value={edit.roleId} onChange={(e) => setEdit({ ...edit, roleId: e.target.value })}><option value="">Select role</option>{roles?.items.map((r: any) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
            <Field label="Assigned supervisor"><select className="input" value={edit.supervisorId} onChange={(e) => setEdit({ ...edit, supervisorId: e.target.value })}><option value="">None</option>{sups?.items.filter((s: any) => s.role.name === 'SUPERVISOR').map((s: any) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select></Field>
          </div>
          <div><span className="label">Assigned plants</span><div className="grid gap-1 sm:grid-cols-4">{user?.plants.map((p) => <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.plantIds.includes(p.id)} onChange={(e) => setEdit({ ...edit, plantIds: e.target.checked ? [...edit.plantIds, p.id] : edit.plantIds.filter((x: number) => x !== p.id) })} />{p.name}</label>)}</div></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Account active</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => { setEdit(null); router.replace('/users'); }}>Cancel</button><button className="btn-primary">Save user</button></div></form>}
      </Modal>
    </>
  );
}
