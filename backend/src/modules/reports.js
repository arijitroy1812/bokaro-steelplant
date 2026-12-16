const router = require('express').Router();
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { requirePermission } = require('../middleware/auth');
const { has, plantWhere, assertPlant } = require('../utils/access');
const { HttpError } = require('../utils/errors');
const { audit } = require('../utils/audit');
const { todayStr, toDate, addDays, iso, fmtDateTime } = require('../utils/dates');
const { getAll: getSettings } = require('./settings');

const TYPES = {
  daily: 'Daily Logbook Report', weekly: 'Weekly Report', monthly: 'Monthly Report',
  plant: 'Plant-wise Report', equipment: 'Equipment-wise Report', shift: 'Shift-wise Report',
  operator: 'Operator-wise Report', approval: 'Approval Report', missing: 'Missing Entry Report', rejected: 'Rejected Entry Report',
};
const GROUP_BY = { weekly: 'date', monthly: 'date', plant: 'plant', equipment: 'equipment', shift: 'shift', operator: 'operator', rejected: 'plant' };
const MAX_ROWS = 5000;
const STATUS_LABEL = { DRAFT: 'Draft', SUBMITTED: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function range(type, q) {
  const t = todayStr();
  const def = { daily: [t, t], weekly: [iso(addDays(toDate(t), -6)), t], monthly: [`${t.slice(0, 8)}01`, t] }[type] || [iso(addDays(toDate(t), -29)), t];
  const from = q.from || def[0];
  const to = q.to || def[1];
  if (!DATE_RE.test(from) || !DATE_RE.test(to)) throw new HttpError(422, 'Dates must be YYYY-MM-DD');
  if (from > to) throw new HttpError(422, 'From date must not be after To date');
  if ((toDate(to) - toDate(from)) / 86400000 > 366) throw new HttpError(422, 'Date range cannot exceed one year');
  return { from, to };
}

const LOGBOOK_COLS = [
  { key: 'date', label: 'Date' }, { key: 'plant', label: 'Plant' }, { key: 'equipment', label: 'Equipment' },
  { key: 'shift', label: 'Shift' }, { key: 'operator', label: 'Operator' }, { key: 'status', label: 'Status' },
  { key: 'outOfRange', label: 'Out-of-range' }, { key: 'submittedAt', label: 'Submitted' }, { key: 'reviewedBy', label: 'Reviewed by' }, { key: 'reviewedAt', label: 'Reviewed at' },
];

async function buildReport(user, type, q) {
  if (!TYPES[type]) throw new HttpError(404, 'Unknown report type');
  const { from, to } = range(type, q);
  const num = (v) => (v ? Number(v) : undefined);
  const f = { plantId: num(q.plantId), equipmentId: num(q.equipmentId), shiftId: num(q.shiftId), operatorId: num(q.operatorId) };
  if (f.plantId) assertPlant(user, f.plantId);
  const approvedOnly = !has(user, 'logbook.view');
  const where = {
    ...plantWhere(user),
    ...(f.plantId && { plantId: f.plantId }), ...(f.equipmentId && { equipmentId: f.equipmentId }),
    ...(f.shiftId && { shiftId: f.shiftId }), ...(f.operatorId && { operatorId: f.operatorId }),
    logDate: { gte: toDate(from), lte: toDate(to) },
  };
  if (approvedOnly) where.status = 'APPROVED';
  else if (q.status) where.status = String(q.status);
  if (type === 'rejected') where.status = 'REJECTED';

  // human readable filter description
  const [pl, eq, sh, op] = await Promise.all([
    f.plantId ? prisma.plant.findUnique({ where: { id: f.plantId } }) : null,
    f.equipmentId ? prisma.equipment.findUnique({ where: { id: f.equipmentId } }) : null,
    f.shiftId ? prisma.shift.findUnique({ where: { id: f.shiftId } }) : null,
    f.operatorId ? prisma.user.findUnique({ where: { id: f.operatorId } }) : null,
  ]);
  const filterText = [['From', from], ['To', to], ['Plant', pl?.name || 'All'], ['Equipment', eq?.name || 'All'], ['Shift', sh?.name || 'All'], ['Operator', op?.fullName || 'All'], ['Approval status', approvedOnly ? 'Approved' : (STATUS_LABEL[q.status] || 'All')]];
  const result = { type, title: TYPES[type], from, to, filterText, columns: [], rows: [], summary: [], breakdown: null, truncated: false, logbookIds: [] };

  if (type === 'approval') {
    const hist = await prisma.approvalHistory.findMany({
      where: { createdAt: { gte: toDate(from), lt: addDays(toDate(to), 1) }, logbook: where, ...(q.action && { action: String(q.action) }) },
      orderBy: { createdAt: 'desc' }, take: MAX_ROWS + 1,
      include: { actor: { select: { fullName: true } }, logbook: { select: { id: true, logDate: true, plant: { select: { name: true } }, equipment: { select: { name: true } }, shift: { select: { name: true } } } } },
    });
    result.truncated = hist.length > MAX_ROWS;
    result.columns = [{ key: 'at', label: 'Date/time' }, { key: 'action', label: 'Action' }, { key: 'plant', label: 'Plant' }, { key: 'equipment', label: 'Equipment' }, { key: 'shift', label: 'Shift' }, { key: 'date', label: 'Log date' }, { key: 'actor', label: 'By' }, { key: 'remarks', label: 'Remarks' }];
    result.rows = hist.slice(0, MAX_ROWS).map((h) => ({ id: h.logbook.id, at: fmtDateTime(h.createdAt), action: h.action.replace(/_/g, ' '), plant: h.logbook.plant.name, equipment: h.logbook.equipment.name, shift: h.logbook.shift.name, date: iso(h.logbook.logDate), actor: h.actor.fullName, remarks: h.remarks || '' }));
    const counts = {};
    result.rows.forEach((r) => { counts[r.action] = (counts[r.action] || 0) + 1; });
    result.summary = [{ label: 'Total events', value: result.rows.length }, ...Object.entries(counts).map(([k, v]) => ({ label: k, value: v }))];
    return result;
  }

  if (type === 'missing') {
    const days = (toDate(to) - toDate(from)) / 86400000 + 1;
    if (days > 62) throw new HttpError(422, 'Missing-entry report is limited to 62 days');
    const [equipment, shifts, existing] = await Promise.all([
      prisma.equipment.findMany({
        where: { deletedAt: null, status: { not: 'OFFLINE' }, parameters: { some: { isActive: true } }, plant: { deletedAt: null, status: 'ACTIVE' }, ...plantWhere(user), ...(f.plantId && { plantId: f.plantId }), ...(f.equipmentId && { id: f.equipmentId }) },
        include: { plant: { select: { name: true } } }, orderBy: [{ plantId: 'asc' }, { code: 'asc' }],
      }),
      prisma.shift.findMany({ where: { isActive: true, ...(f.shiftId && { id: f.shiftId }) }, orderBy: { startTime: 'asc' } }),
      prisma.logbook.findMany({ where: { ...plantWhere(user), logDate: { gte: toDate(from), lte: toDate(to) } }, select: { equipmentId: true, shiftId: true, logDate: true } }),
    ]);
    const have = new Set(existing.map((e) => `${e.equipmentId}|${e.shiftId}|${iso(e.logDate)}`));
    const t = todayStr();
    for (let i = 0; i < days && result.rows.length <= MAX_ROWS; i++) {
      const d = iso(addDays(toDate(from), i));
      if (d > t) break;
      for (const e of equipment) for (const s of shifts) if (!have.has(`${e.id}|${s.id}|${d}`)) result.rows.push({ date: d, plant: e.plant.name, equipment: `${e.name} (${e.code})`, shift: s.name });
    }
    result.truncated = result.rows.length > MAX_ROWS;
    result.rows = result.rows.slice(0, MAX_ROWS);
    result.columns = [{ key: 'date', label: 'Date' }, { key: 'plant', label: 'Plant' }, { key: 'equipment', label: 'Equipment' }, { key: 'shift', label: 'Shift' }];
    result.summary = [{ label: 'Missing entries', value: result.rows.length }];
    return result;
  }

  // ---- logbook based reports ----
  const lbs = await prisma.logbook.findMany({
    where, orderBy: [{ logDate: 'desc' }, { plantId: 'asc' }, { id: 'desc' }], take: MAX_ROWS + 1,
    include: {
      plant: { select: { name: true } }, equipment: { select: { name: true, code: true } }, shift: { select: { name: true } },
      operator: { select: { fullName: true } }, reviewer: { select: { fullName: true } },
      _count: { select: { readings: { where: { outOfRange: true } } } },
      history: type === 'rejected' ? { where: { action: { in: ['REJECTED', 'AMENDMENT_REOPENED'] } }, orderBy: { createdAt: 'desc' }, take: 1 } : false,
    },
  });
  result.truncated = lbs.length > MAX_ROWS;
  const list = lbs.slice(0, MAX_ROWS);
  result.logbookIds = list.map((l) => l.id);
  result.columns = [...LOGBOOK_COLS, ...(type === 'rejected' ? [{ key: 'reason', label: 'Rejection reason' }] : [])];
  result.rows = list.map((l) => ({
    id: l.id, date: iso(l.logDate), plant: l.plant.name, equipment: `${l.equipment.name} (${l.equipment.code})`, shift: l.shift.name,
    operator: l.operator.fullName, status: STATUS_LABEL[l.status], outOfRange: l._count.readings,
    submittedAt: fmtDateTime(l.submittedAt), reviewedBy: l.reviewer?.fullName || '', reviewedAt: fmtDateTime(l.reviewedAt),
    ...(type === 'rejected' && { reason: l.history?.[0]?.remarks || '' }),
  }));
  const c = (s) => result.rows.filter((r) => r.status === STATUS_LABEL[s]).length;
  result.summary = [
    { label: 'Total entries', value: result.rows.length }, { label: 'Approved', value: c('APPROVED') }, { label: 'Pending', value: c('SUBMITTED') },
    { label: 'Rejected', value: c('REJECTED') }, { label: 'Draft', value: c('DRAFT') },
    { label: 'Out-of-range readings', value: result.rows.reduce((a, r) => a + r.outOfRange, 0) },
  ];
  if (GROUP_BY[type]) {
    const g = GROUP_BY[type];
    const groups = new Map();
    for (const r of result.rows) {
      const key = r[g];
      const o = groups.get(key) || { group: key, total: 0, approved: 0, pending: 0, rejected: 0, draft: 0, outOfRange: 0 };
      o.total++; o.outOfRange += r.outOfRange;
      if (r.status === 'Approved') o.approved++; else if (r.status === 'Pending') o.pending++; else if (r.status === 'Rejected') o.rejected++; else o.draft++;
      groups.set(key, o);
    }
    result.breakdown = {
      title: `By ${g}`,
      columns: [{ key: 'group', label: g[0].toUpperCase() + g.slice(1) }, { key: 'total', label: 'Total' }, { key: 'approved', label: 'Approved' }, { key: 'pending', label: 'Pending' }, { key: 'rejected', label: 'Rejected' }, { key: 'draft', label: 'Draft' }, { key: 'outOfRange', label: 'Out-of-range' }],
      rows: [...groups.values()].sort((a, b) => String(a.group).localeCompare(String(b.group))),
    };
  }
  return result;
}

// Filter dropdown data limited to what the user may see
router.get('/filters', requirePermission('report.view'), asyncHandler(async (req, res) => {
  const [plants, equipment, shifts, operators] = await Promise.all([
    prisma.plant.findMany({ where: { deletedAt: null, ...plantWhere(req.user, 'id') }, orderBy: { code: 'asc' }, select: { id: true, name: true, code: true } }),
    prisma.equipment.findMany({ where: { deletedAt: null, ...plantWhere(req.user) }, orderBy: { code: 'asc' }, select: { id: true, name: true, code: true, plantId: true } }),
    prisma.shift.findMany({ orderBy: { startTime: 'asc' }, select: { id: true, name: true } }),
    prisma.user.findMany({ where: { deletedAt: null, role: { permissions: { some: { permission: { code: 'logbook.create' } } } }, ...(req.user.isSuper ? {} : { plantAssignments: { some: { plantId: { in: req.user.plantIds } } } }) }, select: { id: true, fullName: true, employeeId: true }, orderBy: { fullName: 'asc' } }),
  ]);
  res.json({ plants, equipment, shifts, operators, types: TYPES });
}));

router.get('/:type', requirePermission('report.view'), asyncHandler(async (req, res) => {
  const { logbookIds, ...r } = await buildReport(req.user, req.params.type, req.query);
  res.json(r);
}));

// ---------------- exports ----------------
async function readingRows(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    const rs = await prisma.logbookReading.findMany({
      where: { logbookId: { in: chunk } },
      include: { parameter: true, logbook: { select: { logDate: true, plant: { select: { name: true } }, equipment: { select: { name: true } }, shift: { select: { name: true } }, status: true } } },
      orderBy: [{ logbookId: 'asc' }, { parameterId: 'asc' }, { readingTime: 'asc' }],
    });
    rs.forEach((r) => out.push([iso(r.logbook.logDate), r.logbook.plant.name, r.logbook.equipment.name, r.logbook.shift.name, STATUS_LABEL[r.logbook.status], r.parameter.name, r.parameter.unit || '', r.readingTime, r.valueNumber ?? r.valueText ?? '', r.outOfRange ? 'Yes' : '']));
  }
  return out;
}

