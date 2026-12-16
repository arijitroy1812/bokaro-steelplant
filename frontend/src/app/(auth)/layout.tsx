import { Snowflake } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-primary to-primary/90 p-4">
      <div className="mb-6 flex items-center gap-3 text-white">
        <Snowflake className="h-10 w-10 text-sky-300" />
        <div>
          <p className="text-2xl font-bold leading-tight">SHAILJA</p>
          <p className="text-sm text-white/75">Chiller Log Sheet Management System</p>
        </div>
      </div>
      <div className="card w-full max-w-md p-6 sm:p-8">{children}</div>
    </div>
  );
}
