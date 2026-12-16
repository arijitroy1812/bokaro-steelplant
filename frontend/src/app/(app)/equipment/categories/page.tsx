'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert, DataTable, Field, Modal, PageHeader } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function Categories() {
  const { can } = useApp();
  const { data, loading, reload } = useApi<any>('/equipment/categories');
  const [edit, setEdit] = useState<any | null>(null);
  const [error, setError] = useState('');
  const manage = can('equipment.manage');

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const body = { name: edit.name, description: edit.description || null };
    try { edit.id ? await api(`/equipment/categories/${edit.id}`, { method: 'PUT', body }) : await api('/equipment/categories', { method: 'POST', body }); setEdit(null); reload(); }
    catch (err) { setError(errMsg(err)); }
  }
  async function remove(c: any) { try { await api(`/equipment/categories/${c.id}`, { method: 'DELETE' }); reload(); } catch (err) { setError(errMsg(err)); } }

  return (
    <>
      <PageHeader title="Equipment categories" actions={manage && <button className="btn-primary" onClick={() => setEdit({ name: '', description: '' })}><Plus className="h-4 w-4" /> Add category</button>} />
      {error && !edit && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="card">
        <DataTable loading={loading} rows={data?.items || []} columns={[
          { key: 'name', label: 'Category' }, { key: 'description', label: 'Description' }, { key: 'n', label: 'Equipment', render: (c: any) => c._count.equipment },
          { key: 'a', label: '', render: (c: any) => manage && <div className="flex gap-3 text-sm"><button className="text-royal" onClick={() => { setError(''); setEdit(c); }}>Edit</button><button className="text-danger" onClick={() => remove(c)}>Delete</button></div> },
        ]} />
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit category' : 'Add category'}>
        {edit && <form onSubmit={save} className="space-y-3">{error && <Alert>{error}</Alert>}
          <Field label="Name"><input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Description"><input className="input" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary">Save category</button></div></form>}
      </Modal>
    </>
  );
}
