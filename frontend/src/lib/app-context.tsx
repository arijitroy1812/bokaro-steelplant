'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, refreshSession, setToken } from './api';

export type Plant = { id: number; code: string; name: string; status: string };
export type User = {
  id: number; employeeId: string; username: string; fullName: string; email: string | null; mobile: string | null;
  roleName: string; roleLabel: string; isSuper: boolean; permissions: string[]; plants: Plant[]; mustChangePassword: boolean;
};

type Ctx = {
  user: User | null; loading: boolean; branding: { company_name: string; app_name: string };
  can: (...perms: string[]) => boolean;
  login: (identifier: string, password: string, remember: boolean) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
  selectedPlant: string; setSelectedPlant: (id: string) => void;
  counts: { approvals: number; notifications: number }; refreshCounts: () => void;
};
const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlant, setSel] = useState('');
  const [counts, setCounts] = useState({ approvals: 0, notifications: 0 });
  const [branding, setBranding] = useState({ company_name: 'Shailja', app_name: 'Chiller Log Sheet' });

  const can = useCallback((...perms: string[]) => !!user && (user.isSuper || perms.some((p) => user.permissions.includes(p))), [user]);

  useEffect(() => {
    (async () => {
      if (await refreshSession()) {
        try { setUser((await api('/auth/me')).user); } catch { /* not signed in */ }
      }
      setSel(localStorage.getItem('selectedPlant') || '');
      setLoading(false);
    })();
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!user) return;
    const [n, a] = await Promise.all([
      user.isSuper || user.permissions.includes('notification.view') ? api('/notifications/unread-count').catch(() => ({ count: 0 })) : { count: 0 },
      user.isSuper || user.permissions.includes('approval.review') ? api('/approvals/pending-count').catch(() => ({ count: 0 })) : { count: 0 },
    ]);
    setCounts({ notifications: n.count, approvals: a.count });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refreshCounts();
    api('/settings/public').then(setBranding).catch(() => {});
    const t = setInterval(refreshCounts, 60000);
    return () => clearInterval(t);
  }, [user, refreshCounts]);

  const value = useMemo<Ctx>(() => ({
    user, loading, branding, can, setUser, counts, refreshCounts, selectedPlant,
    setSelectedPlant: (id) => { setSel(id); localStorage.setItem('selectedPlant', id); },
    login: async (identifier, password, remember) => {
      const d = await api('/auth/login', { method: 'POST', body: { identifier, password, remember } });
      setToken(d.accessToken); setUser(d.user);
      return d.user;
    },
    logout: async () => {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      setToken(null); setUser(null);
    },
  }), [user, loading, branding, can, counts, refreshCounts, selectedPlant]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
