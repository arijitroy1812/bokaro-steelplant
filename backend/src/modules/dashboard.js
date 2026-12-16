const router = require('express').Router();
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { has, plantWhere } = require('../utils/access');
const { todayStr, toDate, addDays, iso, nowHHMM } = require('../utils/dates');

const inShift = (s, now) =>
  s.startTime <= s.endTime ? now >= s.startTime && now < s.endTime : now >= s.startTime || now < s.endTime;

const listSel = {
  id: true, logDate: true, status: true, updatedAt: true, submittedAt: true,
  plant: { select: { name: true, code: true } }, equipment: { select: { name: true } },
  shift: { select: { name: true } }, operator: { select: { fullName: true } },
};

router.get('/', asyncHandler(async (req, res) => {
  const user = req.user;
  const pw = plantWhere(user);
  const today = toDate(todayStr());
  const since = addDays(today, -29);
  const canViewAll = has(user, 'logbook.view');
  const canViewApproved = has(user, 'logbook.view_approved');
  // Dashboards never expose records the user could not open in the logbook screens.
  const lbWhere = { ...pw, ...(canViewAll ? {} : canViewApproved ? { status: 'APPROVED' } : { operatorId: user.id }) };

  const [plants, equipmentGroups, statusGroups, todayRows, lastUpdated, trendRows, pending, recentLb] = await Promise.all([
    prisma.plant.findMany({ where: { deletedAt: null, ...plantWhere(user, 'id') }, orderBy: { code: 'asc' } }),
    prisma.equipment.groupBy({ by: ['status'], where: { deletedAt: null, ...pw }, _count: true }),
    prisma.logbook.groupBy({ by: ['status'], where: lbWhere, _count: true }),
    prisma.logbook.groupBy({ by: ['plantId', 'status'], where: { ...lbWhere, logDate: today }, _count: true }),
    prisma.logbook.groupBy({ by: ['plantId'], where: lbWhere, _max: { updatedAt: true } }),
    prisma.logbook.findMany({ where: { ...lbWhere, logDate: { gte: since } }, select: { logDate: true, plantId: true } }),
    has(user, 'approval.review')
      ? prisma.logbook.findMany({ where: { ...pw, status: 'SUBMITTED', NOT: { operatorId: user.id } }, select: listSel, orderBy: { submittedAt: 'asc' }, take: 6 })
      : [],
    prisma.logbook.findMany({ where: lbWhere, select: listSel, orderBy: { updatedAt: 'desc' }, take: 6 }),
  ]);

  const st = Object.fromEntries(statusGroups.map((g) => [g.status, g._count]));
  const totalEntries = statusGroups.reduce((a, g) => a + g._count, 0);
  const todayTotal = todayRows.reduce((a, g) => a + g._count, 0);
  const pendingTotal = (st.SUBMITTED || 0);
  const eqStatus = { OPERATIONAL: 0, MAINTENANCE: 0, OFFLINE: 0, ...Object.fromEntries(equipmentGroups.map((g) => [g.status, g._count])) };

  const plantCards = plants.map((p) => {
    const rows = todayRows.filter((r) => r.plantId === p.id);
    const lu = lastUpdated.find((l) => l.plantId === p.id)?._max.updatedAt || null;
    return {
      id: p.id, code: p.code, name: p.name, status: p.status,
      todayEntries: rows.reduce((a, r) => a + r._count, 0),
      todayApproved: rows.filter((r) => r.status === 'APPROVED').reduce((a, r) => a + r._count, 0),
      pending: rows.filter((r) => r.status === 'SUBMITTED').reduce((a, r) => a + r._count, 0),
      lastUpdated: lu,
    };
  });

  // Entries per day per plant (last 30 days)
  const trendMap = {};
  for (let i = 0; i < 30; i++) trendMap[iso(addDays(since, i))] = {};
  const nameById = Object.fromEntries(plants.map((p) => [p.id, p.name]));
  for (const r of trendRows) {
    const d = iso(r.logDate);
    const n = nameById[r.plantId];
    if (trendMap[d] && n) trendMap[d][n] = (trendMap[d][n] || 0) + 1;
  }
  const trend = Object.entries(trendMap).map(([date, v]) => ({ date, ...v }));

  // Monthly comparison (last 6 months)
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));
  const monthRows = await prisma.logbook.findMany({ where: { ...lbWhere, logDate: { gte: monthStart } }, select: { logDate: true, status: true } });
  const months = {};
  for (let i = 0; i < 6; i++) months[iso(new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + i, 1))).slice(0, 7)] = { entries: 0, approved: 0 };
  for (const r of monthRows) {
    const m = months[iso(r.logDate).slice(0, 7)];
    if (m) { m.entries++; if (r.status === 'APPROVED') m.approved++; }
  }

  // Recent activity: audit trail for those who may read it, otherwise approval history for their plants
  let recentActivities;
  if (has(user, 'audit.view')) {
    const a = await prisma.auditLog.findMany({ orderBy: { id: 'desc' }, take: 8, include: { user: { select: { fullName: true } } },
      where: user.isSuper ? {} : { OR: [{ userId: user.id }, { user: { plantAssignments: { some: { plantId: { in: user.plantIds } } } } }] } });
    recentActivities = a.map((x) => ({ id: String(x.id), text: `${x.action.replace(/_/g, ' ').toLowerCase()} — ${x.module.toLowerCase()}${x.user ? ` by ${x.user.fullName}` : ''}`, at: x.createdAt, kind: x.action }));
  } else {
    const h = await prisma.approvalHistory.findMany({ where: { logbook: lbWhere }, orderBy: { createdAt: 'desc' }, take: 8, include: { actor: { select: { fullName: true } }, logbook: { select: { plant: { select: { name: true } }, equipment: { select: { name: true } } } } } });
    recentActivities = h.map((x) => ({ id: String(x.id), text: `${x.action.replace(/_/g, ' ').toLowerCase()} by ${x.actor.fullName} — ${x.logbook.equipment.name} (${x.logbook.plant.name})`, at: x.createdAt, kind: x.action }));
  }

  const notifications = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 5, include: { reads: { where: { userId: user.id }, select: { id: true } } } });

  const out = {
    role: user.roleName,
    kpis: {
      plants: plants.length,
      activePlants: plants.filter((p) => p.status === 'ACTIVE').length,
      equipment: eqStatus.OPERATIONAL + eqStatus.MAINTENANCE + eqStatus.OFFLINE,
      totalEntries, todayEntries: todayTotal, pending: pendingTotal,
      approved: st.APPROVED || 0, rejected: st.REJECTED || 0, drafts: st.DRAFT || 0,
    },
    plantCards,
    plantStatus: { ACTIVE: 0, MAINTENANCE: 0, INACTIVE: 0, ...Object.fromEntries(Object.entries(plants.reduce((a, p) => ({ ...a, [p.status]: (a[p.status] || 0) + 1 }), {}))) },
    equipmentStatus: eqStatus,
    trend: { plants: plants.map((p) => p.name), rows: trend },
    monthly: Object.entries(months).map(([month, v]) => ({ month, ...v })),
    pendingApprovals: pending,
    recentActivities,
    recentEntries: recentLb,
    notifications: notifications.map(({ reads, ...n }) => ({ ...n, isRead: reads.length > 0 })),
  };

  if (has(user, 'logbook.create')) {
    const shifts = await prisma.shift.findMany({ where: { isActive: true } });
    const now = nowHHMM();
    const mine = await prisma.logbook.groupBy({ by: ['status'], where: { operatorId: user.id }, _count: true });
    const m = Object.fromEntries(mine.map((g) => [g.status, g._count]));
    const todayMine = await prisma.logbook.count({ where: { operatorId: user.id, logDate: today } });
    out.operator = {
      currentShift: shifts.find((s) => inShift(s, now)) || null,
      drafts: m.DRAFT || 0, submitted: m.SUBMITTED || 0, rejected: m.REJECTED || 0, approved: m.APPROVED || 0,
      todayEntries: todayMine,
      assignedPlants: user.plants,
    };
  }
  res.json(out);
}));

module.exports = router;
