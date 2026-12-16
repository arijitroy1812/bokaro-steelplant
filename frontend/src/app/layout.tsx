import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/lib/app-context';

export const metadata: Metadata = {
  title: 'Shailja Chiller Log Sheet Management System',
  description: 'Digital logbook and monitoring platform for chiller plants',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={process.env.NEXT_PUBLIC_THEME || 'green'}>
      <body><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
