'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, Field } from '@/components/ui';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export default function ForgotPassword() {
  const [identifier, setIdentifier] = useState('');
  const [done, setDone] = useState<{ message: string; devResetLink?: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { setDone(await api('/auth/forgot-password', { method: 'POST', body: { identifier } })); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><h1 className="text-xl font-semibold text-primary">Forgot password</h1><p className="text-sm text-slate-500">Enter your employee ID, username or email.</p></div>
      {error && <Alert>{error}</Alert>}
      {done && <Alert kind="success">{done.message}{done.devResetLink && <> Development link: <Link className="underline" href={done.devResetLink.replace(/^https?:\/\/[^/]+/, '')}>open reset page</Link></>}</Alert>}
      <Field label="Employee ID / Username / Email"><input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required /></Field>
      <button className="btn-primary w-full" disabled={busy}>Send reset link</button>
      <p className="text-center text-sm"><Link href="/login" className="text-royal hover:underline">Back to sign in</Link></p>
    </form>
  );
}
