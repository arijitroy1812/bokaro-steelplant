'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, Field, PageHeader, Spinner } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { cn, errMsg } from '@/lib/utils';

const TABS = [['general', 'General'], ['company', 'Company'], ['logbook', 'Logbook'], ['notifications', 'Notifications']];
const Toggle = ({ label, v, set }: { label: string; v: string; set: (x: string) => void }) => (
  <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">{label}<input type="checkbox" checked={v === 'true'} onChange={(e) => set(String(e.target.checked))} /></label>
);

export default function Settings() {
  const tab = useSearchParams().get('tab') || 'general';
  const { data, reload } = useApi<any>('/settings');
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (data) setS(data); }, [data]);
  if (!s) return <Spinner />;
  const set = (k: string) => (v: string) => setS({ ...s, [k]: v });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); setError('');
    try { await api('/settings', { method: 'PUT', body: s }); setMsg('Settings saved. Reload the page to refresh branding.'); reload(); } catch (err) { setError(errMsg(err)); }
  }
  return (
    <>
      <PageHeader title="Settings" />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">{TABS.map(([k, l]) => <Link key={k} href={`/settings?tab=${k}`} className={cn('whitespace-nowrap border-b-2 px-4 py-2 text-sm', tab === k ? 'border-royal font-medium text-royal' : 'border-transparent text-slate-500')}>{l}</Link>)}</div>
      <form onSubmit={save} className="card max-w-2xl space-y-3 p-5">
        {error && <Alert>{error}</Alert>}{msg && <Alert kind="success">{msg}</Alert>}
        {tab === 'general' && <><Field label="Application name"><input className="input" value={s.app_name} onChange={(e) => set('app_name')(e.target.value)} /></Field></>}
        {tab === 'company' && <><Field label="Company name"><input className="input" value={s.company_name} onChange={(e) => set('company_name')(e.target.value)} /></Field><Field label="Address"><textarea className="input" rows={2} value={s.company_address} onChange={(e) => set('company_address')(e.target.value)} /></Field><Field label="Contact"><input className="input" value={s.company_contact} onChange={(e) => set('company_contact')(e.target.value)} /></Field></>}
        {tab === 'logbook' && <><Toggle label="Require a remark when readings are out of range" v={s.require_remark_out_of_range} set={set('require_remark_out_of_range')} /><p className="text-xs text-slate-500">Reading fields and ranges are configured per equipment under Plant Management → Equipment Management.</p></>}
        {tab === 'notifications' && <><Toggle label="Notify reviewers of new submissions" v={s.notify_new_submission} set={set('notify_new_submission')} /><Toggle label="Notify about missing logbook entries" v={s.notify_missing_logbook} set={set('notify_missing_logbook')} /><Toggle label="Notify about equipment alerts" v={s.notify_equipment_alert} set={set('notify_equipment_alert')} /></>}
        <div className="flex justify-end"><button className="btn-primary">Save settings</button></div>
      </form>
    </>
  );
}
