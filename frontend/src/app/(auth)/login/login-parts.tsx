'use client';
import Image from 'next/image';
import type { ReactNode } from 'react';

/* ---------- icons (inline, no dependency) ---------- */
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
type IP = { className?: string };
export const IconUser = ({ className = 'h-5 w-5' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
export const IconLock = ({ className = 'h-5 w-5' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>;
export const IconEye = ({ off, className = 'h-5 w-5' }: IP & { off?: boolean }) => <svg viewBox="0 0 24 24" className={className} {...s}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</svg>;
export const IconShieldCheck = ({ className = 'h-6 w-6' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>;
export const IconEnter = ({ className = 'h-5 w-5' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><path d="M14 4h5v16h-5M3 12h11M10 8l4 4-4 4" /></svg>;
const IconChart = () => <svg viewBox="0 0 24 24" className="h-6 w-6" {...s}><path d="M3 20h18M5 16v-4M10 16V8M15 16v-6M20 16V5" /></svg>;
const IconBolt = () => <svg viewBox="0 0 24 24" className="h-6 w-6" {...s}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>;
const IconReport = () => <svg viewBox="0 0 24 24" className="h-6 w-6" {...s}><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 17v-3M12 17v-5M15 17v-2" /></svg>;
const Flag = () => (
  <svg viewBox="0 0 30 20" className="h-4 w-6 rounded-[2px] shadow-sm" aria-hidden>
    <rect width="30" height="7" fill="#FF9933" /><rect y="7" width="30" height="6" fill="#fff" /><rect y="13" width="30" height="7" fill="#138808" />
    <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" strokeWidth=".7" />
  </svg>
);

/* ---------- brand ---------- */
export function BrandMark({ size = 56 }: { size?: number }) {
  return <Image src="/shailja-logo.png" alt="Shailja snowflake logo" width={size} height={size} priority style={{ width: size, height: size }} />;
}

export function BrandHeader() {
  return (
    <header className="flex items-center gap-3 sm:gap-4">
      <BrandMark size={52} />
      <div className="leading-none">
        <div className="text-[1.7rem] font-extrabold tracking-tight text-[#153B66] sm:text-[2rem]">SHAILJA</div>
        <div className="mt-1 text-[0.95rem] font-semibold text-[#153B66]">Chiller Log Sheet</div>
      </div>
      <div className="mx-2 hidden h-11 w-px bg-[#153B66]/25 md:block" />
      <p className="hidden max-w-[12rem] text-[0.95rem] leading-snug text-slate-600 md:block">Digital Logbook for Chiller Plant Management</p>
      <Image src="/sail-logo.png" alt="SAIL" width={56} height={56} className="ml-auto h-12 w-12 rounded-lg bg-white p-1 shadow-md sm:h-14 sm:w-14" priority />
    </header>
  );
}

/* ---------- hero ---------- */
const FEATURES = [
  { Icon: IconChart, text: 'Real-Time Monitoring', color: '#2474C6' },
  { Icon: IconShieldCheck, text: 'Secure & Reliable', color: '#2474C6' },
  { Icon: IconBolt, text: 'Efficient Operations', color: '#F39A24' },
  { Icon: IconReport, text: 'Comprehensive Reports', color: '#2474C6' },
];

export function FeatureHighlights() {
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-3">
      {FEATURES.map(({ Icon, text, color }) => (
        <li key={text} className="flex w-[5.6rem] flex-col items-center gap-2 text-center text-[0.8rem] font-semibold leading-tight text-[#153B66]">
          <span className="grid h-[3.4rem] w-[3.4rem] place-items-center rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(21,59,102,.35)] ring-1 ring-[#2474C6]/10" style={{ color }}><Icon /></span>
          {text}
        </li>
      ))}
    </ul>
  );
}

export function HeroSection() {
  return (
    <section className="hidden min-h-0 flex-col justify-center lg:flex">
      <h1 className="font-extrabold leading-[1.04] tracking-tight" style={{ fontSize: 'clamp(2.2rem, min(8.4vh, 4.7vw), 4.6rem)' }}>
        <span className="block text-[#153B66]">Smart Monitoring.</span>
        <span className="block text-[#F39A24]">Better Performance.</span>
      </h1>
      <p className="mt-[2.2vh] max-w-[26rem] text-[clamp(1rem,2.6vh,1.3rem)] leading-relaxed text-slate-700">
        A centralized digital logbook system for managing 8 chiller plants efficiently.
      </p>
      <div className="mt-[3.4vh]"><FeatureHighlights /></div>
      <div className="mt-[4vh] inline-flex w-fit items-center gap-4 rounded-2xl bg-[#0B2850]/90 px-6 py-3.5 text-sm font-semibold text-white shadow-xl backdrop-blur-sm">
        <span>8 Plants</span><i className="h-4 w-px bg-white/35" />
        <span>100% Digital</span><i className="h-4 w-px bg-white/35" />
        <span>24x7 Monitoring</span>
      </div>
    </section>
  );
}

/* ---------- login card pieces ---------- */
export function LoginCard({ children }: { children: ReactNode }) {
  return (
    <div className="cp-card w-full rounded-[28px] border border-white/80 bg-white/65 p-7 shadow-[0_24px_70px_-20px_rgba(11,40,80,.5)] backdrop-blur-xl sm:p-9">
      <div className="cp-logo mb-3 flex items-center justify-center gap-3">
        <BrandMark size={52} />
        <div className="leading-none">
          <div className="text-[1.7rem] font-extrabold tracking-tight text-[#153B66]">SHAILJA</div>
          <div className="mt-1 text-[0.95rem] font-semibold text-[#153B66]">Chiller Log Sheet</div>
        </div>
      </div>
      <div className="text-center">
        <h2 className="cp-title text-[2rem] font-extrabold tracking-tight text-[#0B2850]">Welcome Back!</h2>
        <p className="mt-1 text-[0.95rem] text-slate-600">Sign in to continue to your account</p>
        <div className="mx-auto mt-3 flex h-[3px] w-full overflow-hidden rounded-full bg-slate-300/50">
          <span className="login-bar block h-full w-1/3 bg-gradient-to-r from-[#2474C6] to-[#F39A24]" />
        </div>
      </div>
      {children}
    </div>
  );
}

const fieldCls = 'cp-in flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-[0.95rem] text-slate-500 transition-all duration-200 focus-within:border-[#2474C6] focus-within:ring-4 focus-within:ring-[#2474C6]/15';
const inputCls = 'w-full bg-transparent text-[1rem] text-slate-900 outline-none placeholder:text-slate-400';

export function UsernameInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <span className={fieldCls}>
        <IconUser />
        <input className={inputCls} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="username" required autoFocus />
      </span>
    </label>
  );
}

export function PasswordInput({ value, onChange, show, onToggle }: { value: string; onChange: (v: string) => void; show: boolean; onToggle: () => void }) {
  return (
    <label className="block">
      <span className="sr-only">Password</span>
      <span className={fieldCls}>
        <IconLock />
        <input className={inputCls} type={show ? 'text' : 'password'} placeholder="Password" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="current-password" required />
        <button type="button" onClick={onToggle} aria-label={show ? 'Hide password' : 'Show password'} className="rounded p-1 text-slate-500 transition hover:text-[#2474C6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2474C6]">
          <IconEye off={show} />
        </button>
      </span>
    </label>
  );
}

export function SecurityNotice() {
  return (
    <div className="cp-note flex items-center justify-center gap-3 rounded-xl bg-white/75 px-4 py-3 shadow-sm ring-1 ring-white">
      <span className="text-[#218653]"><IconShieldCheck /></span>
      <div className="leading-tight">
        <div className="text-[0.92rem] font-bold text-[#153B66]">Authorized Access Only</div>
        <div className="text-xs text-slate-500">Keep your credentials secure</div>
      </div>
    </div>
  );
}

export function FooterBar() {
  return (
    <footer className="relative z-10 grid items-center gap-1 px-5 py-2.5 text-center text-[0.72rem] text-white/95 sm:px-8 lg:grid-cols-3 lg:text-[0.78rem]">
      <span className="lg:text-left">© 2026 Shailja Enterprises. All rights reserved.</span>
      <span className="flex items-center justify-center gap-2"><Flag />Powered by Digital Innovation</span>
      <span className="lg:text-right">Industrial Excellence • Digital India</span>
    </footer>
  );
}
```[cite: 1]

### `page.tsx`

```tsx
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
  BrandHeader, FooterBar, HeroSection, IconEnter, LoginCard, PasswordInput,
  SecurityNotice, UsernameInput,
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
              <form onSubmit={submit} noValidate={false} className="cp-gap mt-4 space-y-4">
                {error && <Alert>{error}</Alert>}
                <UsernameInput label="Employee ID / Username" value={identifier} onChange={setIdentifier} />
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