router.get('/:type/export', requirePermission('report.export'), asyncHandler(async (req, res) => {
  const format = req.query.format === 'pdf' ? 'pdf' : 'xlsx';
  const rep = await buildReport(req.user, req.params.type, req.query);
  const settings = await getSettings();
  const generated = `${fmtDateTime(new Date())} by ${req.user.fullName}`;
  const fname = `${rep.type}-report-${rep.from}_to_${rep.to}.${format}`;
  await audit(req, { action: 'REPORT_EXPORTED', module: 'REPORT', recordId: rep.type, newValues: { format, filters: Object.fromEntries(rep.filterText), rows: rep.rows.length } });

  if (format === 'xlsx') {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Report');
    const head = (v, size = 11) => { const r = ws.addRow([v]); r.font = { bold: true, size }; return r; };
    head(settings.company_name, 15); head(settings.app_name, 11); head(rep.title, 13);
    rep.filterText.forEach(([k, v]) => ws.addRow([`${k}:`, v]));
    ws.addRow(['Generated:', generated]); ws.addRow([]);
    head('Summary'); rep.summary.forEach((s) => ws.addRow([s.label, s.value])); ws.addRow([]);
    const tableHead = (cols) => { const r = ws.addRow(cols.map((c) => c.label)); r.font = { bold: true, color: { argb: 'FFFFFFFF' } }; r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF153B66' } }; }); };
    if (rep.breakdown) { head(rep.breakdown.title); tableHead(rep.breakdown.columns); rep.breakdown.rows.forEach((r) => ws.addRow(rep.breakdown.columns.map((c) => r[c.key]))); ws.addRow([]); }
    tableHead(rep.columns);
    rep.rows.forEach((r) => ws.addRow(rep.columns.map((c) => r[c.key])));
    if (rep.truncated) ws.addRow([`Output limited to the first ${MAX_ROWS} rows. Narrow the filters for the full set.`]);
    ws.columns.forEach((c) => { c.width = 22; });
    if (rep.logbookIds.length) {
      const rs = wb.addWorksheet('Readings');
      const h = rs.addRow(['Date', 'Plant', 'Equipment', 'Shift', 'Status', 'Parameter', 'Unit', 'Time', 'Value', 'Out of range']);
      h.font = { bold: true };
      (await readingRows(rep.logbookIds)).forEach((r) => rs.addRow(r));
      rs.columns.forEach((c) => { c.width = 18; });
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    await wb.xlsx.write(res);
    return res.end();
  }

  // ---- PDF ----
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30, bufferPages: true });
  doc.pipe(res);
  const W = doc.page.width - 60;
  doc.font('Helvetica-Bold').fontSize(15).fillColor('#153B66').text(settings.company_name);
  doc.font('Helvetica').fontSize(9).fillColor('#555').text(settings.app_name);
  doc.moveDown(0.4).font('Helvetica-Bold').fontSize(13).fillColor('#000').text(rep.title);
  doc.font('Helvetica').fontSize(8.5).fillColor('#333').text(rep.filterText.map(([k, v]) => `${k}: ${v}`).join('   |   '));
  doc.text(`Generated: ${generated}`).moveDown(0.5);
  doc.font('Helvetica-Bold').fontSize(9).text(rep.summary.map((s) => `${s.label}: ${s.value}`).join('   |   ')).moveDown(0.6);

  const table = (cols, rows) => {
    const cw = W / cols.length;
    const drawHead = () => {
      const y = doc.y;
      doc.rect(30, y, W, 16).fill('#153B66');
      doc.fillColor('#fff').font('Helvetica-Bold').fontSize(7.5);
      cols.forEach((c, i) => doc.text(c.label, 33 + i * cw, y + 4, { width: cw - 6, lineBreak: false, ellipsis: true }));
      doc.y = y + 18;
    };
    drawHead();
    rows.forEach((r, ri) => {
      if (doc.y > doc.page.height - 50) { doc.addPage(); drawHead(); }
      const y = doc.y;
      if (ri % 2) doc.rect(30, y - 1, W, 15).fill('#F4F6FA');
      doc.fillColor('#111').font('Helvetica').fontSize(7.5);
      cols.forEach((c, i) => doc.text(String(r[c.key] ?? ''), 33 + i * cw, y + 2, { width: cw - 6, lineBreak: false, ellipsis: true }));
      doc.y = y + 15;
    });
  };
  if (rep.breakdown) { doc.font('Helvetica-Bold').fontSize(10).fillColor('#000').text(rep.breakdown.title).moveDown(0.3); table(rep.breakdown.columns, rep.breakdown.rows); doc.moveDown(0.8); }
  table(rep.columns, rep.rows);
  if (rep.truncated) doc.moveDown().fontSize(8).fillColor('#b00').text(`Output limited to the first ${MAX_ROWS} rows.`);
  const n = doc.bufferedPageRange().count;
  for (let i = 0; i < n; i++) { doc.switchToPage(i); doc.fontSize(7).fillColor('#777').text(`Page ${i + 1} of ${n}`, 30, doc.page.height - 22, { width: W, align: 'right', lineBreak: false }); }
  doc.end();
}));

module.exports = router;
