// Seeds roles, permissions, the 8 plants, default shifts and the first Super Admin.
// Idempotent: safe to run more than once. It never invents equipment or reading parameters —
// configure those in the app from the real plant logbook formats.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PERMISSIONS = [
  ['dashboard.view', 'Dashboard', 'View dashboard'],
  ['plant.view', 'Plants', 'View plants'], ['plant.create', 'Plants', 'Create / deactivate plants'], ['plant.manage', 'Plants', 'Edit assigned plants and their users'],
  ['equipment.view', 'Equipment', 'View equipment'], ['equipment.manage', 'Equipment', 'Manage equipment, categories and reading parameters'],
  ['shift.view', 'Shifts', 'View shifts'], ['shift.manage', 'Shifts', 'Manage shifts and assignments'],
  ['logbook.create', 'Logbook', 'Create, edit and submit own logbook entries'],
  ['logbook.view', 'Logbook', 'View all logbook entries of assigned plants'],
  ['logbook.view_approved', 'Logbook', 'View approved entries only'],
  ['logbook.view_own', 'Logbook', 'View own entries'],
  ['approval.view', 'Approvals', 'View approval history'], ['approval.review', 'Approvals', 'Approve / reject submitted entries'], ['approval.amend', 'Approvals', 'Reopen approved entries for amendment'],
  ['report.view', 'Reports', 'View reports'], ['report.export', 'Reports', 'Export reports to Excel/PDF'],
  ['user.view', 'Users', 'View users'], ['user.manage', 'Users', 'Create, edit, deactivate users'],
  ['role.manage', 'Users', 'Manage roles and permissions'],
  ['notification.view', 'Notifications', 'View notifications'],
  ['audit.view', 'Audit', 'View audit logs'],
  ['settings.manage', 'Settings', 'Manage system settings'],
];

const ROLES = {
  SUPER_ADMIN: { label: 'Super Admin', description: 'Full access to everything', perms: PERMISSIONS.map((p) => p[0]) },
  ADMIN: { label: 'Admin', description: 'Manages assigned plants and users', perms: ['dashboard.view', 'plant.view', 'plant.manage', 'equipment.view', 'equipment.manage', 'shift.view', 'shift.manage', 'logbook.view', 'approval.view', 'report.view', 'report.export', 'user.view', 'user.manage', 'notification.view', 'audit.view'] },
  SUPERVISOR: { label: 'Supervisor', description: 'Reviews and approves operator entries', perms: ['dashboard.view', 'plant.view', 'equipment.view', 'shift.view', 'logbook.view', 'approval.view', 'approval.review', 'report.view', 'report.export', 'notification.view'] },
  OPERATOR: { label: 'Operator', description: 'Records readings for assigned plants', perms: ['dashboard.view', 'plant.view', 'equipment.view', 'shift.view', 'logbook.create', 'logbook.view_own', 'notification.view'] },
  VIEWER: { label: 'Viewer / BSL Viewer', description: 'Read-only access to approved records and reports', perms: ['dashboard.view', 'plant.view', 'logbook.view_approved', 'report.view', 'notification.view'] },
};

async function main() {
  for (const [code, module, description] of PERMISSIONS) {
    await prisma.permission.upsert({ where: { code }, update: { module, description }, create: { code, module, description } });
  }
  const permByCode = Object.fromEntries((await prisma.permission.findMany()).map((p) => [p.code, p.id]));

  for (const [name, def] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({ where: { name }, update: { label: def.label }, create: { name, label: def.label, description: def.description, isSystem: true } });
    // Only seed permissions for brand-new roles so admin customisations survive re-seeding.
    const existing = await prisma.rolePermission.count({ where: { roleId: role.id } });
    if (!existing) await prisma.rolePermission.createMany({ data: def.perms.map((c) => ({ roleId: role.id, permissionId: permByCode[c] })) });
  }

  for (let i = 1; i <= 8; i++) {
    const n = String(i).padStart(2, '0');
    await prisma.plant.upsert({ where: { code: `PLANT-${n}` }, update: {}, create: { code: `PLANT-${n}`, name: `Plant ${n}` } });
  }

  // PLACEHOLDER shifts — edit to match the real plant shift pattern under Shift Management.
  const shifts = [['Shift A', '06:00', '14:00'], ['Shift B', '14:00', '22:00'], ['Shift C', '22:00', '06:00']];
  for (const [name, startTime, endTime] of shifts) await prisma.shift.upsert({ where: { name }, update: {}, create: { name, startTime, endTime } });

  await prisma.equipmentCategory.upsert({ where: { name: 'Chiller' }, update: {}, create: { name: 'Chiller', description: 'Chiller units' } });

  const superRole = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
  const username = process.env.SEED_ADMIN_USERNAME || 'admin';
  if (!(await prisma.user.findUnique({ where: { username } }))) {
    const password = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123';
    await prisma.user.create({
      data: {
        employeeId: process.env.SEED_ADMIN_EMPLOYEE_ID || 'ADMIN001', username,
        fullName: process.env.SEED_ADMIN_NAME || 'System Administrator', email: process.env.SEED_ADMIN_EMAIL || null,
        passwordHash: await bcrypt.hash(password, 12), roleId: superRole.id, mustChangePassword: true,
      },
    });
    console.log(`Created Super Admin "${username}" — you will be asked to change the password at first login.`);
  }
  console.log('Seed complete.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
