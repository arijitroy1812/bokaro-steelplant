const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { has, plantWhere, assertPlant } = require('../utils/access');
const { audit } = require('../utils/audit');
const { notify, usersWithPermission } = require('../utils/notify');
const { HttpError } = require('../utils/errors');
const { toDate, todayStr } = require('../utils/dates');
const { prepareReadings, missingRequired } = require('../services/readings');

const readingSchema = z.object({
  parameterId: z.number().int(),
  readingTime: z.string().max(5).optional().default(''),
  value: z.union([z.string(), z.number(), z.null()]).optional(),
});
const saveSchema = z.object({
  readings: z.array(readingSchema).max(1000),
  remark: z.string().max(1000).optional().default(''),
  submit: z.boolean().optional().default(false),
});
const createSchema = saveSchema.extend({
  plantId: z.number().int(),
  equipmentId: z.number().int(),
  shiftId: z.number().int(),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// Which logbooks this user may see.
function scope(user) {
  const w = { ...plantWhere(user) };
  if (has(user, 'logbook.view')) return w;
  const or = [];
  if (has(user, 'logbook.view_approved')) or.push({ status: 'APPROVED' });
  if (has(user, 'logbook.view_own')) or.push({ operatorId: user.id });
  if (!or.length) throw new HttpError(403, 'You do not have permission to view logbooks');
  return { ...w, OR: or };
}

const listInclude = {
  plant: { select: { id: true, code: true, name: true } },
  equipment: { select: { id: true, code: true, name: true } },
  shift: { select: { id: true, name: true } },
  operator: { select: { id: true, fullName: true, employeeId: true } },
  _count: { select: { readings: { where: { outOfRange: true } } } },
};

router.get('/', asyncHandler(async (req, res) => {
  const q = req.query;
  const where = scope(req.user);
  const and = [];
  if (q.plantId) { assertPlant(req.user, Number(q.plantId)); where.plantId = Number(q.plantId); }
  if (q.equipmentId) where.equipmentId = Number(q.equipmentId);
  if (q.shiftId) where.shiftId = Number(q.shiftId);
  if (q.operatorId) where.operatorId = Number(q.operatorId);
  if (q.mine === '1') where.operatorId = req.user.id;
  if (q.status) where.status = { in: String(q.status).split(',') };
  if (q.date) where.logDate = toDate(String(q.date));
  else if (q.from || q.to) where.logDate = { ...(q.from && { gte: toDate(String(q.from)) }), ...(q.to && { lte: toDate(String(q.to)) }) };
  if (q.search) {
    const s = String(q.search);
    and.push({ OR: [{ equipment: { name: { contains: s } } }, { equipment: { code: { contains: s } } }, { plant: { name: { contains: s } } }, { operator: { fullName: { contains: s } } }] });
  }
  const finalWhere = and.length ? { AND: [where, ...and] } : where;
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(100, Number(q.pageSize) || 20);
  const [total, items] = await prisma.$transaction([
    prisma.logbook.count({ where: finalWhere }),
    prisma.logbook.findMany({ where: finalWhere, include: listInclude, orderBy: [{ logDate: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  res.json({ items, total, page, pageSize });
}));

async function loadDetail(req, id) {
  const lb = await prisma.logbook.findFirst({
    where: { AND: [{ id }, scope(req.user)] },
    include: {
      plant: { select: { id: true, code: true, name: true } },
      equipment: { include: { category: true, parameters: { where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } } },
      shift: true,
      operator: { select: { id: true, fullName: true, employeeId: true } },
      reviewer: { select: { id: true, fullName: true } },
      readings: { include: { parameter: true }, orderBy: [{ parameterId: 'asc' }, { readingTime: 'asc' }] },
      remarks: { orderBy: { createdAt: 'desc' }, include: { user: { select: { fullName: true } } } },
      history: { orderBy: { createdAt: 'desc' }, include: { actor: { select: { fullName: true, employeeId: true } } } },
    },
  });
  if (!lb) throw new HttpError(404, 'Logbook entry not found');
  return lb;
}

router.get('/:id(\\d+)', asyncHandler(async (req, res) => {
  res.json(await loadDetail(req, Number(req.params.id)));
}));

async function notifyReviewers(lb, title, message, type, excludeId) {
  const ids = (await usersWithPermission('approval.review', lb.plantId)).filter((i) => i !== excludeId);
  await notify(ids, { type, title, message, link: `/logbook/${lb.id}` });
}

// Shared by create / update: validates readings, writes them in one transaction.
async function persist(req, { lb, equipment, body, isCreate, keys }) {
  const params = await prisma.equipmentReadingParameter.findMany({ where: { equipmentId: equipment.id, isActive: true } });
  const { rows, errors, outOfRange } = prepareReadings(params, body.readings);
  if (errors.length) throw new HttpError(422, 'Some readings are invalid', errors);

  let remark = (body.remark || '').trim();
  if (body.submit) {
    const missing = missingRequired(params, rows);
    if (missing.length) throw new HttpError(422, 'Required readings are missing', missing.map((m) => `Missing: ${m}`));
    if (outOfRange > 0) {
      const existing = lb ? await prisma.logbookRemark.findFirst({ where: { logbookId: lb.id }, orderBy: { createdAt: 'desc' } }) : null;
      if (!remark && !existing) throw new HttpError(422, `${outOfRange} reading(s) are outside the configured range. Add a remark explaining them before submitting.`);
    }
  }

  const isResubmit = lb && lb.status === 'REJECTED';
  const saved = await prisma.$transaction(async (tx) => {
    let row = lb;
    if (isCreate) {
      row = await tx.logbook.create({
        data: { ...keys, operatorId: req.user.id, status: body.submit ? 'SUBMITTED' : 'DRAFT', submittedAt: body.submit ? new Date() : null },
      });
    } else {
      await tx.logbookReading.deleteMany({ where: { logbookId: lb.id } });
      row = await tx.logbook.update({
        where: { id: lb.id },
        data: body.submit ? { status: 'SUBMITTED', submittedAt: new Date(), reviewedById: null, reviewedAt: null } : { status: lb.status === 'REJECTED' ? 'REJECTED' : 'DRAFT' },
      });
    }
    if (rows.length) await tx.logbookReading.createMany({ data: rows.map((r) => ({ ...r, logbookId: row.id })) });
    if (remark) {
      const last = await tx.logbookRemark.findFirst({ where: { logbookId: row.id, userId: req.user.id }, orderBy: { createdAt: 'desc' } });
      if (!last || last.remark !== remark) await tx.logbookRemark.create({ data: { logbookId: row.id, userId: req.user.id, remark } });
    }
    if (body.submit) {
      await tx.approvalHistory.create({
        data: { logbookId: row.id, actorId: req.user.id, action: isResubmit ? 'RESUBMITTED' : 'SUBMITTED', remarks: remark || null },
      });
    }
    return row;
  });
  return { saved, outOfRange, rows, isResubmit };
}

router.post('/', requirePermission('logbook.create'), validate(createSchema), asyncHandler(async (req, res) => {
  const b = req.body;
  assertPlant(req.user, b.plantId);
  const [equipment, shift] = await Promise.all([
    prisma.equipment.findFirst({ where: { id: b.equipmentId, plantId: b.plantId, deletedAt: null } }),
    prisma.shift.findFirst({ where: { id: b.shiftId, isActive: true } }),
  ]);
  if (!equipment) throw new HttpError(400, 'Equipment does not belong to the selected plant');
  if (!shift) throw new HttpError(400, 'Selected shift is not available');
  if (b.logDate > todayStr()) throw new HttpError(422, 'Logbook date cannot be in the future');

  const keys = { plantId: b.plantId, equipmentId: b.equipmentId, shiftId: b.shiftId, logDate: toDate(b.logDate) };
  const dup = await prisma.logbook.findUnique({ where: { plantId_equipmentId_shiftId_logDate: keys } });
  if (dup) throw new HttpError(409, 'An entry already exists for this plant, equipment, shift and date', { existingId: dup.id });

  const { saved, outOfRange } = await persist(req, { lb: null, equipment, body: b, isCreate: true, keys });
  await audit(req, { action: b.submit ? 'LOGBOOK_SUBMITTED' : 'LOGBOOK_CREATED', module: 'LOGBOOK', recordId: saved.id, newValues: { ...keys, readings: b.readings.length } });
  if (b.submit) {
    await notifyReviewers(saved, 'New logbook submitted', `${req.user.fullName} submitted ${equipment.name} (${b.logDate}) for approval.`, 'LOGBOOK_SUBMITTED', req.user.id);
    if (outOfRange) await notifyReviewers(saved, 'Equipment alert', `${outOfRange} reading(s) out of range on ${equipment.name} (${b.logDate}).`, 'EQUIPMENT_ALERT', req.user.id);
  }
  res.status(201).json({ id: saved.id, status: saved.status, outOfRange });
}));

async function editable(req, id) {
  const lb = await prisma.logbook.findUnique({ where: { id }, include: { equipment: true } });
  if (!lb) throw new HttpError(404, 'Logbook entry not found');
  assertPlant(req.user, lb.plantId);
  if (lb.operatorId !== req.user.id) throw new HttpError(403, 'Only the operator who created this entry can edit it');
  if (!['DRAFT', 'REJECTED'].includes(lb.status)) throw new HttpError(409, `A ${lb.status.toLowerCase()} entry can no longer be edited`);
  return lb;
}

router.put('/:id(\\d+)', requirePermission('logbook.create'), validate(saveSchema), asyncHandler(async (req, res) => {
  const lb = await editable(req, Number(req.params.id));
  const before = await prisma.logbookReading.findMany({ where: { logbookId: lb.id } });
  const { saved, outOfRange, rows, isResubmit } = await persist(req, { lb, equipment: lb.equipment, body: req.body, isCreate: false });
  await audit(req, {
    action: req.body.submit ? (isResubmit ? 'LOGBOOK_RESUBMITTED' : 'LOGBOOK_SUBMITTED') : 'LOGBOOK_EDITED',
    module: 'LOGBOOK', recordId: lb.id,
    oldValues: before.map((r) => ({ p: r.parameterId, t: r.readingTime, v: r.valueNumber ?? r.valueText })),
    newValues: rows.map((r) => ({ p: r.parameterId, t: r.readingTime, v: r.valueNumber ?? r.valueText })),
  });
  if (req.body.submit) {
    await notifyReviewers(saved, isResubmit ? 'Logbook resubmitted' : 'New logbook submitted', `${req.user.fullName} ${isResubmit ? 'resubmitted' : 'submitted'} ${lb.equipment.name} for approval.`, 'LOGBOOK_SUBMITTED', req.user.id);
    if (outOfRange) await notifyReviewers(saved, 'Equipment alert', `${outOfRange} reading(s) out of range on ${lb.equipment.name}.`, 'EQUIPMENT_ALERT', req.user.id);
  }
  res.json({ id: saved.id, status: saved.status, outOfRange });
}));

router.delete('/:id(\\d+)', requirePermission('logbook.create'), asyncHandler(async (req, res) => {
  const lb = await editable(req, Number(req.params.id));
  if (lb.status !== 'DRAFT') throw new HttpError(409, 'Only drafts can be deleted');
  await prisma.logbook.delete({ where: { id: lb.id } });
  await audit(req, { action: 'LOGBOOK_DRAFT_DELETED', module: 'LOGBOOK', recordId: lb.id, oldValues: lb });
  res.json({ ok: true });
}));

module.exports = router;
