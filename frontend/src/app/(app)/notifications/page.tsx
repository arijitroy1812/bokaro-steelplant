'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Empty, PageHeader, Pagination, Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { cn, fmtDateTime } from '@/lib/utils';

export default function Notifications() {
  const router = useRouter();
  const { refreshCounts } = useApp();
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const { data, loading, reload } = useApi<any>('/notifications', { page, unread: unread ? 1 : '' });

  async function open(n: any) {
    if (!n.isRead) { await api(`/notifications/${n.id}/read`, { method: 'POST' }); refreshCounts(); }
    if (n.link) router.push(n.link); else reload();
  }
  return (
    <>
      <PageHeader title="Notifications" actions={<><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unread} onChange={(e) => { setUnread(e.target.checked); setPage(1); }} /> Unread only</label>
        <button className="btn-secondary" onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); reload(); refreshCounts(); }}>Mark all read</button></>} />
      <div className="card">
        {loading ? <div className="flex justify-center py-10"><Spinner /></div> : data?.items.length === 0 ? <Empty text="No notifications." /> : (
          <ul className="divide-y divide-slate-100">{data.items.map((n: any) => (
            <li key={n.id}><button onClick={() => open(n)} className={cn('flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50', !n.isRead && 'bg-royal/5')}>
              <Bell className={cn('mt-0.5 h-4 w-4 shrink-0', n.isRead ? 'text-slate-300' : 'text-royal')} />
              <span className="min-w-0 flex-1"><span className={cn('block text-sm', !n.isRead && 'font-semibold')}>{n.title}</span><span className="block text-sm text-slate-600">{n.message}</span><span className="text-xs text-slate-400">{fmtDateTime(n.createdAt)}</span></span>
            </button></li>
          ))}</ul>
        )}
        <Pagination page={data?.page || 1} pageSize={data?.pageSize || 20} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
