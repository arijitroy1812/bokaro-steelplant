const cron = require('node-cron');
const prisma = require('../db');
const config = require('../config');
const { todayStr, toDate } = require('../utils/dates');
const { notify, usersWithPermission } = require('../utils/notify');

// Notifies reviewers when active equipment (with configured readings) has no logbook entry for a shift today.
async function checkMissing() {
  const today = todayStr();
  const [equipment, shifts, existing] = await Promise.all([
    prisma.equipment.findMany({ where: { deletedAt: null, status: { not: 'OFFLINE' }, parameters: { some: { isActive: true } }, plant: { deletedAt: null, status: 'ACTIVE' } }, select: { id: true, plantId: true } }),
    prisma.shift.findMany({ where: { isActive: true } }),
    prisma.logbook.findMany({ where: { logDate: toDate(today) }, select: { equipmentId: true, shiftId: true } }),
  ]);
  const have = new Set(existing.map((e) => `${e.equipmentId}|${e.shiftId}`));
  const byPlant = {};
  for (const e of equipment) for (const s of shifts) if (!have.has(`${e.id}|${s.id}`)) byPlant[e.plantId] = (byPlant[e.plantId] || 0) + 1;
  for (const [plantId, count] of Object.entries(byPlant)) {
    const ids = await usersWithPermission('approval.review', Number(plantId));
    await notify(ids, { type: 'MISSING_LOGBOOK', title: 'Missing logbook entries', message: `${count} equipment/shift entr${count === 1 ? 'y is' : 'ies are'} still missing for ${today}.`, link: '/reports?type=missing' });
  }
}

function start() {
  if (!cron.validate(config.missingCron)) return console.warn('Invalid MISSING_CHECK_CRON; job disabled');
  cron.schedule(config.missingCron, () => checkMissing().catch((e) => console.error('missing-check failed', e)), { timezone: config.tz });
}
module.exports = { start, checkMissing };
