'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Alert, Field } from '@/components/ui';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

function Form() {
  const token = useSearchParams().get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (password !== confirm) return setError('Passwords do not match');
    try { setMsg((await api('/auth/reset-password', { method: 'POST', body: { token, password } })).message); }
    catch (err: any) { setError(err.details?.[0]?.message || errMsg(err)); }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><h1 className="text-xl font-semibold text-primary">Reset password</h1><p className="text-sm text-slate-500">At least 8 characters, with a letter and a number.</p></div>
      {error && <Alert>{error}</Alert>}
      {msg && <Alert kind="success">{msg}</Alert>}
      {!token && <Alert>This reset link is missing its token.</Alert>}
      <Field label="New password"><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" /></Field>
      <Field label="Confirm password"><input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" /></Field>
      <button className="btn-primary w-full" disabled={!token || !!msg}>Update password</button>
      <p className="text-center text-sm"><Link href="/login" className="text-royal hover:underline">Back to sign in</Link></p>
    </form>
  );
}
export default function ResetPassword() { return <Suspense><Form /></Suspense>; }
