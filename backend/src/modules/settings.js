const router = require('express').Router();
const { z } = require('zod');
const prisma = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { audit } = require('../utils/audit');

const DEFAULTS = {
  company_name: 'Shailja Enterprises',
  app_name: 'Shailja Chiller Log Sheet Management System',
  company_address: '',
  company_contact: '',
  notify_new_submission: 'true',
  notify_missing_logbook: 'true',
  notify_equipment_alert: 'true',
  require_remark_out_of_range: 'true',
  allow_future_dated_entries: 'false',
};
const KEYS = Object.keys(DEFAULTS);

async function getAll() {
  const rows = await prisma.systemSetting.findMany();
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}

// Branding is needed by every signed-in user
router.get('/public', asyncHandler(async (req, res) => {
  const s = await getAll();
  res.json({ company_name: s.company_name, app_name: s.app_name });
}));

router.get('/', asyncHandler(async (req, res) => res.json(await getAll())));

router.put('/', validate(z.record(z.string().max(1000))), asyncHandler(async (req, res) => {
  const before = await getAll();
  const entries = Object.entries(req.body).filter(([k]) => KEYS.includes(k));
  for (const [key, value] of entries) {
    await prisma.systemSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }
  await audit(req, { action: 'SETTINGS_UPDATED', module: 'SETTINGS', oldValues: before, newValues: Object.fromEntries(entries) });
  res.json(await getAll());
}));

module.exports = { router, getAll };
