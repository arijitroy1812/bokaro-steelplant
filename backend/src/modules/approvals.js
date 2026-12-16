const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { plantWhere, assertPlant } = require('../utils/access');
const { audit } = require('../utils/audit');
const { notify } = require('../utils/notify');
const { HttpError } = require('../utils/errors');

const remarks = z.object({ remarks: z.string().trim().max(1000).optional().default('') });
const mandatory = z.object({ remarks: z.string().trim().min(3, 'A reason is required').max(1000) });

async function loadFor(req, id, expected) {
  const lb = await prisma.logbook.findUnique({ where: { id }, include: { equipment: { select: { name: true } } } });
  if (!lb) throw new HttpError(404, 'Logbook entry not found');
  assertPlant(req.user, lb.plantId);
  if (lb.status !== expected) throw new HttpError(409, `Entry is ${lb.status.toLowerCase()}; expected ${expected.toLowerCase()}`);
  return lb;
}

async function transition(req, lb, { status, action, remarks: text, notifTitle, notifType }) {
  await prisma.$transaction([
    prisma.logbook.update({ where: { id: lb.id }, data: { status, reviewedById: req.user.id, reviewedAt: new Date() } }),
    prisma.approvalHistory.create({ data: { logbookId: lb.id, actorId: req.user.id, action, remarks: text || null } }),
  ]);
  await notify([lb.operatorId], {
    type: notifType, title: notifTitle,
    message: `${lb.equipment.name} (${lb.logDate.toISOString().slice(0, 10)}) — ${req.user.fullName}${text ? `: ${text}` : ''}`,
    link: `/logbook/${lb.id}`,
  });
  await audit(req, { action: `LOGBOOK_${action}`, module: 'APPROVAL', recordId: lb.id, oldValues: { status: lb.status }, newValues: { status, remarks: text } });
}

router.post('/:id(\\d+)/approve', requirePermission('approval.review'), validate(remarks), asyncHandler(async (req, res) => {
  const lb = await loadFor(req, Number(req.params.id), 'SUBMITTED');
  if (lb.operatorId === req.user.id) throw new HttpError(403, 'You cannot approve your own entry');
  await transition(req, lb, { status: 'APPROVED', action: 'APPROVED', remarks: req.body.remarks, notifTitle: 'Logbook approved', notifType: 'LOGBOOK_APPROVED' });
  res.json({ ok: true, status: 'APPROVED' });
}));

router.post('/:id(\\d+)/reject', requirePermission('approval.review'), validate(mandatory), asyncHandler(async (req, res) => {
  const lb = await loadFor(req, Number(req.params.id), 'SUBMITTED');
  if (lb.operatorId === req.user.id) throw new HttpError(403, 'You cannot reject your own entry');
  await transition(req, lb, { status: 'REJECTED', action: 'REJECTED', remarks: req.body.remarks, notifTitle: 'Logbook rejected — correction needed', notifType: 'LOGBOOK_REJECTED' });
  res.json({ ok: true, status: 'REJECTED' });
}));

// Authorised amendment of a finalised entry: returns it to the operator for correction.
router.post('/:id(\\d+)/amend', requirePermission('approval.amend'), validate(mandatory), asyncHandler(async (req, res) => {
  const lb = await loadFor(req, Number(req.params.id), 'APPROVED');
  await transition(req, lb, { status: 'REJECTED', action: 'AMENDMENT_REOPENED', remarks: req.body.remarks, notifTitle: 'Approved entry reopened for amendment', notifType: 'LOGBOOK_REJECTED' });
  res.json({ ok: true, status: 'REJECTED' });
}));

router.get('/pending-count', requirePermission('approval.review'), asyncHandler(async (req, res) => {
  const count = await prisma.logbook.count({ where: { status: 'SUBMITTED', ...plantWhere(req.user), NOT: { operatorId: req.user.id } } });
  res.json({ count });
}));

router.get('/history', requirePermission('approval.view', 'approval.review'), asyncHandler(async (req, res) => {
  const q = req.query;
  const lbWhere = { ...plantWhere(req.user) };
  if (q.plantId) { assertPlant(req.user, Number(q.plantId)); lbWhere.plantId = Number(q.plantId); }
  const where = { logbook: lbWhere };
  if (q.action) where.action = String(q.action);
  if (q.logbookId) where.logbookId = Number(q.logbookId);
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(100, Number(q.pageSize) || 20);
  const [total, items] = await prisma.$transaction([
    prisma.approvalHistory.count({ where }),
    prisma.approvalHistory.findMany({
      where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      include: {
        actor: { select: { fullName: true, employeeId: true } },
        logbook: { select: { id: true, logDate: true, plant: { select: { name: true } }, equipment: { select: { name: true } }, shift: { select: { name: true } } } },
      },
    }),
  ]);
  res.json({ items, total, page, pageSize });
}));

module.exports = router;
