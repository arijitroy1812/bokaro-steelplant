const config = require('../config');

// 'YYYY-MM-DD' for "today" in the configured timezone
const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: config.tz }).format(new Date());
// 'HH:MM' in the configured timezone
const nowHHMM = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: config.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const toDate = (s) => new Date(`${s}T00:00:00.000Z`); // for @db.Date columns
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
};
const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { timeZone: config.tz, dateStyle: 'medium', timeStyle: 'short' }) : '';

module.exports = { todayStr, nowHHMM, toDate, iso, addDays, fmtDateTime };
