const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { plantWhere, assertPlant } = require('../utils/access');
const { audit } = require('../utils/audit');
const { HttpError } = require('../utils/errors');

// ---------- categories ----------
const catBody = z.object({ name: z.string().trim().min(2).max(100), description: z.string().trim().max(255).nullable().optional() });

router.get('/categories', requirePermission('equipment.view'), asyncHandler(async (req, res) => {
  res.json({ items: await prisma.equipmentCategory.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { equipment: true } } } }) });
}));
router.post('/categories', requirePermission('equipment.manage'), validate(catBody), asyncHandler(async (req, res) => {
  const c = await prisma.equipmentCategory.create({ data: req.body });
  await audit(req, { action: 'CATEGORY_CREATED', module: 'EQUIPMENT', recordId: c.id, newValues: c });
  res.status(201).json(c);
}));
router.put('/categories/:id', requirePermission('equipment.manage'), validate(catBody), asyncHandler(async (req, res) => {
  const c = await prisma.equipmentCategory.update({ where: { id: Number(req.params.id) }, data: req.body });
  await audit(req, { action: 'CATEGORY_UPDATED', module: 'EQUIPMENT', recordId: c.id, newValues: c });
  res.json(c);
}));
router.delete('/categories/:id', requirePermission('equipment.manage'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (await prisma.equipment.count({ where: { categoryId: id } })) throw new HttpError(409, 'Category is in use by equipment');
  await prisma.equipmentCategory.delete({ where: { id } });
  await audit(req, { action: 'CATEGORY_DELETED', module: 'EQUIPMENT', recordId: id });
  res.json({ ok: true });
}));

// ---------- equipment ----------
const eqBody = z.object({
  plantId: z.number().int(),
  categoryId: z.number().int().nullable().optional(),
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(1).max(50),
  description: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(['OPERATIONAL', 'MAINTENANCE', 'OFFLINE']).optional(),
});

router.get('/', requirePermission('equipment.view'), asyncHandler(async (req, res) => {
  const where = { deletedAt: null, ...plantWhere(req.user) };
  if (req.query.plantId) {
    assertPlant(req.user, Number(req.query.plantId));
    where.plantId = Number(req.query.plantId);
  }
  if (req.query.categoryId) where.categoryId = Number(req.query.categoryId);
  if (req.query.search) where.OR = [{ name: { contains: String(req.query.search) } }, { code: { contains: String(req.query.search) } }];
  const items = await prisma.equipment.findMany({
    where,
    orderBy: [{ plantId: 'asc' }, { code: 'asc' }],
    include: { plant: { select: { id: true, code: true, name: true } }, category: true, _count: { select: { parameters: { where: { isActive: true } } } } },
  });
  res.json({ items });
}));

router.get('/:id(\\d+)', requirePermission('equipment.view'), asyncHandler(async (req, res) => {
  const eq = await prisma.equipment.findFirst({
    where: { id: Number(req.params.id), deletedAt: null },
    include: { plant: { select: { id: true, code: true, name: true } }, category: true, parameters: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
  });
  if (!eq) throw new HttpError(404, 'Equipment not found');
  assertPlant(req.user, eq.plantId);
  res.json(eq);
}));

router.post('/', requirePermission('equipment.manage'), validate(eqBody), asyncHandler(async (req, res) => {
  assertPlant(req.user, req.body.plantId);
  const eq = await prisma.equipment.create({ data: { ...req.body, status: req.body.status || 'OPERATIONAL' } });
  await audit(req, { action: 'EQUIPMENT_CREATED', module: 'EQUIPMENT', recordId: eq.id, newValues: eq });
  res.status(201).json(eq);
}));

router.put('/:id(\\d+)', requirePermission('equipment.manage'), validate(eqBody.partial()), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const old = await prisma.equipment.findFirst({ where: { id, deletedAt: null } });
  if (!old) throw new HttpError(404, 'Equipment not found');
  assertPlant(req.user, old.plantId);
  if (req.body.plantId && req.body.plantId !== old.plantId) throw new HttpError(400, 'Equipment cannot be moved to another plant');
  const eq = await prisma.equipment.update({ where: { id }, data: req.body });
  await audit(req, { action: 'EQUIPMENT_UPDATED', module: 'EQUIPMENT', recordId: id, oldValues: old, newValues: eq });
  res.json(eq);
}));

