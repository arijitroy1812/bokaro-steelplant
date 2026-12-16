const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { plantWhere, assertPlant } = require('../utils/access');
const { audit } = require('../utils/audit');
const { toDate } = require('../utils/dates');

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
const body = z.object({ name: z.string().trim().min(1).max(60), startTime: hhmm, endTime: hhmm, isActive: z.boolean().optional() });

router.get('/', requirePermission('shift.view'), asyncHandler(async (req, res) => {
  res.json({ items: await prisma.shift.findMany({ orderBy: { startTime: 'asc' } }) });
}));
router.post('/', requirePermission('shift.manage'), validate(body), asyncHandler(async (req, res) => {
  const s = await prisma.shift.create({ data: req.body });
  await audit(req, { action: 'SHIFT_CREATED', module: 'SHIFT', recordId: s.id, newValues: s });
  res.status(201).json(s);
}));
router.put('/:id(\\d+)', requirePermission('shift.manage'), validate(body.partial()), asyncHandler(async (req, res) => {
  const old = await prisma.shift.findUnique({ where: { id: Number(req.params.id) } });
  const s = await prisma.shift.update({ where: { id: old.id }, data: req.body });
  await audit(req, { action: 'SHIFT_UPDATED', module: 'SHIFT', recordId: s.id, oldValues: old, newValues: s });
  res.json(s);
}));

// ---- assignments ----
router.get('/assignments', requirePermission('shift.view'), asyncHandler(async (req, res) => {
  const where = { ...plantWhere(req.user) };
  if (req.query.plantId) where.plantId = Number(req.query.plantId);
  if (req.query.date) where.assignedDate = toDate(String(req.query.date));
  if (!req.user.isSuper && !req.user.permissions.includes('shift.manage')) where.userId = req.user.id;
  const items = await prisma.shiftAssignment.findMany({
    where, orderBy: [{ assignedDate: 'desc' }, { id: 'desc' }], take: 300,
    include: { user: { select: { id: true, fullName: true, employeeId: true } }, plant: { select: { id: true, name: true, code: true } }, shift: true },
  });
  res.json({ items });
}));
router.post('/assignments', requirePermission('shift.manage'), validate(z.object({ userId: z.number().int(), plantId: z.number().int(), shiftId: z.number().int(), assignedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })), asyncHandler(async (req, res) => {
  assertPlant(req.user, req.body.plantId);
  const a = await prisma.shiftAssignment.create({ data: { ...req.body, assignedDate: toDate(req.body.assignedDate) } });
  await audit(req, { action: 'SHIFT_ASSIGNED', module: 'SHIFT', recordId: a.id, newValues: req.body });
  res.status(201).json(a);
}));
router.delete('/assignments/:id', requirePermission('shift.manage'), asyncHandler(async (req, res) => {
  const a = await prisma.shiftAssignment.findUnique({ where: { id: Number(req.params.id) } });
  if (a) { assertPlant(req.user, a.plantId); await prisma.shiftAssignment.delete({ where: { id: a.id } }); await audit(req, { action: 'SHIFT_UNASSIGNED', module: 'SHIFT', recordId: a.id, oldValues: a }); }
  res.json({ ok: true });
}));

module.exports = router;
