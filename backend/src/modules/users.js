const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const { HttpError } = require('../utils/errors');
const { passwordRule } = require('./auth');

const PROTECTED_ROLES = ['SUPER_ADMIN', 'ADMIN'];
const select = {
  id: true, employeeId: true, username: true, fullName: true, email: true, mobile: true, isActive: true, lastLoginAt: true, createdAt: true, supervisorId: true,
  role: { select: { id: true, name: true, label: true } },
  plantAssignments: { select: { plant: { select: { id: true, code: true, name: true } } } },
  supervisor: { select: { id: true, fullName: true } },
};
const shape = ({ plantAssignments, ...u }) => ({ ...u, plants: plantAssignments.map((a) => a.plant) });

// Non Super Admins only manage users that share one of their plants, never admins.
function visible(user) {
  if (user.isSuper) return { deletedAt: null };
  return { deletedAt: null, role: { name: { notIn: PROTECTED_ROLES } }, plantAssignments: { some: { plantId: { in: user.plantIds } } } };
}
async function target(req, id) {
  const u = await prisma.user.findFirst({ where: { id, ...visible(req.user) }, select: { ...select } });
  if (!u) throw new HttpError(404, 'User not found');
  return u;
}
async function checkRoleAndPlants(req, roleId, plantIds) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new HttpError(400, 'Unknown role');
  if (!req.user.isSuper) {
    if (PROTECTED_ROLES.includes(role.name)) throw new HttpError(403, 'You cannot assign this role');
    if (plantIds.some((p) => !req.user.plantIds.includes(p))) throw new HttpError(403, 'You can only assign plants you have access to');
  }
}

const base = z.object({
  employeeId: z.string().trim().min(1).max(30),
  username: z.string().trim().min(3).max(50).regex(/^[A-Za-z0-9._-]+$/, 'Letters, numbers, . _ - only'),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().email().max(150).nullable().optional().or(z.literal('').transform(() => null)),
  mobile: z.string().trim().max(20).nullable().optional(),
  roleId: z.number().int(),
  plantIds: z.array(z.number().int()).max(50).default([]),
  supervisorId: z.number().int().nullable().optional(),
  isActive: z.boolean().optional(),
});

router.get('/', requirePermission('user.view'), asyncHandler(async (req, res) => {
  const q = req.query;
  const where = visible(req.user);
  const and = [];
  if (q.roleId) and.push({ roleId: Number(q.roleId) });
  if (q.role) and.push({ role: { name: String(q.role) } });
  if (q.plantId) and.push({ plantAssignments: { some: { plantId: Number(q.plantId) } } });
  if (q.status) and.push({ isActive: q.status === 'active' });
  if (q.search) and.push({ OR: ['fullName', 'username', 'employeeId', 'email'].map((f) => ({ [f]: { contains: String(q.search) } })) });
  const finalWhere = and.length ? { AND: [where, ...and] } : where;
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(200, Number(q.pageSize) || 20);
  const [total, rows] = await prisma.$transaction([
    prisma.user.count({ where: finalWhere }),
    prisma.user.findMany({ where: finalWhere, select, orderBy: { fullName: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  res.json({ total, page, pageSize, items: rows.map(shape) });
}));

router.get('/:id(\\d+)', requirePermission('user.view'), asyncHandler(async (req, res) => {
  res.json(shape(await target(req, Number(req.params.id))));
}));

router.get('/:id(\\d+)/activity', requirePermission('user.view'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await target(req, id);
  const items = await prisma.auditLog.findMany({ where: { userId: id }, orderBy: { id: 'desc' }, take: 100 });
  res.json({ items });
}));

router.post('/', requirePermission('user.manage'), validate(base.extend({ password: passwordRule })), asyncHandler(async (req, res) => {
  const { password, plantIds, ...data } = req.body;
  await checkRoleAndPlants(req, data.roleId, plantIds);
  const u = await prisma.user.create({
    data: { ...data, isActive: data.isActive ?? true, mustChangePassword: true, passwordHash: await bcrypt.hash(password, 12), plantAssignments: { create: plantIds.map((plantId) => ({ plantId })) } },
    select,
  });
  await audit(req, { action: 'USER_CREATED', module: 'USER', recordId: u.id, newValues: shape(u) });
  res.status(201).json(shape(u));
}));

router.put('/:id(\\d+)', requirePermission('user.manage'), validate(base), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const old = shape(await target(req, id));
  const { plantIds, ...data } = req.body;
  await checkRoleAndPlants(req, data.roleId, plantIds);
  if (id === req.user.id && data.isActive === false) throw new HttpError(400, 'You cannot deactivate your own account');
  if (id === req.user.id && data.roleId !== req.user.roleId) throw new HttpError(400, 'You cannot change your own role');
  const [, u] = await prisma.$transaction([
    prisma.userPlantAssignment.deleteMany({ where: { userId: id } }),
    prisma.user.update({ where: { id }, data: { ...data, plantAssignments: { create: plantIds.map((plantId) => ({ plantId })) } }, select }),
  ]);
  const roleChanged = old.role.id !== data.roleId;
  await audit(req, { action: roleChanged ? 'USER_ROLE_CHANGED' : 'USER_UPDATED', module: 'USER', recordId: id, oldValues: old, newValues: shape(u) });
  res.json(shape(u));
}));

router.patch('/:id(\\d+)/status', requirePermission('user.manage'), validate(z.object({ isActive: z.boolean() })), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'You cannot change your own status');
  await target(req, id);
  await prisma.user.update({ where: { id }, data: { isActive: req.body.isActive } });
  if (!req.body.isActive) await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(req, { action: req.body.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', module: 'USER', recordId: id });
  res.json({ ok: true });
}));

// Generates a temporary password the user must change at next login.
router.post('/:id(\\d+)/reset-password', requirePermission('user.manage'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await target(req, id);
  const temp = `Tmp${crypto.randomBytes(4).toString('hex')}9`;
  await prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(temp, 12), mustChangePassword: true, failedLogins: 0, lockedUntil: null } });
  await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(req, { action: 'USER_PASSWORD_RESET', module: 'USER', recordId: id });
  res.json({ temporaryPassword: temp });
}));

module.exports = router;
