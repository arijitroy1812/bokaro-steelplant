const prisma = require('../db');

// Loads everything the API needs to authorise a request.
async function loadUserContext(id) {
  const u = await prisma.user.findFirst({
    where: { id, deletedAt: null, isActive: true },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      plantAssignments: { include: { plant: true } },
    },
  });
  if (!u) return null;
  const isSuper = u.role.name === 'SUPER_ADMIN';
  const plants = isSuper
    ? await prisma.plant.findMany({ where: { deletedAt: null }, orderBy: { code: 'asc' } })
    : u.plantAssignments.map((a) => a.plant).filter((p) => !p.deletedAt);
  const permissions = isSuper
    ? (await prisma.permission.findMany({ select: { code: true } })).map((p) => p.code)
    : u.role.permissions.map((rp) => rp.permission.code);
  return {
    id: u.id,
    employeeId: u.employeeId,
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    mobile: u.mobile,
    roleId: u.roleId,
    roleName: u.role.name,
    roleLabel: u.role.label,
    isSuper,
    permissions,
    plantIds: isSuper ? null : plants.map((p) => p.id),
    plants: plants.map((p) => ({ id: p.id, code: p.code, name: p.name, status: p.status })),
    mustChangePassword: u.mustChangePassword,
  };
}

module.exports = { loadUserContext };
