const prisma = require('../db');

const SENSITIVE = ['passwordHash', 'resetTokenHash', 'tokenHash'];
const clean = (v) => {
  if (v === undefined || v === null) return undefined;
  const o = JSON.parse(JSON.stringify(v));
  if (o && typeof o === 'object') SENSITIVE.forEach((k) => delete o[k]);
  return o;
};

// Append-only audit trail. There is intentionally no update/delete API for audit_logs.
async function audit(req, { userId, action, module, recordId, oldValues, newValues }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? req.user?.id ?? null,
        action,
        module,
        recordId: recordId != null ? String(recordId) : null,
        oldValues: clean(oldValues),
        newValues: clean(newValues),
        ipAddress: req.ip,
        userAgent: (req.headers['user-agent'] || '').slice(0, 255),
      },
    });
  } catch (e) {
    console.error('Audit write failed:', e.message);
  }
}
module.exports = { audit };
