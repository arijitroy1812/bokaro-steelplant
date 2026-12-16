const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../utils/errors');
const { loadUserContext } = require('../services/userContext');
const { hasAny } = require('../utils/access');

async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) throw new HttpError(401, 'Authentication required');
    let payload;
    try {
      payload = jwt.verify(h.slice(7), config.jwtSecret);
    } catch {
      throw new HttpError(401, 'Session expired');
    }
    const ctx = await loadUserContext(payload.sub);
    if (!ctx) throw new HttpError(401, 'Account unavailable');
    req.user = ctx;
    next();
  } catch (e) {
    next(e);
  }
}

// Authorise if the user holds ANY of the listed permissions.
const requirePermission = (...codes) => (req, res, next) => {
  if (!hasAny(req.user, codes)) return next(new HttpError(403, 'You do not have permission to perform this action'));
  next();
};

// CSRF defence for cookie-based endpoints (refresh/logout): cookie is SameSite=Strict and Origin must match.
const sameOrigin = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && origin !== config.clientUrl) return next(new HttpError(403, 'Origin not allowed'));
  next();
};

module.exports = { authenticate, requirePermission, sameOrigin };
