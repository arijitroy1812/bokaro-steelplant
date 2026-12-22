// DEMO BUILD: there is no backend. This module keeps the same exports as the real API client
// but answers every request from demo data held in the browser (localStorage).
// Use "Reset demo data" on the login page to restore the original sample data.
import { DB, addDays, seed, todayStr } from './mock/seed';

export class ApiError extends Error {
  status: number; details?: any;
  constructor(status: number, message: string, details?: any) { super(message); this.status = status; this.details = details; }
}
const KEY = 'shailja-demo-db-v1', SKEY = 'shailja-demo-session-v1';
let db: DB | null = null;
const load = (): DB => {
  if (db) return db;
  try { const s = localStorage.getItem(KEY); if (s) return (db = JSON.parse(s)); } catch { /* ignore */ }
  db = seed(); save(); return db!;
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full: keep in memory */ } };
export const resetDemo = () => { try { localStorage.removeItem(KEY); localStorage.removeItem(SKEY); } catch { /* ignore */ } db = null; };
const getSession = (): number | null => { try { return Number(localStorage.getItem(SKEY)) || null; } catch { return null; } };
const setSession = (id: number | null) => { try { id ? localStorage.setItem(SKEY, String(id)) : localStorage.removeItem(SKEY); } catch { /* ignore */ } };

export const setToken = (_t: string | null) => {};
export const getToken = () => (getSession() ? 'demo-token' : null);
export const refreshSession = async () => !!getSession();

const iso = (d: string) => `${d}T00:00:00.000Z`;
const nowIso = () => new Date().toISOString();
const err = (s: number, m: string, d?: any): never => { throw new ApiError(s, m, d); };
const page = (rows: any[], q: any, def = 20) => { const p = Math.max(1, Number(q.page) || 1), ps = Math.min(200, Number(q.pageSize) || def); return { items: rows.slice((p - 1) * ps, p * ps), total: rows.length, page: p, pageSize: ps }; };
const has = (u: any, ...p: string[]) => u.isSuper || p.some((x) => u.permissions.includes(x));
const need = (u: any, ...p: string[]) => { if (!has(u, ...p)) err(403, 'You do not have permission to do this'); };
const ci = (s: any, q: any) => String(s ?? '').toLowerCase().includes(String(q).toLowerCase());

function ctx(d: DB, u: any) {
  const role = d.roles.find((r: any) => r.id === u.roleId);
  const isSuper = role.name === 'SUPER_ADMIN';
  const plants = d.plants.filter((p: any) => !p.deletedAt && (isSuper || u.plantIds.includes(p.id)));
  return { id: u.id, employeeId: u.employeeId, username: u.username, fullName: u.fullName, email: u.email, mobile: u.mobile, roleId: u.roleId, roleName: role.name, roleLabel: role.label, isSuper,
    permissions: isSuper ? d.permissions.map((p: any) => p.code) : role.permissions, plantIds: isSuper ? null : plants.map((p: any) => p.id),
    plants: plants.map((p: any) => ({ id: p.id, code: p.code, name: p.name, status: p.status })), mustChangePassword: u.mustChangePassword };
}
const canPlant = (me: any, id: number) => me.isSuper || me.plantIds.includes(id);
const pref = (d: DB, id: number) => { const p = d.plants.find((x: any) => x.id === id); return p && { id: p.id, code: p.code, name: p.name }; };
const oor = (l: any) => l.readings.filter((r: any) => r.outOfRange).length;
const user = (d: DB, id: number) => d.users.find((u: any) => u.id === id);
const audit = (d: DB, me: any, action: string, module: string, recordId: any = null, newValues: any = null) => d.audit.push({ id: ++d.seq.a, userId: me?.id ?? null, action, module, recordId: recordId == null ? null : String(recordId), oldValues: null, newValues, ipAddress: '127.0.0.1', createdAt: nowIso() });
const notify = (d: DB, userIds: number[], type: string, title: string, message: string, link: string | null) => userIds.forEach((userId) => d.notifications.push({ id: ++d.seq.n, userId, type, title, message, link, createdAt: nowIso(), isRead: false }));
const reviewersOf = (d: DB, plantId: number, exclude: number) => d.users.filter((u: any) => u.isActive && u.id !== exclude && d.roles.find((r: any) => r.id === u.roleId).permissions.includes('approval.review') && u.plantIds.includes(plantId)).map((u: any) => u.id);

// ---- shaping ----
const eqRef = (d: DB, id: number) => { const e = d.equipment.find((x: any) => x.id === id); return { id: e.id, code: e.code, name: e.name }; };
const listLb = (d: DB, l: any) => ({ id: l.id, plantId: l.plantId, equipmentId: l.equipmentId, shiftId: l.shiftId, operatorId: l.operatorId, logDate: iso(l.logDate), status: l.status, createdAt: l.createdAt, updatedAt: l.updatedAt,
  submittedAt: l.submittedAt, reviewedAt: l.reviewedAt, plant: pref(d, l.plantId), equipment: eqRef(d, l.equipmentId), shift: d.shifts.find((s: any) => s.id === l.shiftId),
  operator: (({ id, fullName, employeeId }) => ({ id, fullName, employeeId }))(user(d, l.operatorId)), _count: { readings: oor(l) } });
