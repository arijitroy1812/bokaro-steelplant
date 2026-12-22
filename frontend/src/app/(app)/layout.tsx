'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { cn } from '@/lib/utils';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, branding } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => { setCollapsed(localStorage.getItem('sidebarCollapsed') === '1'); }, []);
  useEffect(() => { setMobile(false); }, [pathname]);
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login');
    else if (user.mustChangePassword && pathname !== '/change-password') router.replace('/change-password');
  }, [user, loading, router, pathname]);

  if (loading || !user) return <div className="flex h-screen items-center justify-center"><Spinner className="!h-8 !w-8" /></div>;

  const toggle = () => setCollapsed((c) => { localStorage.setItem('sidebarCollapsed', c ? '0' : '1'); return !c; });
  return (
    <div className="min-h-screen">
      <Suspense fallback={null}>
        <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobile} onClose={() => setMobile(false)} />
      </Suspense>
      <div className={cn('flex min-h-screen flex-col transition-[padding]', collapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
        <Header onMenu={() => setMobile(true)} />
        <div className="bg-[#8B0000] px-4 py-1.5 text-center text-xs text-white print:hidden">Demo mode: sample data stored in this browser only. No backend is connected.</div>
        <main className="flex-1 p-3 sm:p-5"><Suspense fallback={<Spinner />}>{children}</Suspense></main>
        <footer className="border-t border-slate-200 bg-white px-5 py-3 text-xs text-slate-500">© {new Date().getFullYear()} {branding.company_name}. All rights reserved.</footer>
      </div>
    </div>
  );
}
