const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { z } = require('zod');
const prisma = require('../db');
const config = require('../config');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, sameOrigin } = require('../middleware/auth');
const { HttpError } = require('../utils/errors');
const { audit } = require('../utils/audit');
const { sha256, signAccess, issueRefresh, cookieOpts } = require('../utils/tokens');
const { loadUserContext } = require('../services/userContext');

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

router.post(
  '/login',
  validate(z.object({ identifier: z.string().trim().min(1), password: z.string().min(1), remember: z.boolean().optional() })),
  asyncHandler(async (req, res) => {
    const { identifier, password, remember = false } = req.body;
    const user = await prisma.user.findFirst({
      where: { deletedAt: null, OR: [{ username: identifier }, { employeeId: identifier }] },
    });
    if (!user) {
      await audit(req, { userId: null, action: 'LOGIN_FAILED', module: 'AUTH', newValues: { identifier, reason: 'unknown user' } });
      throw new HttpError(401, 'Invalid credentials');
    }
    if (!user.isActive) {
      await audit(req, { userId: user.id, action: 'LOGIN_FAILED', module: 'AUTH', newValues: { reason: 'inactive account' } });
      throw new HttpError(403, 'This account is inactive. Contact your administrator.');
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpError(423, 'Account temporarily locked after repeated failed logins. Try again later.');
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      const failed = user.failedLogins + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: failed, lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60000) : null },
      });
      await audit(req, { userId: user.id, action: 'LOGIN_FAILED', module: 'AUTH', newValues: { attempt: failed } });
      throw new HttpError(401, 'Invalid credentials');
    }
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
    await issueRefresh(res, user.id, remember, req.headers['user-agent']);
    await audit(req, { userId: user.id, action: 'LOGIN', module: 'AUTH' });
    const ctx = await loadUserContext(user.id);
    res.json({ accessToken: signAccess(user), user: ctx, redirectTo: '/dashboard' });
  })
);

router.post(
  '/refresh',
  sameOrigin,
  asyncHandler(async (req, res) => {
    const raw = req.cookies.refresh_token;
    if (!raw) throw new HttpError(401, 'No session');
    const tok = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) } });
    if (!tok) throw new HttpError(401, 'Invalid session');
    if (tok.revokedAt) {
      // Re-use of a rotated token: assume theft, revoke every session of this user.
      await prisma.refreshToken.updateMany({ where: { userId: tok.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      res.clearCookie('refresh_token', { path: '/api/auth' });
      throw new HttpError(401, 'Session revoked');
    }
    if (tok.expiresAt < new Date()) throw new HttpError(401, 'Session expired');
    const ctx = await loadUserContext(tok.userId);
    if (!ctx) throw new HttpError(401, 'Account unavailable');
    await prisma.refreshToken.update({ where: { id: tok.id }, data: { revokedAt: new Date() } });
    await issueRefresh(res, tok.userId, tok.remember, req.headers['user-agent']);
    res.json({ accessToken: signAccess({ id: tok.userId }), user: ctx });
  })
);

router.post(
  '/logout',
  sameOrigin,
  asyncHandler(async (req, res) => {
    const raw = req.cookies.refresh_token;
    if (raw) {
      const tok = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) } });
      if (tok) {
        await prisma.refreshToken.updateMany({ where: { id: tok.id, revokedAt: null }, data: { revokedAt: new Date() } });
        await audit(req, { userId: tok.userId, action: 'LOGOUT', module: 'AUTH' });
      }
    }
    res.clearCookie('refresh_token', { path: '/api/auth' });
    res.json({ ok: true });
  })
);

router.post(
  '/forgot-password',
  validate(z.object({ identifier: z.string().trim().min(1) })),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findFirst({
      where: { deletedAt: null, isActive: true, OR: [{ username: req.body.identifier }, { employeeId: req.body.identifier }, { email: req.body.identifier }] },
    });
    const out = { message: 'If the account exists, password reset instructions have been generated.' };
    if (user) {
      const raw = crypto.randomBytes(32).toString('hex');
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: sha256(raw), resetExpiresAt: new Date(Date.now() + 30 * 60000) },
      });
      const link = `${config.clientUrl}/reset-password?token=${raw}`;
      await audit(req, { userId: user.id, action: 'PASSWORD_RESET_REQUESTED', module: 'AUTH' });
      // No mail server is configured by default: the link is printed to the server log.
      // Plug an SMTP/email provider in here for production.
      console.log(`[password-reset] ${user.username}: ${link}`);
      if (config.env !== 'production') out.devResetLink = link;
    }
    res.json(out);
  })
);

router.post(
  '/reset-password',
  validate(z.object({ token: z.string().min(10), password: passwordRule })),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findFirst({
      where: { resetTokenHash: sha256(req.body.token), resetExpiresAt: { gt: new Date() }, deletedAt: null },
    });
    if (!user) throw new HttpError(400, 'Reset link is invalid or has expired');
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(req.body.password, 12),
        resetTokenHash: null,
        resetExpiresAt: null,
        failedLogins: 0,
        lockedUntil: null,
        mustChangePassword: false,
      },
    });
    await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(req, { userId: user.id, action: 'PASSWORD_RESET', module: 'AUTH' });
    res.json({ message: 'Password updated. You can now sign in.' });
  })
);

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

router.put(
  '/me',
  authenticate,
  validate(z.object({ fullName: z.string().trim().min(2).max(120), email: z.string().email().max(150).nullable().optional(), mobile: z.string().trim().max(20).nullable().optional() })),
  asyncHandler(async (req, res) => {
    const old = await prisma.user.findUnique({ where: { id: req.user.id } });
    const u = await prisma.user.update({
      where: { id: req.user.id },
      data: { fullName: req.body.fullName, email: req.body.email || null, mobile: req.body.mobile || null },
    });
    await audit(req, { action: 'PROFILE_UPDATED', module: 'USER', recordId: u.id, oldValues: { fullName: old.fullName, email: old.email, mobile: old.mobile }, newValues: req.body });
    res.json({ user: await loadUserContext(u.id) });
  })
);

router.post(
  '/change-password',
  authenticate,
  validate(z.object({ currentPassword: z.string().min(1), newPassword: passwordRule })),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) throw new HttpError(400, 'Current password is incorrect');
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(req.body.newPassword, 12), mustChangePassword: false },
    });
    await audit(req, { action: 'PASSWORD_CHANGED', module: 'AUTH', recordId: user.id });
    res.json({ message: 'Password changed' });
  })
);

module.exports = { router, passwordRule };
