'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert, Spinner } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { errMsg } from '@/lib/utils';
import { resetDemo } from '@/lib/api';
import { DEMO_ACCOUNTS } from '@/lib/mock/seed';
import {
  BrandHeader, FooterBar, HeroSection, IconEnter, LoginCard, LoginTabs, PasswordInput,
  SecurityNotice, UsernameInput, type Role,
} from './login-parts'; // move login-parts.tsx to components/login/ if you prefer

// Demo login helper: only shows when NEXT_PUBLIC_DEMO_LOGIN=true in .env.local.
// It just fills the form; sign-in still goes through your real login API.

function friendlyError(err: unknown) {
  const m = errMsg(err);
  return /network|failed to fetch|timeout|ECONN/i.test(m) ? 'Cannot reach the server. Check your connection and try again.' : m;
}

export default function LoginPage() {
  const { login, user, loading } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<Role>('employee');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && user && !busy) router.replace('/dashboard'); }, [user, loading, busy, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await login(identifier.trim(), password, remember);
      router.replace('/dashboard');
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="login-root fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-[#F4F7FC] lg:overflow-y-hidden">
      <style>{`
        @keyframes lp-rise { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:none } }
        @keyframes lp-float { 0%,100% { transform:translateY(0) } 50% { transform:translateY(-14px) } }
        @keyframes lp-bar { 0% { transform:translateX(-100%) } 100% { transform:translateX(300%) } }
        .lp-rise { animation: lp-rise .7s cubic-bezier(.2,.7,.2,1) both }
        .lp-float { animation: lp-float 10s ease-in-out infinite }
        .login-bar { animation: lp-bar 3.2s ease-in-out infinite }
        .lp-mask-x { -webkit-mask-image: linear-gradient(to right, transparent 0, #000 38%); mask-image: linear-gradient(to right, transparent 0, #000 38%) }
        .lp-mask-y { -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 32%); mask-image: linear-gradient(to bottom, transparent 0, #000 32%) }
        @media (max-height: 720px) {
          .cp-card { padding: 16px 24px }
          .cp-logo { display: none }
          .cp-title { font-size: 1.6rem }
          .cp-in { padding-top: 10px; padding-bottom: 10px }
          .cp-tab { padding-top: 9px; padding-bottom: 9px }
          .cp-note { padding-top: 7px; padding-bottom: 7px }
          .cp-gap > * + * { margin-top: 10px !important }
        }
        @media (prefers-reduced-motion: reduce) { .lp-rise, .lp-float, .login-bar { animation: none } }
      `}</style>

      {/* background */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#e3f1ff] via-[#f4f9ff] to-white" />
      <div className="pointer-events-none absolute inset-y-0 bottom-0 right-0 hidden w-[68%] md:block lp-mask-x">
        <div className="lp-mask-y absolute bottom-0 left-0 right-0 h-[74%] bg-cover bg-[center_20%]" style={{ backgroundImage: "url('/chiller-plant.jpg')" }} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-[#0B2850] via-[#153B66]/70 to-transparent" />
      <svg className="lp-float pointer-events-none absolute -right-10 -top-10 h-56 w-[26rem] sm:h-64" viewBox="0 0 420 260" fill="none" aria-hidden>
        <path d="M120 0C170 70 300 110 420 90V0H120Z" fill="#F39A24" /><path d="M200 0C250 55 340 80 420 70V0H200Z" fill="#153B66" opacity=".85" />
      </svg>
      <svg className="pointer-events-none absolute bottom-0 left-0 hidden h-40 w-[30rem] sm:block" viewBox="0 0 480 160" fill="none" aria-hidden>
        <path d="M0 40C120 60 210 130 300 160H0V40Z" fill="#F39A24" /><path d="M0 85C100 95 170 135 230 160H0V85Z" fill="#153B66" />
      </svg>

      {/* content */}
      <div className="relative z-10 mx-auto grid min-h-full max-w-[1500px] grid-rows-[auto_1fr_auto] lg:h-full">
        <div className="px-5 pt-5 sm:px-8 lg:px-12"><BrandHeader /></div>

        <main className="grid min-h-0 items-center gap-6 px-5 py-4 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-12">
          <HeroSection />
          <h1 className="text-[1.9rem] font-extrabold leading-tight text-[#153B66] sm:text-4xl lg:hidden">
            Smart Monitoring. <span className="text-[#F39A24]">Better Performance.</span>
          </h1>

          <section className="lp-rise mx-auto w-full max-w-[560px] lg:ml-auto lg:mr-0">
            <LoginCard>
              <LoginTabs value={role} onChange={(r) => { setRole(r); setError(''); }} />
              <form onSubmit={submit} noValidate={false} className="cp-gap mt-4 space-y-4">
                {error && <Alert>{error}</Alert>}
                <UsernameInput label={role === 'supervisor' ? 'Supervisor ID / Username' : 'Employee ID / Username'} value={identifier} onChange={setIdentifier} />
                <PasswordInput value={password} onChange={setPassword} show={showPw} onToggle={() => setShowPw((v) => !v)} />
                <div className="flex items-center justify-between text-sm">
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-800">
                    <input type="checkbox" className="h-4 w-4 rounded accent-[#2474C6]" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember Me
                  </label>
                  <Link href="/forgot-password" className="font-semibold text-[#2474C6] hover:underline">Forgot Password?</Link>
                </div>
                <div className="rounded-xl border border-dashed border-[#2474C6]/50 bg-[#2474C6]/5 p-2.5">
                  <p className="mb-1.5 text-xs font-semibold text-[#153B66]">Demo accounts (tap to fill)</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DEMO_ACCOUNTS.map((a) => (
                      <button key={a.user} type="button" onClick={() => { setIdentifier(a.user); setPassword(a.pass); setError(''); }}
                        className="rounded-lg bg-white px-2 py-1.5 text-left text-xs font-semibold text-[#2474C6] shadow-sm transition hover:bg-[#2474C6]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2474C6]">
                        {a.label}<span className="block font-normal text-slate-500">{a.user} / {a.pass}</span>
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => { resetDemo(); setError('Demo data restored.'); }} className="mt-1.5 text-xs text-slate-500 underline">Reset demo data</button>
                </div>
                <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#2474C6] to-[#153B66] py-3.5 text-[1.1rem] font-semibold text-white shadow-lg shadow-[#153B66]/30 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2474C6]">
                  {busy ? <Spinner className="!h-5 !w-5 !text-white" /> : <IconEnter />}{busy ? 'Signing in…' : 'Login'}
                </button>
                <SecurityNotice />
              </form>
            </LoginCard>
          </section>
        </main>

        <FooterBar />
      </div>
    </div>
  );
}