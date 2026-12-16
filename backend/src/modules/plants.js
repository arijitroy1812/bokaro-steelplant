const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { plantWhere, assertPlant } = require('../utils/access');
const { audit } = require('../utils/audit');
const { HttpError } = require('../utils/errors');

const body = z.object({
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().max(255).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'INACTIVE']).optional(),
});

router.get(
  '/',
  requirePermission('plant.view'),
  asyncHandler(async (req, res) => {
    const plants = await prisma.plant.findMany({
      where: { deletedAt: null, ...plantWhere(req.user, 'id') },
      orderBy: { code: 'asc' },
      include: { _count: { select: { equipment: { where: { deletedAt: null } } } } },
    });
    res.json({ items: plants });
  })
);

router.get(
  '/:id',
  requirePermission('plant.view'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    assertPlant(req.user, id);
    const plant = await prisma.plant.findFirst({
      where: { id, deletedAt: null },
      include: {
        equipment: { where: { deletedAt: null }, include: { category: true, _count: { select: { parameters: { where: { isActive: true } } } } }, orderBy: { code: 'asc' } },
        assignments: { include: { user: { select: { id: true, fullName: true, employeeId: true, isActive: true, role: { select: { name: true, label: true } } } } } },
      },
    });
    if (!plant) throw new HttpError(404, 'Plant not found');
    res.json(plant);
  })
);

router.post(
  '/',
  requirePermission('plant.create'),
  validate(body),
  asyncHandler(async (req, res) => {
    const plant = await prisma.plant.create({ data: { ...req.body, status: req.body.status || 'ACTIVE' } });
    await audit(req, { action: 'PLANT_CREATED', module: 'PLANT', recordId: plant.id, newValues: plant });
    res.status(201).json(plant);
  })
);

router.put(
  '/:id',
  requirePermission('plant.manage'),
  validate(body.partial()),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    assertPlant(req.user, id);
    const old = await prisma.plant.findFirst({ where: { id, deletedAt: null } });
    if (!old) throw new HttpError(404, 'Plant not found');
    const plant = await prisma.plant.update({ where: { id }, data: req.body });
    await audit(req, { action: 'PLANT_UPDATED', module: 'PLANT', recordId: id, oldValues: old, newValues: plant });
    res.json(plant);
  })
);

// Replace the set of users assigned to a plant
router.put(
  '/:id/users',
  requirePermission('plant.manage'),
  validate(z.object({ userIds: z.array(z.number().int()).max(500) })),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    assertPlant(req.user, id);
    const before = await prisma.userPlantAssignment.findMany({ where: { plantId: id }, select: { userId: true } });
    await prisma.$transaction([
      prisma.userPlantAssignment.deleteMany({ where: { plantId: id } }),
      prisma.userPlantAssignment.createMany({ data: req.body.userIds.map((userId) => ({ userId, plantId: id })), skipDuplicates: true }),
    ]);
    await audit(req, { action: 'PLANT_USERS_UPDATED', module: 'PLANT', recordId: id, oldValues: before.map((b) => b.userId), newValues: req.body.userIds });
    res.json({ ok: true });
  })
);

router.delete(
  '/:id',
  requirePermission('plant.create'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const old = await prisma.plant.findFirst({ where: { id, deletedAt: null } });
    if (!old) throw new HttpError(404, 'Plant not found');
    await prisma.plant.update({ where: { id }, data: { status: 'INACTIVE', deletedAt: new Date() } });
    await audit(req, { action: 'PLANT_DEACTIVATED', module: 'PLANT', recordId: id, oldValues: old });
    res.json({ ok: true });
  })
);

module.exports = router;
