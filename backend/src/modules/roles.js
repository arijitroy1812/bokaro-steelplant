const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const { HttpError } = require('../utils/errors');

// Roles visible/assignable: Super Admins see all; Admins can only assign non-admin roles.
router.get('/', requirePermission('user.view', 'role.manage'), asyncHandler(async (req, res) => {
  const where = req.user.isSuper ? {} : { name: { notIn: ['SUPER_ADMIN', 'ADMIN'] } };
  const roles = await prisma.role.findMany({ where, orderBy: { id: 'asc' }, include: { _count: { select: { users: true } }, permissions: { select: { permission: { select: { code: true } } } } } });
  res.json({ items: roles.map((r) => ({ ...r, permissions: r.permissions.map((p) => p.permission.code) })) });
}));

router.get('/permissions', requirePermission('role.manage'), asyncHandler(async (req, res) => {
  res.json({ items: await prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { code: 'asc' }] }) });
}));

router.post('/', requirePermission('role.manage'), validate(z.object({ name: z.string().trim().regex(/^[A-Z_]{3,50}$/, 'Use UPPER_SNAKE_CASE'), label: z.string().trim().min(2).max(100), description: z.string().max(255).optional() })), asyncHandler(async (req, res) => {
  const r = await prisma.role.create({ data: req.body });
  await audit(req, { action: 'ROLE_CREATED', module: 'ROLE', recordId: r.id, newValues: r });
  res.status(201).json(r);
}));

router.put('/:id(\\d+)/permissions', requirePermission('role.manage'), validate(z.object({ permissions: z.array(z.string()).max(200) })), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const role = await prisma.role.findUnique({ where: { id }, include: { permissions: { include: { permission: true } } } });
  if (!role) throw new HttpError(404, 'Role not found');
  if (role.name === 'SUPER_ADMIN') throw new HttpError(400, 'Super Admin permissions cannot be changed');
  const perms = await prisma.permission.findMany({ where: { code: { in: req.body.permissions } } });
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    prisma.rolePermission.createMany({ data: perms.map((p) => ({ roleId: id, permissionId: p.id })) }),
  ]);
  await audit(req, { action: 'ROLE_PERMISSIONS_UPDATED', module: 'ROLE', recordId: id, oldValues: role.permissions.map((p) => p.permission.code), newValues: perms.map((p) => p.code) });
  res.json({ ok: true });
}));

router.delete('/:id(\\d+)', requirePermission('role.manage'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) throw new HttpError(404, 'Role not found');
  if (role.isSystem) throw new HttpError(400, 'System roles cannot be deleted');
  if (role._count.users) throw new HttpError(409, 'Role is assigned to users');
  await prisma.role.delete({ where: { id } });
  await audit(req, { action: 'ROLE_DELETED', module: 'ROLE', recordId: id, oldValues: role });
  res.json({ ok: true });
}));

module.exports = router;
