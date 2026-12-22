// Demo data for the Shailja Chiller Log Sheet. Everything is generated in the browser.
export type DB = any;

const PERMS: [string, string, string][] = [
  ['dashboard.view', 'Dashboard', 'View dashboard'],
  ['plant.view', 'Plants', 'View plants'], ['plant.create', 'Plants', 'Create / deactivate plants'], ['plant.manage', 'Plants', 'Edit assigned plants and their users'],
  ['equipment.view', 'Equipment', 'View equipment'], ['equipment.manage', 'Equipment', 'Manage equipment, categories and reading parameters'],
  ['shift.view', 'Shifts', 'View shifts'], ['shift.manage', 'Shifts', 'Manage shifts and assignments'],
  ['logbook.create', 'Logbook', 'Create, edit and submit own logbook entries'], ['logbook.view', 'Logbook', 'View all logbook entries of assigned plants'],
  ['logbook.view_approved', 'Logbook', 'View approved entries only'], ['logbook.view_own', 'Logbook', 'View own entries'],
  ['approval.view', 'Approvals', 'View approval history'], ['approval.review', 'Approvals', 'Approve / reject submitted entries'], ['approval.amend', 'Approvals', 'Reopen approved entries for amendment'],
  ['report.view', 'Reports', 'View reports'], ['report.export', 'Reports', 'Export reports to Excel/PDF'],
  ['user.view', 'Users', 'View users'], ['user.manage', 'Users', 'Create, edit, deactivate users'], ['role.manage', 'Users', 'Manage roles and permissions'],
  ['notification.view', 'Notifications', 'View notifications'], ['audit.view', 'Audit', 'View audit logs'], ['settings.manage', 'Settings', 'Manage system settings'],
];
const ROLE_DEFS: [string, string, string, string[]][] = [
  ['SUPER_ADMIN', 'Administration', 'Full access to all plants; creates plant-wise users', PERMS.map((p) => p[0])],
  ['ADMIN', 'Admin', 'Manages assigned plants and users', ['dashboard.view', 'plant.view', 'plant.manage', 'equipment.view', 'equipment.manage', 'shift.view', 'shift.manage', 'logbook.view', 'approval.view', 'report.view', 'report.export', 'user.view', 'user.manage', 'notification.view', 'audit.view']],
  ['SUPERVISOR', 'Supervisor', 'Reviews and approves operator entries', ['dashboard.view', 'plant.view', 'equipment.view', 'shift.view', 'logbook.view', 'approval.view', 'approval.review', 'report.view', 'report.export', 'notification.view']],
  ['OPERATOR', 'Operator', 'Records readings for assigned plants', ['dashboard.view', 'plant.view', 'equipment.view', 'shift.view', 'logbook.create', 'logbook.view_own', 'notification.view']],
  ['VIEWER', 'BSL Viewer', 'View only: all plants, no fill / approve / download', ['dashboard.view', 'plant.view', 'logbook.view_approved', 'report.view', 'notification.view']],
];

export const DEMO_ACCOUNTS = [
  { label: 'Operator', user: 'operator', pass: 'operator123' },
  { label: 'Supervisor', user: 'supervisor', pass: 'super123' },
  { label: 'Administration', user: 'admin', pass: 'shailja123' },
  { label: 'BSL Viewer', user: 'bslviewer', pass: 'bsl123' },
];

