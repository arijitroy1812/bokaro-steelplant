require('dotenv').config();
const need = (k) => {
  if (!process.env[k]) throw new Error(`Missing required environment variable ${k}`);
  return process.env[k];
};
module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  jwtSecret: need('JWT_ACCESS_SECRET'),
  accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshDays: Number(process.env.REFRESH_TOKEN_DAYS) || 7,
  rememberDays: Number(process.env.REFRESH_TOKEN_REMEMBER_DAYS) || 30,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  tz: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  missingCron: process.env.MISSING_CHECK_CRON || '0 22 * * *',
};