const params = (d: DB, eid: number, onlyActive = false) => d.params.filter((p: any) => p.equipmentId === eid && (!onlyActive || p.isActive)).sort((a: any, b: any) => a.sortOrder - b.sortOrder || a.id - b.id);
const detail = (d: DB, l: any) => {
  const eq = d.equipment.find((e: any) => e.id === l.equipmentId), ps = params(d, eq.id, true), pm = Object.fromEntries(d.params.map((p: any) => [p.id, p]));
  const rv = user(d, l.reviewedById);
  return { ...listLb(d, l), equipment: { ...eq, category: d.categories.find((c: any) => c.id === eq.categoryId) || null, parameters: ps }, reviewer: rv && { id: rv.id, fullName: rv.fullName },
    readings: [...l.readings].sort((a, b) => a.parameterId - b.parameterId || a.readingTime.localeCompare(b.readingTime)).map((r) => ({ ...r, logbookId: l.id, parameter: pm[r.parameterId] })),
    remarks: [...l.remarks].reverse().map((r: any) => ({ ...r, user: { fullName: user(d, r.userId).fullName } })),
    history: l.history.map((h: any) => ({ ...h, actor: { fullName: user(d, h.actorId).fullName, employeeId: user(d, h.actorId).employeeId } })) };
};
const userShape = (d: DB, u: any) => { const r = d.roles.find((x: any) => x.id === u.roleId), s = user(d, u.supervisorId); const { password, plantIds, ...rest } = u;
  return { ...rest, role: { id: r.id, name: r.name, label: r.label }, plants: plantIds.map((id: number) => pref(d, id)).filter(Boolean), supervisor: s ? { id: s.id, fullName: s.fullName } : null }; };
