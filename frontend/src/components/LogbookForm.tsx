'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Alert, ConfirmModal, Field, Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { cn, errMsg, todayISO } from '@/lib/utils';

type Row = { time: string; value: string };

// Used for both creating a new entry and editing a draft / returned entry.
export default function LogbookForm({ logbook }: { logbook?: any }) {
  const { user, selectedPlant } = useApp();
  const router = useRouter();
  const editing = !!logbook;

  const [plantId, setPlantId] = useState<string>(logbook ? String(logbook.plantId) : selectedPlant || (user?.plants.length === 1 ? String(user.plants[0].id) : ''));
  const [equipmentId, setEquipmentId] = useState<string>(logbook ? String(logbook.equipmentId) : '');
  const [shiftId, setShiftId] = useState<string>(logbook ? String(logbook.shiftId) : '');
  const [logDate, setLogDate] = useState<string>(logbook ? logbook.logDate.slice(0, 10) : todayISO());
  const [remark, setRemark] = useState<string>(logbook?.remarks?.[0]?.remark || '');
  const [values, setValues] = useState<Record<number, Row[]>>({});
  const [error, setError] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  // Follow the plant pills / top-bar selector when creating a new entry
  useEffect(() => {
    if (editing || !selectedPlant) return;
    setPlantId((cur) => { if (cur !== selectedPlant) setEquipmentId(''); return selectedPlant; });
  }, [selectedPlant, editing]);

  const { data: eqList } = useApi<any>(plantId && !editing ? '/equipment' : null, { plantId });
  const { data: shifts } = useApi<any>('/shifts');
  const { data: eq, loading: eqLoading } = useApi<any>(equipmentId ? `/equipment/${equipmentId}` : null);
  const params: any[] = useMemo(() => (eq?.parameters || []).filter((p: any) => p.isActive), [eq]);

  // Prefill from the saved entry once parameters are known
  useEffect(() => {
    if (!params.length) return;
    const init: Record<number, Row[]> = {};
    params.forEach((p) => { init[p.id] = p.timeBased ? [] : [{ time: '', value: '' }]; });
    (logbook?.readings || []).forEach((r: any) => {
      if (!init[r.parameterId]) return;
      const v = r.valueNumber ?? r.valueText ?? '';
      const row = { time: r.readingTime || '', value: String(v) };
      if (r.parameter.timeBased) init[r.parameterId].push(row); else init[r.parameterId] = [row];
    });
    params.forEach((p) => { if (p.timeBased && !init[p.id].length) init[p.id] = [{ time: '', value: '' }]; });
    setValues(init);
  }, [params, logbook]);

  const setRow = (pid: number, i: number, patch: Partial<Row>) => setValues((v) => ({ ...v, [pid]: v[pid].map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const outOfRange = (p: any, val: string) => p.dataType === 'NUMBER' && val !== '' && Number.isFinite(Number(val)) && ((p.minValue !== null && Number(val) < p.minValue) || (p.maxValue !== null && Number(val) > p.maxValue));

  const readings = useMemo(() => params.flatMap((p) => (values[p.id] || []).filter((r) => r.value.trim() !== '').map((r) => ({ parameterId: p.id, readingTime: p.timeBased ? r.time : '', value: r.value.trim() }))), [params, values]);
  const missing = params.filter((p) => p.isRequired && !readings.some((r) => r.parameterId === p.id));
  const oorCount = params.reduce((n, p) => n + (values[p.id] || []).filter((r) => outOfRange(p, r.value)).length, 0);

  async function send(submit: boolean) {
    setBusy(true); setError([]);
    try {
      const body = { readings, remark, submit };
      const res = editing
        ? await api(`/logbooks/${logbook.id}`, { method: 'PUT', body })
        : await api('/logbooks', { method: 'POST', body: { ...body, plantId: Number(plantId), equipmentId: Number(equipmentId), shiftId: Number(shiftId), logDate } });
      router.push(`/logbook/${res.id}`);
      router.refresh();
    } catch (e: any) {
      const list = Array.isArray(e.details) ? e.details.map((d: any) => (typeof d === 'string' ? d : d.message)) : [];
      setError([errMsg(e), ...list]);
      if (e.status === 409 && e.details?.existingId) setError([errMsg(e), `Open existing entry #${e.details.existingId} instead.`]);
      setConfirm(false);
    } finally { setBusy(false); }
  }

  const ready = plantId && equipmentId && shiftId && logDate;
  return (
    <div className="space-y-5">
      {error.length > 0 && <Alert><ul className="list-inside list-disc">{error.map((m, i) => <li key={i}>{m}</li>)}</ul></Alert>}

      <section className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Plant"><select className="input" disabled={editing} value={plantId} onChange={(e) => { setPlantId(e.target.value); setEquipmentId(''); }}><option value="">Select plant</option>{user?.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Equipment">
          {editing ? <input className="input" disabled value={logbook.equipment.name} /> : (
            <select className="input" value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)} disabled={!plantId}><option value="">Select equipment</option>{eqList?.items.filter((x: any) => x.status !== 'OFFLINE').map((x: any) => <option key={x.id} value={x.id}>{x.name} ({x.code})</option>)}</select>
          )}
        </Field>
        <Field label="Shift"><select className="input" disabled={editing} value={shiftId} onChange={(e) => setShiftId(e.target.value)}><option value="">Select shift</option>{shifts?.items.filter((s: any) => s.isActive || String(s.id) === shiftId).map((s: any) => <option key={s.id} value={s.id}>{s.name} ({s.startTime}–{s.endTime})</option>)}</select></Field>
        <Field label="Date"><input className="input" type="date" max={todayISO()} disabled={editing} value={logDate} onChange={(e) => setLogDate(e.target.value)} /></Field>
      </section>

      {ready && eqLoading && <Spinner />}
      {ready && !eqLoading && eq && params.length === 0 && <Alert kind="warn">No reading fields are configured for this equipment yet. Ask an administrator to configure them under Equipment management.</Alert>}

      {params.length > 0 && (
        <section className="card divide-y divide-slate-100">
          <div className="flex items-center justify-between p-4"><h2 className="font-semibold text-primary">Readings — {eq.name}</h2>
            {oorCount > 0 && <span className="flex items-center gap-1 text-xs font-medium text-danger"><AlertTriangle className="h-4 w-4" /> {oorCount} out of range</span>}</div>
          {params.map((p) => (
            <div key={p.id} className="p-4">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
                <p className="text-sm font-medium">{p.name}{p.isRequired && <span className="text-danger"> *</span>} {p.unit && <span className="text-slate-400">({p.unit})</span>}</p>
                {p.dataType === 'NUMBER' && (p.minValue !== null || p.maxValue !== null) && <p className="text-xs text-slate-400">Expected {p.minValue ?? '—'} to {p.maxValue ?? '—'}</p>}
              </div>
              <div className="space-y-2">
                {(values[p.id] || []).map((r, i) => {
                  const bad = outOfRange(p, r.value);
                  return (
                    <div key={i} className="flex items-center gap-2">
                      {p.timeBased && <input type="time" className="input !w-32" aria-label="Reading time" value={r.time} onChange={(e) => setRow(p.id, i, { time: e.target.value })} />}
                      <input className={cn('input', bad && '!border-danger !ring-danger/20')} aria-label={p.name} inputMode={p.dataType === 'NUMBER' ? 'decimal' : 'text'} value={r.value} onChange={(e) => setRow(p.id, i, { value: e.target.value })} />
                      {p.timeBased && (values[p.id].length > 1) && <button type="button" aria-label="Remove reading" className="p-2 text-slate-400 hover:text-danger" onClick={() => setValues((v) => ({ ...v, [p.id]: v[p.id].filter((_, j) => j !== i) }))}><Trash2 className="h-4 w-4" /></button>}
                      {bad && <AlertTriangle className="h-5 w-5 shrink-0 text-danger" aria-label="Out of range" />}
                    </div>
                  );
                })}
                {p.timeBased && <button type="button" className="inline-flex items-center gap-1 text-sm text-royal" onClick={() => setValues((v) => ({ ...v, [p.id]: [...v[p.id], { time: '', value: '' }] }))}><Plus className="h-4 w-4" /> Add reading time</button>}
              </div>
            </div>
          ))}
          <div className="p-4"><Field label={oorCount ? 'Remarks (required — some readings are out of range)' : 'Remarks'}><textarea className="input" rows={3} maxLength={1000} value={remark} onChange={(e) => setRemark(e.target.value)} /></Field></div>
        </section>
      )}

      {params.length > 0 && (
        <div className="sticky bottom-0 -mx-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:-mx-5 sm:px-5">
          {missing.length > 0 && <p className="mr-auto text-xs text-amber-700">{missing.length} required reading{missing.length > 1 ? 's' : ''} missing</p>}
          <button className="btn-secondary" disabled={busy || !ready} onClick={() => send(false)}>Save draft</button>
          <button className="btn-primary" disabled={busy || !ready} onClick={() => setConfirm(true)}>Submit logbook</button>
        </div>
      )}

      <ConfirmModal open={confirm} title="Submit logbook for approval?" confirmLabel="Submit" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => send(true)}
        message="Once submitted, the entry goes to your supervisor and can't be edited unless it is returned.">
        {missing.length > 0 && <Alert kind="warn">Missing required readings: {missing.map((m) => m.name).join(', ')}. Submission will be refused until they are filled in.</Alert>}
        {oorCount > 0 && <div className="mt-2"><Alert kind="warn">{oorCount} reading(s) are outside the configured range{remark.trim() ? '.' : ' — add a remark before submitting.'}</Alert></div>}
      </ConfirmModal>
    </div>
  );
}
