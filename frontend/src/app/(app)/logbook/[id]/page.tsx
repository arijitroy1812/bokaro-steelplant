'use client';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import LogbookForm from '@/components/LogbookForm';
import { Alert, ConfirmModal, Field, PageHeader, Spinner, StatusBadge } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { errMsg, fmtDate, fmtDateTime } from '@/lib/utils';

export default function LogbookDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, can, refreshCounts } = useApp();
  const { data: lb, loading, error, reload } = useApi<any>(`/logbooks/${id}`);
  const [action, setAction] = useState<null | 'approve' | 'reject' | 'amend' | 'delete'>(null);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (loading) return <div className="flex justify-center py-16"><Spinner className="!h-8 !w-8" /></div>;
  if (error || !lb) return <Alert>{error || 'Not found'}</Alert>;

  const mine = lb.operatorId === user?.id;
  const canEdit = mine && can('logbook.create') && ['DRAFT', 'REJECTED'].includes(lb.status);
  const canReview = can('approval.review') && lb.status === 'SUBMITTED' && !mine;
  const canAmend = can('approval.amend') && lb.status === 'APPROVED';

  async function run() {
    setBusy(true); setErr('');
    try {
      if (action === 'delete') { await api(`/logbooks/${id}`, { method: 'DELETE' }); router.replace('/logbook?view=drafts'); return; }
      await api(`/approvals/${id}/${action}`, { method: 'POST', body: { remarks } });
      setAction(null); setRemarks(''); reload(); refreshCounts();
    } catch (e: any) { setErr(e.details?.[0]?.message || errMsg(e)); } finally { setBusy(false); }
  }

  // Group readings by parameter for display
  const groups: Record<number, { p: any; rows: any[] }> = {};
  lb.readings.forEach((r: any) => { (groups[r.parameterId] ||= { p: r.parameter, rows: [] }).rows.push(r); });
  const lastRejection = lb.history.find((h: any) => ['REJECTED', 'AMENDMENT_REOPENED'].includes(h.action));

  return (
    <>
      <PageHeader title={`Logbook #${lb.id}`} subtitle={`${lb.plant.name} · ${lb.equipment.name} · ${lb.shift.name} · ${fmtDate(lb.logDate)}`}
        actions={<>
          <StatusBadge status={lb.status} />
          {canEdit && lb.status === 'DRAFT' && <button className="btn-secondary" onClick={() => setAction('delete')}>Delete draft</button>}
          {canAmend && <button className="btn-secondary" onClick={() => setAction('amend')}>Reopen for amendment</button>}
          {canReview && <><button className="btn-danger" onClick={() => setAction('reject')}>Reject</button><button className="btn-success" onClick={() => setAction('approve')}>Approve</button></>}
        </>} />

      {lb.status === 'REJECTED' && lastRejection && <div className="mb-4"><Alert kind="error"><b>Returned for correction:</b> {lastRejection.remarks || 'No reason recorded'} <span className="text-xs">— {lastRejection.actor.fullName}, {fmtDateTime(lastRejection.createdAt)}</span></Alert></div>}
      {err && <div className="mb-4"><Alert>{err}</Alert></div>}

      {canEdit ? <LogbookForm logbook={lb} /> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="card lg:col-span-2">
            <div className="p-4 pb-2"><h2 className="font-semibold text-primary">Readings</h2></div>
            {Object.keys(groups).length === 0 ? <p className="p-4 text-sm text-slate-500">No readings recorded.</p> : (
              <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/70"><tr><th className="th">Parameter</th><th className="th">Time</th><th className="th">Value</th><th className="th">Expected</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.values(groups).flatMap(({ p, rows }) => rows.map((r, i) => (
                    <tr key={r.id} className={r.outOfRange ? 'bg-red-50/60' : ''}>
                      <td className="td font-medium">{i === 0 ? p.name : ''}</td><td className="td">{r.readingTime || '—'}</td>
                      <td className="td">{r.valueNumber ?? r.valueText} {p.unit}{r.outOfRange && <AlertTriangle className="ml-1 inline h-4 w-4 text-danger" aria-label="Out of range" />}</td>
                      <td className="td text-slate-400">{p.dataType === 'NUMBER' ? `${p.minValue ?? '—'} – ${p.maxValue ?? '—'}` : '—'}</td>
                    </tr>
                  )))}
                </tbody></table></div>
            )}
            {lb.remarks.length > 0 && <div className="border-t border-slate-100 p-4"><h3 className="mb-1 text-sm font-semibold">Remarks</h3>{lb.remarks.map((r: any) => <p key={r.id} className="text-sm text-slate-600">{r.remark} <span className="text-xs text-slate-400">— {r.user.fullName}, {fmtDateTime(r.createdAt)}</span></p>)}</div>}
          </section>
          <section className="space-y-5">
            <div className="card p-4 text-sm">
              <h2 className="mb-2 font-semibold text-primary">Details</h2>
              <dl className="space-y-1.5">
                <div className="flex justify-between"><dt className="text-slate-500">Operator</dt><dd>{lb.operator.fullName}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Submitted</dt><dd>{fmtDateTime(lb.submittedAt)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Reviewed by</dt><dd>{lb.reviewer?.fullName || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Reviewed</dt><dd>{fmtDateTime(lb.reviewedAt)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Created</dt><dd>{fmtDateTime(lb.createdAt)}</dd></div>
              </dl>
            </div>
            <div className="card p-4">
              <h2 className="mb-2 font-semibold text-primary">Approval history</h2>
              {lb.history.length === 0 ? <p className="text-sm text-slate-500">Not submitted yet.</p> : (
                <ol className="space-y-3">{lb.history.map((h: any) => (
                  <li key={h.id} className="text-sm"><div className="flex items-center justify-between"><StatusBadge status={h.action} /><span className="text-xs text-slate-400">{fmtDateTime(h.createdAt)}</span></div><p className="mt-1 text-slate-600">{h.actor.fullName}{h.remarks ? `: ${h.remarks}` : ''}</p></li>
                ))}</ol>
              )}
            </div>
          </section>
        </div>
      )}

      <ConfirmModal open={!!action} onClose={() => { setAction(null); setErr(''); }} busy={busy} onConfirm={run}
        danger={action === 'reject' || action === 'delete' || action === 'amend'}
        title={{ approve: 'Approve logbook entry', reject: 'Reject logbook entry', amend: 'Reopen approved entry', delete: 'Delete draft' }[action || 'approve']}
        confirmLabel={{ approve: 'Approve', reject: 'Reject', amend: 'Reopen', delete: 'Delete' }[action || 'approve']}
        message={action === 'delete' ? 'This permanently removes the draft.' : action === 'approve' ? 'Approving finalises the entry and disables normal editing.' : 'The operator is notified and the entry returns for correction.'}>
        {err && <Alert>{err}</Alert>}
        {action && action !== 'delete' && (
          <Field label={action === 'approve' ? 'Remarks (optional)' : 'Reason (required)'}><textarea className="input" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        )}
      </ConfirmModal>
    </>
  );
}
