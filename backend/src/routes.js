const router = require('express').Router();
const { authenticate, requirePermission } = require('./middleware/auth');

router.get('/health', (req, res) => res.json({ ok: true }));
router.use('/auth', require('./modules/auth').router);

router.use(authenticate);
router.use('/dashboard', requirePermission('dashboard.view'), require('./modules/dashboard'));
router.use('/plants', require('./modules/plants'));
router.use('/equipment', require('./modules/equipment'));
router.use('/shifts', require('./modules/shifts'));
router.use('/logbooks', require('./modules/logbooks'));
router.use('/approvals', require('./modules/approvals'));
router.use('/reports', require('./modules/reports'));
router.use('/users', require('./modules/users'));
router.use('/roles', require('./modules/roles'));
router.use('/notifications', requirePermission('notification.view'), require('./modules/notifications'));
router.use('/audit-logs', requirePermission('audit.view'), require('./modules/audit'));
const settings = require('./modules/settings').router;
// GET /settings/public (branding) is open to any signed-in user; everything else needs settings.manage
router.use('/settings', (req, res, next) => (req.method === 'GET' && req.path === '/public' ? next() : requirePermission('settings.manage')(req, res, next)), settings);

module.exports = router;
