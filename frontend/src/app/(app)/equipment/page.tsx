'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Alert, ConfirmModal, DataTable, Field, Modal, PageHeader, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

const blankParam = { name: '', unit: '', dataType: 'NUMBER', minValue: '', maxValue: '', isRequired: true, timeBased: false, sortOrder: 0 };

export default function EquipmentPage() {
  const { can, user, selectedPlant } = useApp();
  const sp = useSearchParams();
  const [plantId, setPlantId] = useState(sp.get('plantId') || selectedPlant);
  const [search, setSearch] = useState('');
  const { data, loading, reload } = useApi<any>('/equipment', { plantId, search });
  const { data: cats } = useApi<any>('/equipment/categories');
  const manage = can('equipment.manage');
  const [edit, setEdit] = useState<any | null>(null);
  const [cfg, setCfg] = useState<any | null>(null); // equipment whose reading fields are being configured
  const [del, setDel] = useState<any | null>(null);
  const [error, setError] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body = { plantId: Number(edit.plantId), categoryId: edit.categoryId ? Number(edit.categoryId) : null, name: edit.name, code: edit.code, description: edit.description || null, status: edit.status };
    try {
      if (edit.id) await api(`/equipment/${edit.id}`, { method: 'PUT', body: { ...body, plantId: undefined } });
      else await api('/equipment', { method: 'POST', body });
      setEdit(null); reload();
    } catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }

  return (
    <>
      <PageHeader title="Equipment management" subtitle="Reading fields are configured per equipment, from your real logbook formats."
        actions={manage && <button className="btn-primary" onClick={() => { setError(''); setEdit({ plantId: plantId || user?.plants[0]?.id || '', categoryId: '', name: '', code: '', description: '', status: 'OPERATIONAL' }); }}><Plus className="h-4 w-4" /> Add equipment</button>} />
      <div className="card mb-4 flex flex-wrap gap-3 p-3">
        <select className="input !w-auto" value={plantId} onChange={(e) => setPlantId(e.target.value)} aria-label="Plant"><option value="">All plants</option>{user?.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <input className="input !w-auto min-w-[200px]" placeholder="Search name or code" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="card">
        <DataTable loading={loading} rows={data?.items || []} columns={[
          { key: 'plant', label: 'Plant', render: (e: any) => e.plant.name }, { key: 'code', label: 'Code' }, { key: 'name', label: 'Equipment' },
          { key: 'cat', label: 'Category', render: (e: any) => e.category?.name || '—' },
          { key: 'params', label: 'Reading fields', render: (e: any) => e._count.parameters },
          { key: 'status', label: 'Status', render: (e: any) => <StatusBadge status={e.status} /> },
          { key: 'a', label: '', render: (e: any) => manage && (
            <div className="flex gap-3 text-sm"><button className="text-royal" onClick={() => setCfg(e)}>Reading fields</button><button className="text-royal" onClick={() => { setError(''); setEdit({ ...e, categoryId: e.categoryId || '' }); }}>Edit</button><button className="text-danger" onClick={() => setDel(e)}>Delete</button></div>) },
        ]} />
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit equipment' : 'Add equipment'}>
        {edit && (
          <form onSubmit={save} className="space-y-3">
            {error && <Alert>{error}</Alert>}
            <Field label="Plant"><select className="input" required disabled={!!edit.id} value={edit.plantId} onChange={(e) => setEdit({ ...edit, plantId: e.target.value })}><option value="">Select plant</option>{user?.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Equipment code"><input className="input" required value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
              <Field label="Equipment name"><input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
              <Field label="Category"><select className="input" value={edit.categoryId} onChange={(e) => setEdit({ ...edit, categoryId: e.target.value })}><option value="">None</option>{cats?.items.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Status"><select className="input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="OPERATIONAL">Operational</option><option value="MAINTENANCE">Maintenance</option><option value="OFFLINE">Offline</option></select></Field>
            </div>
            <Field label="Description"><textarea className="input" rows={2} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary">Save equipment</button></div>
          </form>
        )}
      </Modal>

      {cfg && <ParamsModal equipmentId={cfg.id} name={cfg.name} onClose={() => { setCfg(null); reload(); }} />}

      <ConfirmModal open={!!del} danger title="Delete equipment" message={`Delete ${del?.name}? Existing logbook history is kept.`} confirmLabel="Delete" onClose={() => setDel(null)}
        onConfirm={async () => { try { await api(`/equipment/${del.id}`, { method: 'DELETE' }); setDel(null); reload(); } catch (e) { setError(errMsg(e)); setDel(null); } }} />
    </>
  );
}

function ParamsModal({ equipmentId, name, onClose }: { equipmentId: number; name: string; onClose: () => void }) {
  const { data, reload } = useApi<any>(`/equipment/${equipmentId}`);
  const [p, setP] = useState<any>({ ...blankParam });
  const [editId, setEditId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const toNum = (v: any) => (v === '' || v === null || v === undefined ? null : Number(v));

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body = { name: p.name, unit: p.unit || null, dataType: p.dataType, minValue: p.dataType === 'TEXT' ? null : toNum(p.minValue), maxValue: p.dataType === 'TEXT' ? null : toNum(p.maxValue), isRequired: p.isRequired, timeBased: p.timeBased, sortOrder: Number(p.sortOrder) || 0 };
    try {
      if (editId) await api(`/equipment/parameters/${editId}`, { method: 'PUT', body: { ...body, isActive: true } });
      else await api(`/equipment/${equipmentId}/parameters`, { method: 'POST', body });
      setP({ ...blankParam }); setEditId(null); reload();
    } catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  async function remove(id: number) {
    try { await api(`/equipment/parameters/${id}`, { method: 'DELETE' }); reload(); } catch (e) { setError(errMsg(e)); }
  }
  const params = data?.parameters || [];
  return (
    <Modal open onClose={onClose} title={`Reading fields — ${name}`} wide>
      {error && <Alert>{error}</Alert>}
      <div className="mb-4 overflow-x-auto rounded-lg border border-slate-200">
        <DataTable rows={params} empty="No reading fields yet. Add them from the plant's existing logbook format." columns={[
          { key: 'name', label: 'Field' }, { key: 'unit', label: 'Unit' }, { key: 'type', label: 'Type', render: (x: any) => x.dataType },
          { key: 'range', label: 'Min – Max', render: (x: any) => (x.dataType === 'TEXT' ? '—' : `${x.minValue ?? '—'} – ${x.maxValue ?? '—'}`) },
          { key: 'req', label: 'Required', render: (x: any) => (x.isRequired ? 'Yes' : 'No') }, { key: 'tb', label: 'Timed', render: (x: any) => (x.timeBased ? 'Yes' : 'No') },
          { key: 'act', label: 'Active', render: (x: any) => (x.isActive ? 'Yes' : 'No') },
          { key: 'a', label: '', render: (x: any) => (
            <div className="flex gap-2"><button className="text-royal" onClick={() => { setEditId(x.id); setP({ ...x, unit: x.unit || '', minValue: x.minValue ?? '', maxValue: x.maxValue ?? '' }); }}>Edit</button><button className="text-danger" aria-label="Remove" onClick={() => remove(x.id)}><Trash2 className="h-4 w-4" /></button></div>) },
        ]} />
      </div>
      <form onSubmit={save} className="space-y-3 rounded-lg bg-slate-50 p-3">
        <p className="text-sm font-medium">{editId ? 'Edit field' : 'Add reading field'}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Field name"><input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Unit"><input className="input" value={p.unit} onChange={(e) => setP({ ...p, unit: e.target.value })} /></Field>
          <Field label="Type"><select className="input" value={p.dataType} onChange={(e) => setP({ ...p, dataType: e.target.value })}><option value="NUMBER">Number</option><option value="TEXT">Text</option></select></Field>
          {p.dataType === 'NUMBER' && <>
            <Field label="Minimum"><input className="input" type="number" step="any" value={p.minValue} onChange={(e) => setP({ ...p, minValue: e.target.value })} /></Field>
            <Field label="Maximum"><input className="input" type="number" step="any" value={p.maxValue} onChange={(e) => setP({ ...p, maxValue: e.target.value })} /></Field>
          </>}
          <Field label="Display order"><input className="input" type="number" value={p.sortOrder} onChange={(e) => setP({ ...p, sortOrder: e.target.value })} /></Field>
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={p.isRequired} onChange={(e) => setP({ ...p, isRequired: e.target.checked })} /> Required</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={p.timeBased} onChange={(e) => setP({ ...p, timeBased: e.target.checked })} /> Time-based (multiple readings per shift)</label>
        </div>
        <div className="flex justify-end gap-2">{editId && <button type="button" className="btn-secondary" onClick={() => { setEditId(null); setP({ ...blankParam }); }}>Cancel edit</button>}<button className="btn-primary">{editId ? 'Update field' : 'Add field'}</button></div>
      </form>
    </Modal>
  );
}
