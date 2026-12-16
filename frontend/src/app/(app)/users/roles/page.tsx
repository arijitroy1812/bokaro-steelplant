'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert, Field, Modal, PageHeader, Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { cn, errMsg } from '@/lib/utils';

export default function Roles() {
  const { can } = useApp();
  const { data: roles, reload } = useApi<any>('/roles');
  const { data: perms } = useApi<any>(can('role.manage') ? '/roles/permissions' : null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [add, setAdd] = useState<any | null>(null);

  const manage = can('role.manage');
  if (!roles) return <Spinner />;
  const active = roles.items.find((r: any) => r.id === (activeId ?? roles.items[0]?.id));
  const checked = draft ?? active?.permissions ?? [];
  const locked = active?.name === 'SUPER_ADMIN';
  const modules: Record<string, any[]> = {};
  (perms?.items || []).forEach((p: any) => (modules[p.module] ||= []).push(p));

  async function save() {
    setError(''); setMsg('');
    try { await api(`/roles/${active.id}/permissions`, { method: 'PUT', body: { permissions: checked } }); setMsg('Permissions saved.'); setDraft(null); reload(); }
    catch (e) { setError(errMsg(e)); }
  }
  async function create(e: React.FormEvent) {
    e.preventDefault(); setError('');
    try { const r = await api('/roles', { method: 'POST', body: add }); setAdd(null); await reload(); setActiveId(r.id); setDraft(null); }
    catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  async function remove() { try { await api(`/roles/${active.id}`, { method: 'DELETE' }); setActiveId(null); reload(); } catch (e) { setError(errMsg(e)); } }

  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="Permissions are enforced by the API, not just by hiding menus." actions={manage && <button className="btn-primary" onClick={() => { setError(''); setAdd({ name: '', label: '', description: '' }); }}><Plus className="h-4 w-4" /> New role</button>} />
      {error && !add && <div className="mb-3"><Alert>{error}</Alert></div>}{msg && <div className="mb-3"><Alert kind="success">{msg}</Alert></div>}
      <div className="grid gap-5 lg:grid-cols-4">
        <div className="card p-2 lg:col-span-1">
          {roles.items.map((r: any) => <button key={r.id} onClick={() => { setActiveId(r.id); setDraft(null); setMsg(''); }} className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm', r.id === active?.id ? 'bg-royal/10 font-medium text-royal' : 'hover:bg-slate-50')}><span>{r.label}</span><span className="text-xs text-slate-400">{r._count.users}</span></button>)}
        </div>
        <div className="card p-4 lg:col-span-3">
          {!manage ? <p className="text-sm text-slate-500">Permissions assigned to {active?.label}: {active?.permissions.join(', ') || 'none'}.</p> : (
            <>
              <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold text-primary">{active?.label}</h2><p className="text-xs text-slate-500">{active?.description}</p></div>
                <div className="flex gap-2">{!active?.isSystem && <button className="btn-secondary text-danger" onClick={remove}>Delete role</button>}{!locked && <button className="btn-primary" disabled={draft === null} onClick={save}>Save permissions</button>}</div></div>
              {locked && <div className="mb-3"><Alert kind="warn">Super Admin always has every permission and cannot be edited.</Alert></div>}
              <div className="grid gap-4 sm:grid-cols-2">
                {Object.entries(modules).map(([m, list]) => (
                  <fieldset key={m} className="rounded-lg border border-slate-200 p-3"><legend className="px-1 text-xs font-semibold text-slate-500">{m}</legend>
                    {list.map((p) => <label key={p.code} className="flex items-start gap-2 py-1 text-sm"><input type="checkbox" className="mt-1" disabled={locked} checked={locked || checked.includes(p.code)} onChange={(e) => setDraft(e.target.checked ? [...checked, p.code] : checked.filter((c: string) => c !== p.code))} /><span>{p.description}<span className="block font-mono text-[11px] text-slate-400">{p.code}</span></span></label>)}
                  </fieldset>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <Modal open={!!add} onClose={() => setAdd(null)} title="New role">
        {add && <form onSubmit={create} className="space-y-3">{error && <Alert>{error}</Alert>}
          <Field label="Role key" hint="UPPER_SNAKE_CASE, e.g. SHIFT_INCHARGE"><input className="input" required value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value.toUpperCase() })} /></Field>
          <Field label="Display name"><input className="input" required value={add.label} onChange={(e) => setAdd({ ...add, label: e.target.value })} /></Field>
          <Field label="Description"><input className="input" value={add.description} onChange={(e) => setAdd({ ...add, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setAdd(null)}>Cancel</button><button className="btn-primary">Create role</button></div></form>}
      </Modal>
    </>
  );
}
