// Read-only. There is deliberately no create/update/delete endpoint for audit logs.
const router = require('express').Router();
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { toDate } = require('../utils/dates');

router.get('/', asyncHandler(async (req, res) => {
  const q = req.query;
  const where = {};
  if (q.module) where.module = String(q.module);
  if (q.action) where.action = { contains: String(q.action) };
  if (q.userId) where.userId = Number(q.userId);
  if (q.recordId) where.recordId = String(q.recordId);
  if (q.from || q.to) where.createdAt = { ...(q.from && { gte: toDate(String(q.from)) }), ...(q.to && { lt: new Date(toDate(String(q.to)).getTime() + 86400000) }) };
  // Admins (non Super Admin) only see activity of users that share one of their plants.
  if (!req.user.isSuper) where.OR = [{ userId: req.user.id }, { user: { plantAssignments: { some: { plantId: { in: req.user.plantIds } } } } }];
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(100, Number(q.pageSize) || 25);
  const [total, items] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { id: 'desc' }, skip: (page - 1) * pageSize, take: pageSize, include: { user: { select: { fullName: true, employeeId: true } } } }),
  ]);
  res.json({ items, total, page, pageSize });
}));

module.exports = router;
