'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, Field, PageHeader } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function Profile() {
  const { user, setUser } = useApp();
  const [f, setF] = useState({ fullName: user?.fullName || '', email: user?.email || '', mobile: user?.mobile || '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); setError('');
    try { const d = await api('/auth/me', { method: 'PUT', body: { fullName: f.fullName, email: f.email || null, mobile: f.mobile || null } }); setUser(d.user); setMsg('Profile updated.'); }
    catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  return (
    <>
      <PageHeader title="My profile" subtitle={`${user?.roleLabel} · ${user?.employeeId}`} actions={<Link href="/change-password" className="btn-secondary">Change password</Link>} />
      <form onSubmit={save} className="card max-w-xl space-y-3 p-5">
        {error && <Alert>{error}</Alert>}{msg && <Alert kind="success">{msg}</Alert>}
        <Field label="Username"><input className="input" disabled value={user?.username} /></Field>
        <Field label="Full name"><input className="input" required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Mobile"><input className="input" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></Field>
        <Field label="Assigned plants"><input className="input" disabled value={user?.plants.map((p) => p.name).join(', ') || 'None'} /></Field>
        <div className="flex justify-end"><button className="btn-primary">Save profile</button></div>
      </form>
    </>
  );
}