const visibleLogbooks = (d: DB, me: any) => d.logbooks.filter((l: any) => canPlant(me, l.plantId) && (has(me, 'logbook.view') || (has(me, 'logbook.view_approved') && l.status === 'APPROVED') || (has(me, 'logbook.view_own') && l.operatorId === me.id)));
const visibleUsers = (d: DB, me: any) => d.users.filter((u: any) => me.isSuper || (!['SUPER_ADMIN', 'ADMIN'].includes(d.roles.find((r: any) => r.id === u.roleId).name) && u.plantIds.some((p: number) => me.plantIds.includes(p))));
const STATUS_LABEL: any = { DRAFT: 'Draft', SUBMITTED: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };
const fdt = (s?: string | null) => (s ? new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

// ---- reports ----
const TYPES: any = { daily: 'Daily Logbook Report', weekly: 'Weekly Report', monthly: 'Monthly Report', plant: 'Plant-wise Report', equipment: 'Equipment-wise Report', shift: 'Shift-wise Report',
  operator: 'Operator-wise Report', approval: 'Approval Report', missing: 'Missing Entry Report', rejected: 'Rejected Entry Report' };
const GROUP: any = { weekly: 'date', monthly: 'date', plant: 'plant', equipment: 'equipment', shift: 'shift', operator: 'operator', rejected: 'plant' };
function report(d: DB, me: any, type: string, q: any) {
  if (!TYPES[type]) err(404, 'Unknown report type');
  const t = todayStr();
  const def: any = { daily: [t, t], weekly: [addDays(t, -6), t], monthly: [`${t.slice(0, 8)}01`, t] }[type] || [addDays(t, -29), t];
  const from = q.from || def[0], to = q.to || def[1];
  if (from > to) err(422, 'From date must not be after To date');
  const n = (v: any) => (v ? Number(v) : undefined), f = { p: n(q.plantId), e: n(q.equipmentId), s: n(q.shiftId), o: n(q.operatorId) };
  const approvedOnly = !has(me, 'logbook.view');
  let lbs = d.logbooks.filter((l: any) => canPlant(me, l.plantId) && l.logDate >= from && l.logDate <= to && (!f.p || l.plantId === f.p) && (!f.e || l.equipmentId === f.e) && (!f.s || l.shiftId === f.s) && (!f.o || l.operatorId === f.o));
  if (approvedOnly) lbs = lbs.filter((l: any) => l.status === 'APPROVED'); else if (q.status) lbs = lbs.filter((l: any) => l.status === q.status);
  if (type === 'rejected') lbs = lbs.filter((l: any) => l.status === 'REJECTED');
  lbs.sort((a: any, b: any) => b.logDate.localeCompare(a.logDate) || b.id - a.id);
  const nm = (arr: any[], id?: number, k = 'name') => (id ? arr.find((x: any) => x.id === id)?.[k] : null) || 'All';
  const filterText = [['From', from], ['To', to], ['Plant', nm(d.plants, f.p)], ['Equipment', nm(d.equipment, f.e)], ['Shift', nm(d.shifts, f.s)], ['Operator', nm(d.users, f.o, 'fullName')], ['Approval status', approvedOnly ? 'Approved' : (STATUS_LABEL[q.status] || 'All')]];
  const res: any = { type, title: TYPES[type], from, to, filterText, columns: [], rows: [], summary: [], breakdown: null, truncated: false };
  if (type === 'approval') {
    const ids = new Set(lbs.map((l: any) => l.id)); const rows: any[] = [];
    d.logbooks.forEach((l: any) => ids.has(l.id) && l.history.forEach((h: any) => rows.push({ id: l.id, at: fdt(h.createdAt), ts: h.createdAt, action: h.action.replace(/_/g, ' '), plant: pref(d, l.plantId)!.name, equipment: eqRef(d, l.equipmentId).name, shift: d.shifts.find((s: any) => s.id === l.shiftId).name, date: l.logDate, actor: user(d, h.actorId).fullName, remarks: h.remarks || '' })));
    rows.sort((a, b) => b.ts.localeCompare(a.ts));
    res.columns = [['at', 'Date/time'], ['action', 'Action'], ['plant', 'Plant'], ['equipment', 'Equipment'], ['shift', 'Shift'], ['date', 'Log date'], ['actor', 'By'], ['remarks', 'Remarks']].map(([key, label]) => ({ key, label }));
    res.rows = rows; const c: any = {}; rows.forEach((r) => (c[r.action] = (c[r.action] || 0) + 1));
    res.summary = [{ label: 'Total events', value: rows.length }, ...Object.entries(c).map(([label, value]) => ({ label, value }))]; return res;
  }
  if (type === 'missing') {
    const have = new Set(d.logbooks.map((l: any) => `${l.equipmentId}|${l.shiftId}|${l.logDate}`));
    const eqs = d.equipment.filter((e: any) => !e.deletedAt && e.status !== 'OFFLINE' && canPlant(me, e.plantId) && (!f.p || e.plantId === f.p) && (!f.e || e.id === f.e));
    for (let day = from; day <= to && day <= t; day = addDays(day, 1)) for (const e of eqs) for (const s of d.shifts.filter((x: any) => x.isActive && (!f.s || x.id === f.s))) if (!have.has(`${e.id}|${s.id}|${day}`)) res.rows.push({ date: day, plant: pref(d, e.plantId)!.name, equipment: `${e.name} (${e.code})`, shift: s.name });
    res.rows = res.rows.slice(0, 2000);
    res.columns = [['date', 'Date'], ['plant', 'Plant'], ['equipment', 'Equipment'], ['shift', 'Shift']].map(([key, label]) => ({ key, label }));
    res.summary = [{ label: 'Missing entries', value: res.rows.length }]; return res;
  }
  res.columns = [['date', 'Date'], ['plant', 'Plant'], ['equipment', 'Equipment'], ['shift', 'Shift'], ['operator', 'Operator'], ['status', 'Status'], ['outOfRange', 'Out-of-range'], ['submittedAt', 'Submitted'], ['reviewedBy', 'Reviewed by'], ['reviewedAt', 'Reviewed at'], ...(type === 'rejected' ? [['reason', 'Rejection reason']] : [])].map(([key, label]) => ({ key, label }));
  res.rows = lbs.slice(0, 2000).map((l: any) => { const e = d.equipment.find((x: any) => x.id === l.equipmentId); return { id: l.id, date: l.logDate, plant: pref(d, l.plantId)!.name, equipment: `${e.name} (${e.code})`, shift: d.shifts.find((s: any) => s.id === l.shiftId).name,
    operator: user(d, l.operatorId).fullName, status: STATUS_LABEL[l.status], outOfRange: oor(l), submittedAt: fdt(l.submittedAt), reviewedBy: user(d, l.reviewedById)?.fullName || '', reviewedAt: fdt(l.reviewedAt),
    ...(type === 'rejected' && { reason: l.history.find((h: any) => h.action === 'REJECTED')?.remarks || '' }) }; });
  const c = (s: string) => res.rows.filter((r: any) => r.status === STATUS_LABEL[s]).length;
  res.summary = [{ label: 'Total entries', value: res.rows.length }, { label: 'Approved', value: c('APPROVED') }, { label: 'Pending', value: c('SUBMITTED') }, { label: 'Rejected', value: c('REJECTED') }, { label: 'Draft', value: c('DRAFT') }, { label: 'Out-of-range readings', value: res.rows.reduce((a: number, r: any) => a + r.outOfRange, 0) }];
  if (GROUP[type]) {
    const g = GROUP[type], m = new Map<any, any>();
    res.rows.forEach((r: any) => { const o = m.get(r[g]) || { group: r[g], total: 0, approved: 0, pending: 0, rejected: 0, draft: 0, outOfRange: 0 }; o.total++; o.outOfRange += r.outOfRange; const k = ({ Approved: 'approved', Pending: 'pending', Rejected: 'rejected' } as any)[r.status] || 'draft'; o[k]++; m.set(r[g], o); });
    res.breakdown = { title: `By ${g}`, columns: [['group', g[0].toUpperCase() + g.slice(1)], ['total', 'Total'], ['approved', 'Approved'], ['pending', 'Pending'], ['rejected', 'Rejected'], ['draft', 'Draft'], ['outOfRange', 'Out-of-range']].map(([key, label]) => ({ key, label })), rows: [...m.values()].sort((a, b) => String(a.group).localeCompare(String(b.group))) };
  }
  return res;
}

// ---- save a logbook (create / update) ----
function persist(d: DB, me: any, lb: any, eq: any, body: any) {
  const ps = params(d, eq.id, true), byId = new Map<number, any>(ps.map((p: any) => [p.id, p])), rows: any[] = [], errors: string[] = [], seen = new Set<string>();
  for (const r of body.readings || []) {
    const p = byId.get(r.parameterId); if (!p) { errors.push(`Parameter ${r.parameterId} does not belong to this equipment`); continue; }
    const v = String(r.value ?? '').trim(); if (!v) continue;
    const num = Number(v); if (!Number.isFinite(num)) { errors.push(`${p.name}: "${v}" is not a valid number`); continue; }
    const time = p.timeBased ? r.readingTime || '' : '';
    if (p.timeBased && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { errors.push(`${p.name}: a valid time (HH:MM) is required for each reading`); continue; }
    const k = `${p.id}|${time}`; if (seen.has(k)) { errors.push(`${p.name}: duplicate reading${time ? ` at ${time}` : ''}`); continue; } seen.add(k);
    rows.push({ id: ++d.seq.rd, parameterId: p.id, readingTime: time, valueNumber: num, valueText: null, outOfRange: (p.minValue != null && num < p.minValue) || (p.maxValue != null && num > p.maxValue) });
  }
  if (errors.length) err(422, 'Some readings are invalid', errors);
  const remark = (body.remark || '').trim(), out = rows.filter((r) => r.outOfRange).length;
  if (body.submit) {
    const have = new Set(rows.map((r) => r.parameterId)), missing = ps.filter((p: any) => p.isRequired && !have.has(p.id)).map((p: any) => `Missing: ${p.name}`);
    if (missing.length) err(422, 'Required readings are missing', missing);
    if (out > 0 && !remark && !lb.remarks.length) err(422, `${out} reading(s) are outside the configured range. Add a remark explaining them before submitting.`);
  }
  const resub = lb.status === 'REJECTED';
  lb.readings = rows; lb.updatedAt = nowIso();
  if (body.submit) { lb.status = 'SUBMITTED'; lb.submittedAt = nowIso(); lb.reviewedById = null; lb.reviewedAt = null; lb.history.unshift({ id: ++d.seq.hist, actorId: me.id, action: resub ? 'RESUBMITTED' : 'SUBMITTED', remarks: remark || null, createdAt: nowIso() }); }
  else if (lb.status !== 'REJECTED') lb.status = 'DRAFT';
  if (remark && lb.remarks[lb.remarks.length - 1]?.remark !== remark) lb.remarks.push({ id: ++d.seq.rem, userId: me.id, remark, createdAt: nowIso() });
  if (body.submit) { notify(d, reviewersOf(d, lb.plantId, me.id), 'LOGBOOK_SUBMITTED', resub ? 'Logbook resubmitted' : 'New logbook submitted', `${me.fullName} submitted ${eq.name} (${lb.logDate}) for approval.`, `/logbook/${lb.id}`);
    if (out) notify(d, reviewersOf(d, lb.plantId, me.id), 'EQUIPMENT_ALERT', 'Equipment alert', `${out} reading(s) out of range on ${eq.name} (${lb.logDate}).`, `/logbook/${lb.id}`); }
  audit(d, me, body.submit ? (resub ? 'LOGBOOK_RESUBMITTED' : 'LOGBOOK_SUBMITTED') : 'LOGBOOK_EDITED', 'LOGBOOK', lb.id);
  return { id: lb.id, status: lb.status, outOfRange: out };
}

function route(d: DB, method: string, path: string, q: any, b: any): any {
  const seg = path.split('/').filter(Boolean), [r0, r1, r2, r3] = seg, id = Number(r1), M = method;
  // ---- auth ----
  if (r0 === 'auth') {
    if (r1 === 'login') {
      const u = d.users.find((x: any) => x.username === b.identifier || x.employeeId === b.identifier);
      if (!u || u.password !== b.password) err(401, 'Invalid credentials');
      if (!u.isActive) err(403, 'This account is inactive. Contact your administrator.');
      u.lastLoginAt = nowIso(); setSession(u.id); audit(d, u, 'LOGIN', 'AUTH');
      return { accessToken: 'demo-token', user: ctx(d, u), redirectTo: '/dashboard' };
    }
    if (r1 === 'logout') { setSession(null); return { ok: true }; }
    if (r1 === 'forgot-password') return { message: 'Demo mode: no email is sent. If the account exists, a reset link would be emailed.' };
    if (r1 === 'reset-password') return { message: 'Demo mode: password reset is simulated.' };
  }
  const meRaw = user(d, getSession() as number);
  if (!meRaw || !meRaw.isActive) err(401, 'Not signed in');
  const me = ctx(d, meRaw);
  if (r0 === 'auth' && r1 === 'me') { if (M === 'PUT') { Object.assign(meRaw, { fullName: b.fullName, email: b.email, mobile: b.mobile }); return { user: ctx(d, meRaw) }; } return { user: me }; }
  if (r0 === 'auth' && r1 === 'change-password') { if (b.currentPassword !== meRaw.password) err(400, 'Current password is incorrect'); meRaw.password = b.newPassword; meRaw.mustChangePassword = false; return { ok: true }; }

  // ---- settings ----
  if (r0 === 'settings') { if (r1 === 'public') return { company_name: d.settings.company_name, app_name: d.settings.app_name }; if (M === 'PUT') { Object.assign(d.settings, b); audit(d, me, 'SETTINGS_UPDATED', 'SETTINGS'); } return d.settings; }

  // ---- dashboard ----
  if (r0 === 'dashboard') {
    const today = todayStr(), lbs = visibleLogbooks(d, me), plants = d.plants.filter((p: any) => !p.deletedAt && canPlant(me, p.id));
    const st = (s: string) => lbs.filter((l: any) => l.status === s).length;
    const sel = (l: any) => ({ id: l.id, logDate: iso(l.logDate), status: l.status, updatedAt: l.updatedAt, submittedAt: l.submittedAt, plant: pref(d, l.plantId), equipment: { name: eqRef(d, l.equipmentId).name }, shift: { name: d.shifts.find((s: any) => s.id === l.shiftId).name }, operator: { fullName: user(d, l.operatorId).fullName } });
    const eqs = d.equipment.filter((e: any) => !e.deletedAt && canPlant(me, e.plantId));
    const eqStatus: any = { OPERATIONAL: 0, MAINTENANCE: 0, OFFLINE: 0 }; eqs.forEach((e: any) => eqStatus[e.status]++);
    const plantStatus: any = { ACTIVE: 0, MAINTENANCE: 0, INACTIVE: 0 }; plants.forEach((p: any) => plantStatus[p.status]++);
    const since = addDays(today, -29), trendRows: any[] = [];
    for (let i = 0; i < 30; i++) { const day = addDays(since, i), row: any = { date: day }; plants.forEach((p: any) => { const c = lbs.filter((l: any) => l.plantId === p.id && l.logDate === day).length; if (c) row[p.name] = c; }); trendRows.push(row); }
    const months: any = {}; for (let i = 5; i >= 0; i--) { const dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - i); months[`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`] = { entries: 0, approved: 0 }; }
    lbs.forEach((l: any) => { const m = months[l.logDate.slice(0, 7)]; if (m) { m.entries++; if (l.status === 'APPROVED') m.approved++; } });
    const out: any = { role: me.roleName, kpis: { plants: plants.length, activePlants: plants.filter((p: any) => p.status === 'ACTIVE').length, equipment: eqs.length, totalEntries: lbs.length, todayEntries: lbs.filter((l: any) => l.logDate === today).length, pending: st('SUBMITTED'), approved: st('APPROVED'), rejected: st('REJECTED'), drafts: st('DRAFT') },
      plantCards: plants.map((p: any) => { const rows = lbs.filter((l: any) => l.plantId === p.id && l.logDate === today); const last = lbs.filter((l: any) => l.plantId === p.id).map((l: any) => l.updatedAt).sort().pop() || null;
        return { id: p.id, code: p.code, name: p.name, status: p.status, todayEntries: rows.length, todayApproved: rows.filter((l: any) => l.status === 'APPROVED').length, pending: rows.filter((l: any) => l.status === 'SUBMITTED').length, lastUpdated: last }; }),
      plantStatus, equipmentStatus: eqStatus, trend: { plants: plants.map((p: any) => p.name), rows: trendRows }, monthly: Object.entries(months).map(([month, v]: any) => ({ month, ...v })),
      pendingApprovals: has(me, 'approval.review') ? d.logbooks.filter((l: any) => l.status === 'SUBMITTED' && canPlant(me, l.plantId) && l.operatorId !== me.id).slice(0, 6).map(sel) : [],
      recentEntries: [...lbs].sort((a: any, b: any) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6).map(sel),
      notifications: d.notifications.filter((n: any) => n.userId === me.id).sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5) };
    out.recentActivities = has(me, 'audit.view') ? [...d.audit].reverse().slice(0, 8).map((a: any) => ({ id: String(a.id), text: `${a.action.replace(/_/g, ' ').toLowerCase()} — ${a.module.toLowerCase()}${a.userId ? ` by ${user(d, a.userId).fullName}` : ''}`, at: a.createdAt }))
      : lbs.flatMap((l: any) => l.history.map((h: any) => ({ id: String(h.id), text: `${h.action.replace(/_/g, ' ').toLowerCase()} by ${user(d, h.actorId).fullName} — ${eqRef(d, l.equipmentId).name} (${pref(d, l.plantId)!.name})`, at: h.createdAt }))).sort((a: any, b: any) => b.at.localeCompare(a.at)).slice(0, 8);
    if (has(me, 'logbook.create')) {
      const nowT = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date()), mine = d.logbooks.filter((l: any) => l.operatorId === me.id);
      const cur = d.shifts.find((s: any) => s.isActive && (s.startTime <= s.endTime ? nowT >= s.startTime && nowT < s.endTime : nowT >= s.startTime || nowT < s.endTime)) || null;
      out.operator = { currentShift: cur, drafts: mine.filter((l: any) => l.status === 'DRAFT').length, submitted: mine.filter((l: any) => l.status === 'SUBMITTED').length, rejected: mine.filter((l: any) => l.status === 'REJECTED').length, approved: mine.filter((l: any) => l.status === 'APPROVED').length, todayEntries: mine.filter((l: any) => l.logDate === today).length, assignedPlants: me.plants };
    }
    return out;
  }

  // ---- plants ----
  if (r0 === 'plants') {
    const live = d.plants.filter((p: any) => !p.deletedAt);
    if (!r1) {
      if (M === 'POST') { need(me, 'plant.create'); if (live.some((p: any) => p.code === b.code)) err(409, 'Plant code already exists'); const p = { id: ++d.seq.plant, ...b, status: b.status || 'ACTIVE', deletedAt: null }; d.plants.push(p); return p; }
      return { items: live.filter((p: any) => canPlant(me, p.id)).map((p: any) => ({ ...p, _count: { equipment: d.equipment.filter((e: any) => e.plantId === p.id && !e.deletedAt).length } })) };
    }
    if (!canPlant(me, id)) err(403, 'You do not have access to this plant');
    const p = live.find((x: any) => x.id === id); if (!p) err(404, 'Plant not found');
    if (r2 === 'users' && M === 'PUT') { need(me, 'plant.manage'); d.users.forEach((u: any) => { u.plantIds = u.plantIds.filter((x: number) => x !== id); if (b.userIds.includes(u.id)) u.plantIds.push(id); }); return { ok: true }; }
    if (M === 'PUT') { need(me, 'plant.manage'); Object.assign(p, b); return p; }
    if (M === 'DELETE') { need(me, 'plant.create'); p.deletedAt = nowIso(); p.status = 'INACTIVE'; return { ok: true }; }
    return { ...p, equipment: d.equipment.filter((e: any) => e.plantId === id && !e.deletedAt).map((e: any) => ({ ...e, category: d.categories.find((c: any) => c.id === e.categoryId) || null, _count: { parameters: params(d, e.id, true).length } })),
      assignments: d.users.filter((u: any) => u.plantIds.includes(id)).map((u: any) => ({ user: { id: u.id, fullName: u.fullName, employeeId: u.employeeId, isActive: u.isActive, role: (({ name, label }) => ({ name, label }))(d.roles.find((r: any) => r.id === u.roleId)) } })) };
  }

  // ---- equipment ----
  if (r0 === 'equipment') {
    need(me, 'equipment.view');
    if (r1 === 'categories') {
      if (!r2) { if (M === 'POST') { need(me, 'equipment.manage'); const c = { id: ++d.seq.cat, ...b }; d.categories.push(c); return c; } return { items: [...d.categories].sort((a: any, b: any) => a.name.localeCompare(b.name)).map((c: any) => ({ ...c, _count: { equipment: d.equipment.filter((e: any) => e.categoryId === c.id && !e.deletedAt).length } })) }; }
      const c = d.categories.find((x: any) => x.id === Number(r2)); if (!c) err(404, 'Category not found'); need(me, 'equipment.manage');
      if (M === 'DELETE') { if (d.equipment.some((e: any) => e.categoryId === c.id)) err(409, 'Category is in use by equipment'); d.categories.splice(d.categories.indexOf(c), 1); return { ok: true }; }
      Object.assign(c, b); return c;
    }
    if (r1 === 'parameters') { need(me, 'equipment.manage'); const p = d.params.find((x: any) => x.id === Number(r2)); if (!p) err(404, 'Parameter not found');
      if (M === 'DELETE') { const used = d.logbooks.some((l: any) => l.readings.some((r: any) => r.parameterId === p.id)); if (used) p.isActive = false; else d.params.splice(d.params.indexOf(p), 1); return { ok: true, deactivated: used }; }
      Object.assign(p, b); return p; }
    if (!r1) {
      if (M === 'POST') { need(me, 'equipment.manage'); if (!canPlant(me, b.plantId)) err(403, 'No access to this plant'); const e = { id: ++d.seq.eq, ...b, status: b.status || 'OPERATIONAL', deletedAt: null }; d.equipment.push(e); return e; }
      let items = d.equipment.filter((e: any) => !e.deletedAt && canPlant(me, e.plantId) && (!q.plantId || e.plantId === Number(q.plantId)) && (!q.search || ci(e.name, q.search) || ci(e.code, q.search)));
      return { items: items.map((e: any) => ({ ...e, plant: pref(d, e.plantId), category: d.categories.find((c: any) => c.id === e.categoryId) || null, _count: { parameters: params(d, e.id, true).length } })) };
    }
    const e = d.equipment.find((x: any) => x.id === id && !x.deletedAt); if (!e) err(404, 'Equipment not found'); if (!canPlant(me, e.plantId)) err(403, 'No access to this plant');
    if (r2 === 'parameters' && M === 'POST') { need(me, 'equipment.manage'); const p = { id: ++d.seq.p, equipmentId: e.id, dataType: 'NUMBER', isRequired: true, timeBased: false, sortOrder: 0, isActive: true, ...b }; d.params.push(p); return p; }
    if (M === 'PUT') { need(me, 'equipment.manage'); Object.assign(e, b); return e; }
    if (M === 'DELETE') { need(me, 'equipment.manage'); e.deletedAt = nowIso(); e.status = 'OFFLINE'; return { ok: true }; }
    return { ...e, plant: pref(d, e.plantId), category: d.categories.find((c: any) => c.id === e.categoryId) || null, parameters: params(d, e.id) };
  }

  // ---- shifts ----
  if (r0 === 'shifts') {
    if (r1 === 'assignments') {
      if (M === 'POST') { need(me, 'shift.manage'); const a = { id: ++d.seq.assign, ...b }; d.assignments.push(a); return a; }
      if (M === 'DELETE') { need(me, 'shift.manage'); d.assignments = d.assignments.filter((a: any) => a.id !== Number(r2)); return { ok: true }; }
      const mgr = has(me, 'shift.manage');
      return { items: d.assignments.filter((a: any) => canPlant(me, a.plantId) && (!q.date || a.assignedDate === q.date) && (!q.plantId || a.plantId === Number(q.plantId)) && (mgr || a.userId === me.id)).sort((a: any, b: any) => b.id - a.id)
        .map((a: any) => ({ ...a, assignedDate: iso(a.assignedDate), user: (({ id, fullName, employeeId }) => ({ id, fullName, employeeId }))(user(d, a.userId)), plant: pref(d, a.plantId), shift: d.shifts.find((s: any) => s.id === a.shiftId) })) };
    }
    if (M === 'POST') { need(me, 'shift.manage'); const s = { id: ++d.seq.shift, isActive: true, ...b }; d.shifts.push(s); return s; }
    if (M === 'PUT') { need(me, 'shift.manage'); const s = d.shifts.find((x: any) => x.id === id); Object.assign(s, b); return s; }
    return { items: [...d.shifts].sort((a: any, b: any) => a.startTime.localeCompare(b.startTime)) };
  }

  // ---- logbooks ----
  if (r0 === 'logbooks') {
    if (!r1) {
      if (M === 'POST') {
        need(me, 'logbook.create'); if (!canPlant(me, b.plantId)) err(403, 'No access to this plant');
        const eq = d.equipment.find((e: any) => e.id === b.equipmentId && e.plantId === b.plantId && !e.deletedAt); if (!eq) err(400, 'Equipment does not belong to the selected plant');
        if (b.logDate > todayStr()) err(422, 'Logbook date cannot be in the future');
        const dup = d.logbooks.find((l: any) => l.plantId === b.plantId && l.equipmentId === b.equipmentId && l.shiftId === b.shiftId && l.logDate === b.logDate); if (dup) err(409, 'An entry already exists for this plant, equipment, shift and date', { existingId: dup.id });
        const lb: any = { id: ++d.seq.lb, plantId: b.plantId, equipmentId: b.equipmentId, shiftId: b.shiftId, logDate: b.logDate, operatorId: me.id, status: 'DRAFT', createdAt: nowIso(), updatedAt: nowIso(), submittedAt: null, reviewedById: null, reviewedAt: null, readings: [], remarks: [], history: [] };
        const out = persist(d, me, lb, eq, b); d.logbooks.push(lb); return out;
      }
      let rows = visibleLogbooks(d, me).filter((l: any) => (!q.plantId || l.plantId === Number(q.plantId)) && (!q.equipmentId || l.equipmentId === Number(q.equipmentId)) && (!q.shiftId || l.shiftId === Number(q.shiftId)) && (!q.operatorId || l.operatorId === Number(q.operatorId))
        && (q.mine !== '1' || l.operatorId === me.id) && (!q.status || String(q.status).split(',').includes(l.status)) && (!q.date || l.logDate === q.date) && (!q.from || l.logDate >= q.from) && (!q.to || l.logDate <= q.to)
        && (!q.search || ci(eqRef(d, l.equipmentId).name, q.search) || ci(pref(d, l.plantId)!.name, q.search) || ci(user(d, l.operatorId).fullName, q.search)));
      rows = rows.sort((a: any, b: any) => b.logDate.localeCompare(a.logDate) || b.id - a.id);
      const p = page(rows, q); return { ...p, items: p.items.map((l: any) => listLb(d, l)) };
    }
    const lb = visibleLogbooks(d, me).find((l: any) => l.id === id); if (!lb) err(404, 'Logbook entry not found');
    if (M === 'GET') return detail(d, lb);
    need(me, 'logbook.create'); if (lb.operatorId !== me.id) err(403, 'Only the operator who created this entry can edit it');
    if (!['DRAFT', 'REJECTED'].includes(lb.status)) err(409, `A ${lb.status.toLowerCase()} entry can no longer be edited`);
    if (M === 'DELETE') { if (lb.status !== 'DRAFT') err(409, 'Only drafts can be deleted'); d.logbooks.splice(d.logbooks.indexOf(lb), 1); return { ok: true }; }
    return persist(d, me, lb, d.equipment.find((e: any) => e.id === lb.equipmentId), b);
  }

  // ---- approvals ----
  if (r0 === 'approvals') {
    if (r1 === 'pending-count') return { count: d.logbooks.filter((l: any) => l.status === 'SUBMITTED' && canPlant(me, l.plantId) && l.operatorId !== me.id).length };
    if (r1 === 'history') {
      need(me, 'approval.view', 'approval.review'); const rows: any[] = [];
      d.logbooks.filter((l: any) => canPlant(me, l.plantId) && (!q.plantId || l.plantId === Number(q.plantId))).forEach((l: any) => l.history.forEach((h: any) => (!q.action || h.action === q.action) && rows.push({ ...h, actor: { fullName: user(d, h.actorId).fullName, employeeId: user(d, h.actorId).employeeId },
        logbook: { id: l.id, logDate: iso(l.logDate), plant: { name: pref(d, l.plantId)!.name }, equipment: { name: eqRef(d, l.equipmentId).name }, shift: { name: d.shifts.find((s: any) => s.id === l.shiftId).name } } })));
      return page(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), q);
    }
    need(me, 'approval.review', 'approval.amend'); const lb = d.logbooks.find((l: any) => l.id === id); if (!lb) err(404, 'Logbook entry not found'); if (!canPlant(me, lb.plantId)) err(403, 'No access to this plant');
    const remarks = (b?.remarks || '').trim(), eq = eqRef(d, lb.equipmentId);
    const go = (expected: string, status: string, action: string, title: string, type: string, mandatory: boolean) => {
      if (lb.status !== expected) err(409, `Entry is ${lb.status.toLowerCase()}; expected ${expected.toLowerCase()}`);
      if (mandatory && !remarks) err(422, 'Validation failed', [{ message: 'A reason is required' }]);
      if (action !== 'AMENDMENT_REOPENED' && lb.operatorId === me.id) err(403, `You cannot ${r2} your own entry`);
      Object.assign(lb, { status, reviewedById: me.id, reviewedAt: nowIso(), updatedAt: nowIso() }); lb.history.unshift({ id: ++d.seq.hist, actorId: me.id, action, remarks: remarks || null, createdAt: nowIso() });
      notify(d, [lb.operatorId], type, title, `${eq.name} (${lb.logDate}) — ${me.fullName}${remarks ? `: ${remarks}` : ''}`, `/logbook/${lb.id}`); audit(d, me, `LOGBOOK_${action}`, 'LOGBOOK', lb.id); return { ok: true, status };
    };
    if (r2 === 'approve') return go('SUBMITTED', 'APPROVED', 'APPROVED', 'Logbook approved', 'LOGBOOK_APPROVED', false);
    if (r2 === 'reject') return go('SUBMITTED', 'REJECTED', 'REJECTED', 'Logbook rejected: correction needed', 'LOGBOOK_REJECTED', true);
    if (r2 === 'amend') return go('APPROVED', 'REJECTED', 'AMENDMENT_REOPENED', 'Approved entry reopened for amendment', 'LOGBOOK_REJECTED', true);
  }

  // ---- notifications ----
  if (r0 === 'notifications') {
    const mine = d.notifications.filter((n: any) => n.userId === me.id);
    if (r1 === 'unread-count') return { count: mine.filter((n: any) => !n.isRead).length };
    if (r1 === 'read-all') { mine.forEach((n: any) => (n.isRead = true)); return { ok: true }; }
    if (r2 === 'read') { const n = mine.find((x: any) => x.id === id); if (n) n.isRead = true; return { ok: true }; }
    return page(mine.filter((n: any) => q.unread !== '1' || !n.isRead).sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt)), q);
  }

  // ---- users & roles ----
  if (r0 === 'roles') {
    if (r1 === 'permissions') { need(me, 'role.manage'); return { items: d.permissions }; }
    if (!r1) {
      if (M === 'POST') { need(me, 'role.manage'); const r = { id: ++d.seq.role, ...b, isSystem: false, permissions: [] }; d.roles.push(r); return r; }
      need(me, 'user.view', 'role.manage'); return { items: d.roles.filter((r: any) => me.isSuper || !['SUPER_ADMIN', 'ADMIN'].includes(r.name)).map((r: any) => ({ ...r, _count: { users: d.users.filter((u: any) => u.roleId === r.id).length } })) };
    }
    need(me, 'role.manage'); const r = d.roles.find((x: any) => x.id === id); if (!r) err(404, 'Role not found');
    if (r2 === 'permissions') { if (r.name === 'SUPER_ADMIN') err(400, 'Super Admin permissions cannot be changed'); r.permissions = b.permissions; return { ok: true }; }
    if (M === 'DELETE') { if (r.isSystem) err(400, 'System roles cannot be deleted'); if (d.users.some((u: any) => u.roleId === r.id)) err(409, 'Role is assigned to users'); d.roles.splice(d.roles.indexOf(r), 1); return { ok: true }; }
  }
  if (r0 === 'users') {
    need(me, 'user.view');
    if (!r1) {
      if (M === 'POST') {
        need(me, 'user.manage'); if (d.users.some((u: any) => u.username === b.username)) err(409, 'Username already exists'); if (d.users.some((u: any) => u.employeeId === b.employeeId)) err(409, 'Employee ID already exists');
        const { password, ...rest } = b; const u = { id: ++d.seq.user, ...rest, password, isActive: b.isActive ?? true, mustChangePassword: false, lastLoginAt: null, createdAt: nowIso(), plantIds: b.plantIds || [] }; d.users.push(u); audit(d, me, 'USER_CREATED', 'USER', u.id); return userShape(d, u);
      }
      const rows = visibleUsers(d, me).filter((u: any) => (!q.roleId || u.roleId === Number(q.roleId)) && (!q.plantId || u.plantIds.includes(Number(q.plantId))) && (!q.status || u.isActive === (q.status === 'active'))
        && (!q.search || ['fullName', 'username', 'employeeId', 'email'].some((k) => ci(u[k], q.search)))).sort((a: any, b: any) => a.fullName.localeCompare(b.fullName));
      const p = page(rows, q); return { ...p, items: p.items.map((u: any) => userShape(d, u)) };
    }
    const u = visibleUsers(d, me).find((x: any) => x.id === id); if (!u) err(404, 'User not found');
    if (r2 === 'activity') return { items: [...d.audit].reverse().filter((a: any) => a.userId === id).slice(0, 100) };
    if (r2 === 'status') { need(me, 'user.manage'); if (id === me.id) err(400, 'You cannot change your own status'); u.isActive = b.isActive; return { ok: true }; }
    if (r2 === 'reset-password') { need(me, 'user.manage'); const t = `Tmp${Math.random().toString(16).slice(2, 10)}9`; u.password = t; return { temporaryPassword: t }; }
    if (M === 'PUT') { need(me, 'user.manage'); const { plantIds, ...rest } = b; Object.assign(u, rest, { plantIds: plantIds || [] }); return userShape(d, u); }
    return userShape(d, u);
  }

  // ---- audit logs ----
  if (r0 === 'audit-logs') {
    need(me, 'audit.view');
    const rows = [...d.audit].reverse().filter((a: any) => (!q.module || a.module === q.module) && (!q.action || ci(a.action, q.action)) && (!q.userId || a.userId === Number(q.userId)) && (!q.from || a.createdAt.slice(0, 10) >= q.from) && (!q.to || a.createdAt.slice(0, 10) <= q.to));
    const p = page(rows, q, 25); return { ...p, items: p.items.map((a: any) => ({ ...a, user: a.userId ? { fullName: user(d, a.userId).fullName, employeeId: user(d, a.userId).employeeId } : null })) };
  }

  // ---- reports ----
  if (r0 === 'reports') {
    need(me, 'report.view');
    if (r1 === 'filters') return { plants: d.plants.filter((p: any) => !p.deletedAt && canPlant(me, p.id)).map(({ id, name, code }: any) => ({ id, name, code })), equipment: d.equipment.filter((e: any) => !e.deletedAt && canPlant(me, e.plantId)).map(({ id, name, code, plantId }: any) => ({ id, name, code, plantId })),
      shifts: d.shifts.map(({ id, name }: any) => ({ id, name })), operators: d.users.filter((u: any) => d.roles.find((r: any) => r.id === u.roleId).permissions.includes('logbook.create') && (me.isSuper || u.plantIds.some((p: number) => me.plantIds.includes(p)))).map(({ id, fullName }: any) => ({ id, fullName })), types: TYPES };
    return report(d, me, r1, q);
  }
  return err(404, `Demo API: ${M} /${path} is not available`);
}

