export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
export const fmtDateTime = (d?: string | null) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
export const timeAgo = (d?: string | null) => {
  if (!d) return '—';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDateTime(d);
};
export const todayISO = () => new Intl.DateTimeFormat('en-CA').format(new Date());
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
