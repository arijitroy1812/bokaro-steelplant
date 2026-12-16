'use client';
import Link from 'next/link';
import { Bell, Building2, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '@/lib/app-context';

export default function Header({ onMenu }: { onMenu: () => void }) {
  const { user, selectedPlant, setSelectedPlant, counts, branding, can } = useApp();
  const [now, setNow] = useState('');
  useEffect(() => {
    const f = () => setNow(new Date().toLocaleString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
    f(); const t = setInterval(f, 30000); return () => clearInterval(t);
  }, []);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
      <button onClick={onMenu} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu className="h-6 w-6" /></button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-primary sm:text-base">{branding.app_name}</p>
        <p className="hidden truncate text-xs text-slate-500 sm:block">{branding.company_name}</p>
      </div>
      {user && user.plants.length > 0 && (
        <label className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
          <Building2 className="h-4 w-4 text-royal" />
          <select value={selectedPlant} onChange={(e) => setSelectedPlant(e.target.value)} aria-label="Select plant" className="bg-transparent pr-1 text-sm font-medium focus:outline-none">
            <option value="">All plants</option>
            {user.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      )}
      {can('notification.view') && (
        <Link href="/notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={`Notifications (${counts.notifications} unread)`}>
          <Bell className="h-5 w-5" />
          {counts.notifications > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{counts.notifications > 99 ? '99+' : counts.notifications}</span>}
        </Link>
      )}
      <p className="hidden whitespace-nowrap text-xs text-slate-600 md:block">{now}</p>
    </header>
  );
}