router.delete('/:id(\\d+)', requirePermission('equipment.manage'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const old = await prisma.equipment.findFirst({ where: { id, deletedAt: null } });
  if (!old) throw new HttpError(404, 'Equipment not found');
  assertPlant(req.user, old.plantId);
  await prisma.equipment.update({ where: { id }, data: { deletedAt: new Date(), status: 'OFFLINE' } });
  await audit(req, { action: 'EQUIPMENT_DELETED', module: 'EQUIPMENT', recordId: id, oldValues: old });
  res.json({ ok: true });
}));

// ---------- reading parameters (fully configurable, nothing hard-coded) ----------
const paramBody = z.object({
  name: z.string().trim().min(1).max(150),
  unit: z.string().trim().max(30).nullable().optional(),
  dataType: z.enum(['NUMBER', 'TEXT']).optional(),
  minValue: z.number().nullable().optional(),
  maxValue: z.number().nullable().optional(),
  isRequired: z.boolean().optional(),
  timeBased: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
}).refine((p) => p.minValue == null || p.maxValue == null || p.minValue <= p.maxValue, { message: 'Minimum must not exceed maximum' });

async function ownedEquipment(req, equipmentId) {
  const eq = await prisma.equipment.findFirst({ where: { id: equipmentId, deletedAt: null } });
  if (!eq) throw new HttpError(404, 'Equipment not found');
  assertPlant(req.user, eq.plantId);
  return eq;
}

router.post('/:id(\\d+)/parameters', requirePermission('equipment.manage'), validate(paramBody), asyncHandler(async (req, res) => {
  const eq = await ownedEquipment(req, Number(req.params.id));
  const p = await prisma.equipmentReadingParameter.create({ data: { ...req.body, equipmentId: eq.id } });
  await audit(req, { action: 'PARAMETER_CREATED', module: 'EQUIPMENT', recordId: eq.id, newValues: p });
  res.status(201).json(p);
}));

router.put('/parameters/:pid', requirePermission('equipment.manage'), validate(paramBody), asyncHandler(async (req, res) => {
  const old = await prisma.equipmentReadingParameter.findUnique({ where: { id: Number(req.params.pid) } });
  if (!old) throw new HttpError(404, 'Parameter not found');
  await ownedEquipment(req, old.equipmentId);
  const p = await prisma.equipmentReadingParameter.update({ where: { id: old.id }, data: req.body });
  await audit(req, { action: 'PARAMETER_UPDATED', module: 'EQUIPMENT', recordId: old.equipmentId, oldValues: old, newValues: p });
  res.json(p);
}));

// Parameters that already hold readings are deactivated (history is preserved); unused ones are removed.
router.delete('/parameters/:pid', requirePermission('equipment.manage'), asyncHandler(async (req, res) => {
  const old = await prisma.equipmentReadingParameter.findUnique({ where: { id: Number(req.params.pid) } });
  if (!old) throw new HttpError(404, 'Parameter not found');
  await ownedEquipment(req, old.equipmentId);
  const used = await prisma.logbookReading.count({ where: { parameterId: old.id } });
  if (used) await prisma.equipmentReadingParameter.update({ where: { id: old.id }, data: { isActive: false } });
  else await prisma.equipmentReadingParameter.delete({ where: { id: old.id } });
  await audit(req, { action: used ? 'PARAMETER_DEACTIVATED' : 'PARAMETER_DELETED', module: 'EQUIPMENT', recordId: old.equipmentId, oldValues: old });
  res.json({ ok: true, deactivated: used > 0 });
}));

module.exports = router;
