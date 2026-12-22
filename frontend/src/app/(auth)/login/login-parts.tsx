'use client';
import Image from 'next/image';
import type { ReactNode } from 'react';

/* ---------- icons (inline, no dependency) ---------- */
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
type IP = { className?: string };
export const IconUser = ({ className = 'h-5 w-5' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
export const IconTeam = ({ className = 'h-5 w-5' }: IP) => <svg viewBox="0 0 24 24" className={className} {...s}><circle cx="9" cy="8" r="3.5" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 14c3 0 5 2 5 5" /></svg>;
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

export type Role = 'employee' | 'supervisor';

export function LoginTabs({ value, onChange }: { value: Role; onChange: (r: Role) => void }) {
  const tabs = [
    { key: 'employee' as const, text: 'Employee Login', Icon: IconUser },
    { key: 'supervisor' as const, text: 'Supervisor Login', Icon: IconTeam },
  ];
  return (
    <div role="tablist" aria-label="Login type" className="mt-5 grid grid-cols-2 gap-2">
      {tabs.map(({ key, text, Icon }) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}
          className={`cp-tab flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-[0.92rem] font-semibold transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2474C6] ${
            value === key ? 'bg-[#2474C6] text-white shadow-[0_8px_18px_-8px_rgba(36,116,198,.9)]' : 'bg-[#E4EEFA] text-[#153B66] hover:bg-[#d6e5f7]'}`}>
          <Icon className="h-[1.15rem] w-[1.15rem]" />{text}
        </button>
      ))}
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
