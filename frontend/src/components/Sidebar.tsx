'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronsLeft, ChevronsRight, LogOut, Search, Snowflake, X } from 'lucide-react';
import { NAV, NavItem } from '@/lib/nav';
import { useApp } from '@/lib/app-context';
import { cn } from '@/lib/utils';

export default function Sidebar({ collapsed, onToggle, mobileOpen, onClose }: { collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onClose: () => void }) {
  const { user, can, counts, logout, branding } = useApp();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState('');

  const isActive = (href?: string) => {
    if (!href) return false;
    const [p, query] = href.split('?');
    if (p !== pathname) return false;
    const want = new URLSearchParams(query || '');
    for (const [k, v] of want) if (sp.get(k) !== v) return false;
    return true;
  };

  const items = useMemo(() => {
    const ok = (i: NavItem) => !i.perms || can(...i.perms);
    const term = q.trim().toLowerCase();
    return NAV.filter(ok).map((i) => ({ ...i, children: i.children?.filter(ok) })).filter((i) => {
      if (!term) return true;
      return i.label.toLowerCase().includes(term) || i.children?.some((c) => c.label.toLowerCase().includes(term));
    }).map((i) => (term && i.children ? { ...i, children: i.children.filter((c) => c.label.toLowerCase().includes(term) || i.label.toLowerCase().includes(term)) } : i));
  }, [can, q]);

  const badge = (i: NavItem) => {
    const n = i.badge === 'approvals' ? counts.approvals : i.badge === 'notifications' ? counts.notifications : 0;
    return n > 0 ? <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{n > 99 ? '99+' : n}</span> : null;
  };

  const content = (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4">
        <Snowflake className="h-7 w-7 shrink-0 text-sky-300" />
        {!collapsed && <div className="min-w-0 flex-1"><p className="truncate text-base font-bold leading-tight">{branding.company_name.split(' ')[0].toUpperCase()}</p><p className="truncate text-xs text-white/70">Chiller Log Sheet</p></div>}
        <button onClick={onToggle} className="hidden rounded p-1 text-white/70 hover:bg-white/10 lg:block" aria-label="Collapse sidebar">{collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}</button>
        <button onClick={onClose} className="rounded p-1 text-white/70 hover:bg-white/10 lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>

      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-white/50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search menu" aria-label="Search menu"
              className="w-full rounded-lg bg-white/10 py-2 pl-8 pr-2 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30" />
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {items.map((i) => {
          const Icon = i.icon;
          const childActive = i.children?.some((c) => isActive(c.href));
          const expanded = !collapsed && (open[i.label] ?? childActive ?? false) || (!!q && !!i.children);
          const row = cn('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors', (isActive(i.href) || (childActive && !expanded)) ? 'bg-royal font-medium text-white' : 'text-white/85 hover:bg-white/10');
          return (
            <div key={i.label}>
              {i.href ? (
                <Link href={i.href} className={row} onClick={onClose} title={collapsed ? i.label : undefined}>
                  <Icon className="h-5 w-5 shrink-0" />{!collapsed && <span className="truncate">{i.label}</span>}{!collapsed && badge(i)}
                </Link>
              ) : (
                <button className={row} onClick={() => setOpen((o) => ({ ...o, [i.label]: !expanded }))} title={collapsed ? i.label : undefined} aria-expanded={expanded}>
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <><span className="truncate">{i.label}</span>{badge(i)}<ChevronDown className={cn('h-4 w-4 transition-transform', !i.badge && 'ml-auto', expanded && 'rotate-180')} /></>}
                </button>
              )}
              {expanded && i.children && (
                <div className="ml-5 mt-0.5 space-y-0.5 border-l border-white/15 pl-3">
                  {i.children.map((c) => (
                    <Link key={c.label} href={c.href!} onClick={onClose} className={cn('block rounded-md px-3 py-1.5 text-[13px]', isActive(c.href) ? 'bg-white/15 font-medium text-white' : 'text-white/70 hover:bg-white/10 hover:text-white')}>{c.label}</Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {items.length === 0 && <p className="px-3 py-4 text-sm text-white/60">No matching menu items</p>}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link href="/profile" onClick={onClose} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/10">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-royal text-sm font-semibold">{user?.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
          {!collapsed && <span className="min-w-0"><span className="block truncate text-sm font-medium">{user?.fullName}</span><span className="block truncate text-xs text-white/60">{user?.roleLabel}</span></span>}
        </Link>
        <button onClick={() => logout().then(() => (location.href = '/login'))} className={cn('mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 py-2 text-sm hover:bg-white/10')}>
          <LogOut className="h-4 w-4" />{!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-[width] lg:block', collapsed ? 'w-[72px]' : 'w-64')}>{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%]">{content}</aside>
        </div>
      )}
    </>
  );
}