const qparams = (query?: Record<string, any>) => Object.fromEntries(Object.entries(query || {}).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; query?: Record<string, any> } = {}): Promise<T> {
  await new Promise((r) => setTimeout(r, 120)); // feel like a network call
  const d = load();
  try {
    const out = route(d, (opts.method || 'GET').toUpperCase(), path, qparams(opts.query), JSON.parse(JSON.stringify(opts.body ?? {})));
    if ((opts.method || 'GET') !== 'GET') save();
    return JSON.parse(JSON.stringify(out));
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.startsWith('/auth/login') && typeof window !== 'undefined' && !location.pathname.startsWith('/login')) location.href = '/login';
    throw e;
  }
}

// Excel export: builds a real .xls (HTML table) file in the browser. PDF: opens the print dialog.
export async function downloadFile(path: string, query: Record<string, any>, filename: string) {
  const d = load(); const me0 = user(d, getSession() as number); if (!me0) err(401, 'Not signed in');
  const me = ctx(d, me0); need(me, 'report.export');
  const type = path.split('/')[2], rep = report(d, me, type, qparams(query));
  if (query.format === 'pdf') { window.print(); return; }
  const esc = (v: any) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const table = (cols: any[], rows: any[]) => `<table border="1"><tr>${cols.map((c) => `<th style="background:#8B0000;color:#fff">${esc(c.label)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c.key])}</td>`).join('')}</tr>`).join('')}</table>`;
  const html = `<html><head><meta charset="utf-8"></head><body><h2>${esc(d.settings.company_name)}</h2><h3>${esc(rep.title)}</h3>${rep.filterText.map(([k, v]: string[]) => `<div>${esc(k)}: ${esc(v)}</div>`).join('')}<br>`
    + `<table border="1">${rep.summary.map((s: any) => `<tr><td>${esc(s.label)}</td><td>${esc(s.value)}</td></tr>`).join('')}</table><br>${rep.breakdown ? table(rep.breakdown.columns, rep.breakdown.rows) + '<br>' : ''}${table(rep.columns, rep.rows)}</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel' }));
  const a = document.createElement('a'); a.href = url; a.download = filename.replace(/\.xlsx$/, '.xls'); a.click(); URL.revokeObjectURL(url);
  audit(d, me0, 'REPORT_EXPORTED', 'REPORT', type); save();
}
