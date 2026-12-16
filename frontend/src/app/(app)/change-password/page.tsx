'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Field, PageHeader } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function ChangePassword() {
  const { user, setUser } = useApp();
  const router = useRouter();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (f.newPassword !== f.confirm) return setError('New passwords do not match');
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      if (user) setUser({ ...user, mustChangePassword: false });
      router.replace('/dashboard');
    } catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  return (
    <>
      <PageHeader title="Change password" subtitle={user?.mustChangePassword ? 'You must set a new password before continuing.' : undefined} />
      <form onSubmit={save} className="card max-w-md space-y-3 p-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Current password"><input className="input" type="password" required autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
        <Field label="New password" hint="At least 8 characters, with a letter and a number."><input className="input" type="password" required autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
        <Field label="Confirm new password"><input className="input" type="password" required autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <div className="flex justify-end"><button className="btn-primary">Update password</button></div>
      </form>
    </>
  );
}
