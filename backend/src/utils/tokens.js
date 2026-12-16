const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../db');
const config = require('../config');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const signAccess = (user) =>
  jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.accessTtl });

const cookieOpts = (remember) => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: config.cookieSecure,
  path: '/api/auth',
  maxAge: (remember ? config.rememberDays : config.refreshDays) * 86400 * 1000,
});

async function issueRefresh(res, userId, remember, userAgent) {
  const raw = crypto.randomBytes(48).toString('hex');
  const days = remember ? config.rememberDays : config.refreshDays;
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(raw),
      remember,
      expiresAt: new Date(Date.now() + days * 86400 * 1000),
      userAgent: (userAgent || '').slice(0, 255),
    },
  });
  res.cookie('refresh_token', raw, cookieOpts(remember));
}

module.exports = { sha256, signAccess, issueRefresh, cookieOpts };