const PLANTS: [string, string, string][] = [
  ['CASTER', 'Caster', 'Caster Chiller'], ['BOF', 'BOF', 'BOF Chiller'], ['PLTCM', 'PLTCM', 'PLTCM Chiller'], ['HDGL', 'HDGL', 'HDGL Chiller'],
  ['TLIL', 'TLIL', 'TLIL Chiller'], ['CCS', 'CCS', 'CCS Chiller'], ['PKGAC', 'Package AC', 'Package AC units'], ['CENAC', 'Central AC', 'Central AC units'],
];
// chillers, chillerPumps, condPumps, ctFans, transferPumps, tank, condCircuit
const CFG: Record<string, any> = {
  CASTER: { ch: [1, 2, 3], cp: 3, dp: 3, fan: 2, tank: 1, circ: 1 },
  BOF: { ch: [1, 2, 3], cp: 3, dp: 3, fan: 2, tank: 1, circ: 1 },
  PLTCM: { ch: [1, 3, 4], circ: 1 },
  HDGL: { ch: [1, 3], fan: 2 },
  TLIL: { ch: [1, 2], cp: 2, dp: 2, fan: 1, tank: 1, circ: 1 },
  CCS: { ch: [1, 2], cp: 2, dp: 3, fan: 3, tp: 2, tank: 1 },
  PKGAC: { ac: ['Package AC Unit 1', 'Package AC Unit 2', 'Package AC Unit 3'] },
  CENAC: { ac: ['Central AC Unit 1', 'Central AC Unit 2'] },
};

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const todayStr = () => new Intl.DateTimeFormat('en-CA').format(new Date());
export const addDays = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export function seed(): DB {
  const R = rng(20260221);
  const now = new Date();
  const ago = (min: number) => new Date(now.getTime() - min * 60000).toISOString();
  const db: DB = { seq: { lb: 0, rd: 0, hist: 0, rem: 0, n: 0, a: 0, eq: 0, p: 0 }, settings: {
    company_name: 'Shailja Enterprises', app_name: 'Digital Logbook for Chiller Unit, Package AC and Central AC', company_address: 'Bokaro Steel Plant (BSL) - ACVS', company_contact: '',
    notify_new_submission: 'true', notify_missing_logbook: 'true', notify_equipment_alert: 'true', require_remark_out_of_range: 'true', allow_future_dated_entries: 'false' } };

  db.permissions = PERMS.map(([code, module, description], i) => ({ id: i + 1, code, module, description }));
  db.roles = ROLE_DEFS.map(([name, label, description, permissions], i) => ({ id: i + 1, name, label, description, isSystem: true, permissions }));
  db.plants = PLANTS.map(([code, name, description], i) => ({ id: i + 1, code, name, location: 'Bokaro Steel Plant', description, status: code === 'HDGL' ? 'MAINTENANCE' : 'ACTIVE', deletedAt: null }));
  db.categories = ['Chiller', 'Pump', 'Cooling Tower Fan', 'Water Tank', 'Condenser Water Circuit', 'AC Unit'].map((name, i) => ({ id: i + 1, name, description: name === 'Chiller' ? 'Chiller units (2 compressors each)' : null }));
  db.shifts = [{ id: 1, name: 'A Shift', startTime: '07:00', endTime: '15:00', isActive: true }, { id: 2, name: 'B Shift', startTime: '15:00', endTime: '23:00', isActive: true }, { id: 3, name: 'C Shift', startTime: '23:00', endTime: '07:00', isActive: true }];

  const U = (id: number, employeeId: string, username: string, password: string, fullName: string, roleId: number, plantIds: number[], extra: any = {}) =>
    ({ id, employeeId, username, password, fullName, email: `${username}@shailja.demo`, mobile: null, roleId, isActive: true, supervisorId: null, plantIds, lastLoginAt: ago(300), createdAt: ago(60 * 24 * 90), mustChangePassword: false, ...extra });
  const all = db.plants.map((p: any) => p.id);
  db.users = [
    U(1, 'ADM001', 'admin', 'shailja123', 'Shailja Administrator', 1, all),
    U(2, 'SUP001', 'supervisor', 'super123', 'Rakesh Kumar (Supervisor)', 3, [1, 2]),
    U(3, 'OPR001', 'operator', 'operator123', 'Amit Sharma (Operator)', 4, [1, 2], { supervisorId: 2 }),
    U(4, 'BSL001', 'bslviewer', 'bsl123', 'BSL Viewer', 5, all),
    U(5, 'SUP002', 'supervisor2', 'super123', 'Sunil Mahato (Supervisor)', 3, [3, 4, 5, 6, 7, 8]),
    U(6, 'OPR002', 'pltcm.operator', 'operator123', 'Vijay Singh (PLTCM)', 4, [3], { supervisorId: 5 }),
    U(7, 'OPR003', 'tlil.operator', 'operator123', 'Pradeep Oraon (TLIL)', 4, [5], { supervisorId: 5 }),
    U(8, 'OPR004', 'ccs.operator', 'operator123', 'Manoj Prasad (CCS)', 4, [6], { supervisorId: 5 }),
    U(9, 'OPR005', 'ac.operator', 'operator123', 'Sanjay Yadav (Package/Central AC)', 4, [7, 8], { supervisorId: 5 }),
    U(10, 'OPR006', 'hdgl.operator', 'operator123', 'Deepak Kumar (HDGL)', 4, [4], { supervisorId: 5 }),
  ];
  const opFor: Record<number, number> = { 1: 3, 2: 3, 3: 6, 4: 10, 5: 7, 6: 8, 7: 9, 8: 9 };
  const supFor: Record<number, number> = { 1: 2, 2: 2, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 };

  db.equipment = []; db.params = [];
  const addEq = (plantId: number, categoryId: number, name: string, code: string, params: any[]) => {
    const id = ++db.seq.eq;
    db.equipment.push({ id, plantId, categoryId, name, code, description: null, status: 'OPERATIONAL', deletedAt: null });
    params.forEach(([pname, unit, min, max, req], i) => db.params.push({ id: ++db.seq.p, equipmentId: id, name: pname, unit, dataType: 'NUMBER', minValue: min, maxValue: max, isRequired: req !== false, timeBased: true, sortOrder: i + 1, isActive: true }));
  };
  const chillerP = (n: number) => { const c = (k: number) => [[`Compressor ${k} Current`, 'A', 40, 120], [`Compressor ${k} Oil Pressure`, 'bar', 2, 6]]; return [['Chilled Water Inlet Temp', '°C', 8, 16], ['Chilled Water Outlet Temp', '°C', 5, 10], ['Chilled Water Pressure', 'bar', 2, 6], ['Condenser Water Inlet Temp', '°C', 25, 36], ['Condenser Water Outlet Temp', '°C', 28, 40], ...c(1), ...c(2)]; };
  db.plants.forEach((pl: any) => {
    const c = CFG[pl.code]; const id = pl.id; const code = (s: string) => `${pl.code}-${s}`;
    (c.ch || []).forEach((n: number) => addEq(id, 1, `Chiller ${n}`, code(`CH${n}`), chillerP(n)));
    if (c.cp) addEq(id, 2, 'Chiller Pumps', code('CHP'), Array.from({ length: c.cp }, (_, i) => [`Chiller Pump ${i + 1} Ampere`, 'A', 20, 80]));
    if (c.dp) addEq(id, 2, 'Condenser Pumps', code('CDP'), Array.from({ length: c.dp }, (_, i) => [`Condenser Pump ${i + 1} Ampere`, 'A', 25, 90]));
    if (c.fan) addEq(id, 3, 'CT Fans', code('CTF'), Array.from({ length: c.fan }, (_, i) => [`CT Fan ${i + 1} Ampere`, 'A', 10, 45]));
    if (c.tp) addEq(id, 2, 'Transfer Pumps', code('TRP'), Array.from({ length: c.tp }, (_, i) => [`Transfer Pump ${i + 1} Ampere`, 'A', 8, 40]));
    if (c.tank) addEq(id, 4, 'Water Tank WT-01', code('WT01'), [['Water Tank Level (WT-01)', '%', 40, 95]]);
    if (c.circ) addEq(id, 5, 'Condenser Water Circuit', code('CWC'), [['Circuit 1 Temp', '°C', 25, 38, false], ['Circuit 1 Pressure', 'bar', 1, 5, false]]);
    (c.ac || []).forEach((n: string, i: number) => addEq(id, 6, n, code(`AC${i + 1}`), [['Supply Air Temp', '°C', 10, 18], ['Return Air Temp', '°C', 20, 28], ['Compressor Current', 'A', 15, 60], ['Chilled Water Pressure', 'bar', 2, 6]]));
  });

  // ---- logbooks ----
  db.logbooks = []; db.notifications = []; db.audit = [];
  const slots: Record<number, string[]> = { 1: ['07:00', '09:00', '11:00', '13:00'], 2: ['15:00', '17:00', '19:00', '21:00'], 3: ['23:00', '01:00', '03:00', '05:00'] };
  const today = todayStr();
  const hhmm = (d = now) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const nowT = hhmm();
  const shiftStarted = (sid: number) => (sid === 1 ? nowT >= '07:00' : sid === 2 ? nowT >= '15:00' : nowT >= '23:00' || nowT < '07:00');
  let counter = 0;
  db.plants.forEach((pl: any) => {
    const days = pl.code === 'CASTER' || pl.code === 'BOF' ? 6 : 2;
    const eqs = db.equipment.filter((e: any) => e.plantId === pl.id);
    for (let d = days - 1; d >= 0; d--) {
      const date = addDays(today, -d);
      for (const sh of db.shifts) {
        if (d === 0 && !shiftStarted(sh.id)) continue;
        for (const eq of eqs) {
          const params = db.params.filter((p: any) => p.equipmentId === eq.id);
          counter++;
          let status = 'APPROVED';
          if (d === 0) status = sh.id === 1 ? (counter % 3 === 0 ? 'DRAFT' : 'SUBMITTED') : 'DRAFT';
          else if (d === 1 && sh.id === 3) status = counter % 4 === 0 ? 'SUBMITTED' : 'APPROVED';
          if (counter % 29 === 0 && d > 0 && d < 3) status = 'REJECTED';
          const operatorId = opFor[pl.id], reviewerId = supFor[pl.id];
          const id = ++db.seq.lb;
          const baseTs = new Date(`${date}T${sh.startTime}:00`).getTime() + 6 * 3600000;
          const sub = new Date(Math.min(baseTs, now.getTime() - 600000)).toISOString();
          const readings: any[] = [];
          for (const p of params) {
            for (const t of slots[sh.id]) {
              if (d === 0 && sh.id === 1 && t > nowT) continue;
              const mid = ((p.minValue ?? 0) + (p.maxValue ?? 0)) / 2, span = ((p.maxValue ?? 0) - (p.minValue ?? 0)) / 2;
              let v = mid + (R() - 0.5) * span * 1.1;
              if (R() < 0.012) v = (p.maxValue ?? mid) + span * 0.1 + R();
              v = Math.round(v * 10) / 10;
              readings.push({ id: ++db.seq.rd, parameterId: p.id, readingTime: t, valueNumber: v, valueText: null, outOfRange: v < p.minValue || v > p.maxValue });
            }
          }
          const lb: any = { id, plantId: pl.id, equipmentId: eq.id, shiftId: sh.id, logDate: date, operatorId, status, createdAt: sub, updatedAt: sub, submittedAt: status === 'DRAFT' ? null : sub, reviewedById: null, reviewedAt: null, readings, remarks: [], history: [] };
          if (readings.some((r) => r.outOfRange)) lb.remarks.push({ id: ++db.seq.rem, userId: operatorId, remark: 'Reading slightly high; monitored, returned to normal.', createdAt: sub });
          const H = (actorId: number, action: string, remarks: string | null, at: string) => lb.history.push({ id: ++db.seq.hist, actorId, action, remarks, createdAt: at });
          if (status !== 'DRAFT') H(operatorId, 'SUBMITTED', null, sub);
          if (status === 'APPROVED') { lb.reviewedById = reviewerId; lb.reviewedAt = new Date(new Date(sub).getTime() + 3600000).toISOString(); lb.updatedAt = lb.reviewedAt; H(reviewerId, 'APPROVED', null, lb.reviewedAt); }
          if (status === 'REJECTED') { lb.reviewedById = reviewerId; lb.reviewedAt = new Date(new Date(sub).getTime() + 3600000).toISOString(); lb.updatedAt = lb.reviewedAt; H(reviewerId, 'REJECTED', 'Slot 09:00 reading looks wrong. Please re-check and resubmit.', lb.reviewedAt); }
          lb.history.reverse();
          db.logbooks.push(lb);
        }
      }
    }
  });

  const N = (userId: number, type: string, title: string, message: string, link: string | null, min: number, isRead = false) => db.notifications.push({ id: ++db.seq.n, userId, type, title, message, link, createdAt: ago(min), isRead });
  const pend = db.logbooks.filter((l: any) => l.status === 'SUBMITTED').slice(0, 3);
  [2, 5, 1].forEach((u) => pend.forEach((l: any, i: number) => N(u, 'LOGBOOK_SUBMITTED', 'New logbook submitted', `Entry #${l.id} submitted for approval.`, `/logbook/${l.id}`, 30 + i * 45)));
  const rej = db.logbooks.find((l: any) => l.status === 'REJECTED');
  if (rej) N(3, 'LOGBOOK_REJECTED', 'Logbook rejected: correction needed', 'Slot 09:00 reading looks wrong. Please re-check and resubmit.', `/logbook/${rej.id}`, 120);
  N(3, 'SYSTEM', 'Welcome to the demo', 'This is a demo build with sample data. Nothing is sent to a server.', null, 600, true);
  N(1, 'EQUIPMENT_ALERT', 'Equipment alert', 'Out-of-range readings flagged on Caster Chiller 2.', null, 200);
  N(4, 'SYSTEM', 'View-only access', 'BSL Viewer can see approved records and reports only.', null, 500, true);

  const A = (userId: number, action: string, module: string, min: number) => db.audit.push({ id: ++db.seq.a, userId, action, module, recordId: null, oldValues: null, newValues: null, ipAddress: '127.0.0.1', createdAt: ago(min) });
  [[3, 'LOGIN', 'AUTH', 300], [3, 'LOGBOOK_SUBMITTED', 'LOGBOOK', 280], [2, 'LOGIN', 'AUTH', 240], [2, 'LOGBOOK_APPROVED', 'LOGBOOK', 230], [1, 'LOGIN', 'AUTH', 180], [1, 'USER_CREATED', 'USER', 170], [1, 'REPORT_EXPORTED', 'REPORT', 60]].forEach(([u, a, m, t]: any) => A(u, a, m, t));
  db.assignments = [];
  let aid = 0;
  [[3, 1, 1], [3, 2, 2], [6, 3, 1], [7, 5, 2], [8, 6, 3], [9, 7, 1], [10, 4, 2]].forEach(([userId, plantId, shiftId]) => db.assignments.push({ id: ++aid, userId, plantId, shiftId, assignedDate: today }));
  db.seq.assign = aid; db.seq.user = db.users.length; db.seq.role = db.roles.length; db.seq.plant = db.plants.length; db.seq.cat = db.categories.length; db.seq.shift = 3;
  return db;
}
