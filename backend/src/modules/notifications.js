const router = require('express').Router();
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Number(req.query.pageSize) || 20);
  const where = { userId: req.user.id };
  if (req.query.unread === '1') where.reads = { none: { userId: req.user.id } };
  const [total, rows] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize, include: { reads: { where: { userId: req.user.id }, select: { readAt: true } } } }),
  ]);
  res.json({ total, page, pageSize, items: rows.map(({ reads, ...n }) => ({ ...n, isRead: reads.length > 0 })) });
}));

router.get('/unread-count', asyncHandler(async (req, res) => {
  const count = await prisma.notification.count({ where: { userId: req.user.id, reads: { none: { userId: req.user.id } } } });
  res.json({ count });
}));

router.post('/read-all', asyncHandler(async (req, res) => {
  const unread = await prisma.notification.findMany({ where: { userId: req.user.id, reads: { none: { userId: req.user.id } } }, select: { id: true } });
  if (unread.length) await prisma.notificationRead.createMany({ data: unread.map((n) => ({ notificationId: n.id, userId: req.user.id })), skipDuplicates: true });
  res.json({ ok: true });
}));

router.post('/:id(\\d+)/read', asyncHandler(async (req, res) => {
  const n = await prisma.notification.findFirst({ where: { id: Number(req.params.id), userId: req.user.id } });
  if (n) await prisma.notificationRead.createMany({ data: [{ notificationId: n.id, userId: req.user.id }], skipDuplicates: true });
  res.json({ ok: true });
}));

module.exports = router;
