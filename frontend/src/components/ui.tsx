'use client';
import { X, Loader2, AlertCircle, CheckCircle2, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

const BADGE: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700', SUBMITTED: 'bg-amber-50 text-amber-700', APPROVED: 'bg-green-50 text-success', REJECTED: 'bg-red-50 text-danger',
  ACTIVE: 'bg-green-50 text-success', OPERATIONAL: 'bg-green-50 text-success', INACTIVE: 'bg-slate-100 text-slate-600', OFFLINE: 'bg-slate-100 text-slate-600',
  MAINTENANCE: 'bg-amber-50 text-amber-700', RESUBMITTED: 'bg-amber-50 text-amber-700', AMENDMENT_REOPENED: 'bg-red-50 text-danger',
};
const LABEL: Record<string, string> = { SUBMITTED: 'Pending approval', AMENDMENT_REOPENED: 'Reopened' };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', BADGE[status] || 'bg-slate-100 text-slate-700')}>
      {LABEL[status] || status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ')}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-primary sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = 'primary', icon: Icon }: { label: string; value: React.ReactNode; hint?: string; tone?: 'primary' | 'royal' | 'accent' | 'danger' | 'success'; icon?: any }) {
  const bar = { primary: 'bg-primary', royal: 'bg-royal', accent: 'bg-accent', danger: 'bg-danger', success: 'bg-success' }[tone];
  return (
    <div className="card relative overflow-hidden p-4">
      <span className={cn('absolute inset-y-0 left-0 w-1', bar)} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
          {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && <Icon className="h-5 w-5 text-slate-300" />}
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-royal', className)} />;
}

export function Empty({ text = 'Nothing to show yet.' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-sm text-slate-500">
      <Inbox className="h-7 w-7 text-slate-300" /> {text}
    </div>
  );
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'warn'; children: React.ReactNode }) {
  const s = { error: 'border-red-200 bg-red-50 text-danger', success: 'border-green-200 bg-green-50 text-success', warn: 'border-amber-200 bg-amber-50 text-amber-800' }[kind];
  const Icon = kind === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-sm', s)} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" /> <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={cn('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3">
          <h2 className="text-base font-semibold text-primary">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export type Column<T> = { key: string; label: string; render?: (row: T) => React.ReactNode; className?: string };

export function DataTable<T extends { id?: any }>({ columns, rows, loading, onRowClick, empty }: { columns: Column<T>[]; rows: T[]; loading?: boolean; onRowClick?: (r: T) => void; empty?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-100">
        <thead className="bg-slate-50/70">
          <tr>{columns.map((c) => <th key={c.key} className="th">{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={r.id ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cn(onRowClick && 'cursor-pointer hover:bg-slate-50')}>
              {columns.map((c) => <td key={c.key} className={cn('td', c.className)}>{c.render ? c.render(r) : String((r as any)[c.key] ?? '—')}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {loading && <div className="flex justify-center py-8"><Spinner /></div>}
      {!loading && rows.length === 0 && <Empty text={empty} />}
    </div>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 text-xs text-slate-500">
      <span>{total} record{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-2">
        <button className="btn-secondary !px-2.5 !py-1" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span>Page {page} of {pages}</span>
        <button className="btn-secondary !px-2.5 !py-1" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger, busy, onConfirm, onClose, children }: { open: boolean; title: string; message?: string; confirmLabel?: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void; children?: React.ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {message && <p className="mb-3 text-sm text-slate-600">{message}</p>}
      {children}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={onConfirm}>{busy && <Spinner className="!h-4 !w-4 !text-white" />}{confirmLabel}</button>
      </div>
    </Modal>
  );
}
