'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Alert, DataTable, Field, PageHeader, Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { downloadFile } from '@/lib/api';
import { errMsg } from '@/lib/utils';

const PAGE = 25;

export default function Reports() {
  const sp = useSearchParams();
  const { can } = useApp();
  const urlType = sp.get('type') || 'daily';
  const { data: f } = useApi<any>('/reports/filters');
  const [custom, setCustom] = useState('daily');
  const type = urlType === 'custom' ? custom : urlType;
  const [flt, setFlt] = useState({ from: '', to: '', plantId: '', equipmentId: '', shiftId: '', operatorId: '', status: '' });
  const [applied, setApplied] = useState(flt);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);
  const [exportErr, setExportErr] = useState('');
  const { data: r, loading, error } = useApi<any>(`/reports/${type}`, applied);

  useEffect(() => { setPage(1); setSort(null); setSearch(''); }, [type, applied]);

  const rows = useMemo(() => {
    let x: any[] = r?.rows || [];
    if (search) { const s = search.toLowerCase(); x = x.filter((row) => Object.values(row).some((v) => String(v).toLowerCase().includes(s))); }
    if (sort) x = [...x].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir);
    return x;
  }, [r, search, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));

  async function exp(format: 'xlsx' | 'pdf') {
    setExportErr('');
    try { await downloadFile(`/reports/${type}/export`, { ...applied, format }, `${type}-report.${format}`); } catch (e) { setExportErr(errMsg(e)); }
  }
  const title = f?.types?.[type] || 'Report';
  const eqs = (f?.equipment || []).filter((e: any) => !flt.plantId || String(e.plantId) === flt.plantId);

  return (
    <>
      <PageHeader title={title} subtitle="Only records you are authorised to view are included."
        actions={<><button className="btn-secondary print:hidden" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</button>
          {can('report.export') && <><button className="btn-secondary print:hidden" onClick={() => exp('xlsx')}><Download className="h-4 w-4" /> Excel</button><button className="btn-secondary print:hidden" onClick={() => exp('pdf')}><Download className="h-4 w-4" /> PDF</button></>}</>} />
      {exportErr && <div className="mb-3"><Alert>{exportErr}</Alert></div>}

      <form onSubmit={(e) => { e.preventDefault(); setApplied(flt); }} className="card mb-4 grid gap-3 p-4 print:hidden sm:grid-cols-2 lg:grid-cols-4">
        {urlType === 'custom' && <Field label="Report type"><select className="input" value={custom} onChange={(e) => setCustom(e.target.value)}>{Object.entries(f?.types || {}).map(([k, v]) => <option key={k} value={k}>{String(v)}</option>)}</select></Field>}
        <Field label="From date"><input type="date" className="input" value={flt.from} onChange={(e) => setFlt({ ...flt, from: e.target.value })} /></Field>
        <Field label="To date"><input type="date" className="input" value={flt.to} onChange={(e) => setFlt({ ...flt, to: e.target.value })} /></Field>
        <Field label="Plant"><select className="input" value={flt.plantId} onChange={(e) => setFlt({ ...flt, plantId: e.target.value, equipmentId: '' })}><option value="">All</option>{f?.plants.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Equipment"><select className="input" value={flt.equipmentId} onChange={(e) => setFlt({ ...flt, equipmentId: e.target.value })}><option value="">All</option>{eqs.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Shift"><select className="input" value={flt.shiftId} onChange={(e) => setFlt({ ...flt, shiftId: e.target.value })}><option value="">All</option>{f?.shifts.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Operator"><select className="input" value={flt.operatorId} onChange={(e) => setFlt({ ...flt, operatorId: e.target.value })}><option value="">All</option>{f?.operators.map((o: any) => <option key={o.id} value={o.id}>{o.fullName}</option>)}</select></Field>
        <Field label="Approval status"><select className="input" value={flt.status} onChange={(e) => setFlt({ ...flt, status: e.target.value })}><option value="">All</option><option value="DRAFT">Draft</option><option value="SUBMITTED">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></Field>
        <div className="flex items-end gap-2"><button className="btn-primary">Apply filters</button><button type="button" className="btn-secondary" onClick={() => { const z = { from: '', to: '', plantId: '', equipmentId: '', shiftId: '', operatorId: '', status: '' }; setFlt(z); setApplied(z); }}>Reset</button></div>
      </form>

      {error && <Alert>{error}</Alert>}
      {loading && <div className="flex justify-center py-10"><Spinner /></div>}
      {r && !loading && (
        <div className="card">
          <div className="border-b border-slate-100 p-4">
            <p className="text-xs text-slate-500">{r.filterText.map(([k, v]: string[]) => `${k}: ${v}`).join('  ·  ')}</p>
            <div className="mt-3 flex flex-wrap gap-4">{r.summary.map((s: any) => <div key={s.label}><p className="text-lg font-semibold text-primary">{s.value}</p><p className="text-xs text-slate-500">{s.label}</p></div>)}</div>
            {r.truncated && <div className="mt-3"><Alert kind="warn">Showing the first 5,000 rows. Narrow the filters to see everything.</Alert></div>}
          </div>
          {r.breakdown && (
            <div className="border-b border-slate-100"><p className="px-4 pt-3 text-sm font-semibold">{r.breakdown.title}</p><DataTable rows={r.breakdown.rows.map((x: any, i: number) => ({ id: i, ...x }))} columns={r.breakdown.columns} /></div>
          )}
          <div className="flex items-center justify-between p-3 print:hidden"><input className="input !w-auto min-w-[220px]" placeholder="Search in results" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /><span className="text-xs text-slate-500">{rows.length} rows</span></div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50/70"><tr>{r.columns.map((c: any) => (
                <th key={c.key} className="th cursor-pointer select-none" onClick={() => setSort((s) => (s && s.key === c.key ? { key: c.key, dir: (s.dir * -1) as 1 | -1 } : { key: c.key, dir: 1 }))}>{c.label}{sort && sort.key === c.key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}</th>))}</tr></thead>
              <tbody className="divide-y divide-slate-100">{rows.slice((page - 1) * PAGE, page * PAGE).map((row, i) => <tr key={i}>{r.columns.map((c: any) => <td key={c.key} className="td">{String(row[c.key] ?? '')}</td>)}</tr>)}</tbody>
            </table>
            {rows.length === 0 && <p className="py-10 text-center text-sm text-slate-500">No records match these filters.</p>}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 text-xs text-slate-500 print:hidden">
            <span>Page {page} of {pages}</span>
            <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn-secondary !px-2.5 !py-1" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        </div>
      )}
    </>
  );
}
