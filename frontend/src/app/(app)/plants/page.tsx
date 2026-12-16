'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert, DataTable, Field, Modal, PageHeader, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function Plants() {
  const { can } = useApp();
  const { data, loading, reload } = useApi<any>('/plants');
  const [edit, setEdit] = useState<any | null>(null);
  const [error, setError] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const { id, code, name, location, description, status } = edit;
    try {
      if (id) await api(`/plants/${id}`, { method: 'PUT', body: { code, name, location: location || null, description: description || null, status } });
      else await api('/plants', { method: 'POST', body: { code, name, location: location || null, description: description || null, status } });
      setEdit(null); reload();
    } catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }

  return (
    <>
      <PageHeader title="Plants" actions={can('plant.create') && <button className="btn-primary" onClick={() => { setError(''); setEdit({ code: '', name: '', location: '', description: '', status: 'ACTIVE' }); }}><Plus className="h-4 w-4" /> Add plant</button>} />
      <div className="card">
        <DataTable loading={loading} rows={data?.items || []} columns={[
          { key: 'code', label: 'Code' },
          { key: 'name', label: 'Plant', render: (p: any) => <Link className="font-medium text-royal hover:underline" href={`/plants/${p.id}`}>{p.name}</Link> },
          { key: 'location', label: 'Location' },
          { key: 'equipment', label: 'Equipment', render: (p: any) => p._count.equipment },
          { key: 'status', label: 'Status', render: (p: any) => <StatusBadge status={p.status} /> },
          { key: 'a', label: '', render: (p: any) => can('plant.manage') && <button className="text-sm text-royal" onClick={() => { setError(''); setEdit({ ...p }); }}>Edit</button> },
        ]} />
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit plant' : 'Add plant'}>
        {edit && (
          <form onSubmit={save} className="space-y-3">
            {error && <Alert>{error}</Alert>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Plant code"><input className="input" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} required /></Field>
              <Field label="Plant name"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></Field>
            </div>
            <Field label="Location"><input className="input" value={edit.location || ''} onChange={(e) => setEdit({ ...edit, location: e.target.value })} /></Field>
            <Field label="Description"><textarea className="input" rows={3} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Field label="Status"><select className="input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="ACTIVE">Active</option><option value="MAINTENANCE">Maintenance</option><option value="INACTIVE">Inactive</option></select></Field>
            <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary">Save plant</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
