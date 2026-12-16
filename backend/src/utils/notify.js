const prisma = require('../db');

async function notify(userIds, { type, title, message, link }) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  await prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, type, title, message: message.slice(0, 500), link })),
  });
}

// Active users who hold `code` for the given plant (Super Admins always included)
async function usersWithPermission(code, plantId) {
  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [
        { role: { name: 'SUPER_ADMIN' } },
        {
          role: { permissions: { some: { permission: { code } } } },
          plantAssignments: { some: { plantId } },
        },
      ],
    },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

module.exports = { notify, usersWithPermission };
