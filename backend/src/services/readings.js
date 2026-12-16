// Pure helpers for validating logbook readings against configured parameters.

function evaluateReading(param, raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return { empty: true };
  if (param.dataType === 'TEXT') return { valueText: String(raw).trim().slice(0, 255), outOfRange: false };
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n)) return { error: `${param.name}: "${raw}" is not a valid number` };
  const below = param.minValue !== null && param.minValue !== undefined && n < param.minValue;
  const above = param.maxValue !== null && param.maxValue !== undefined && n > param.maxValue;
  return { valueNumber: n, outOfRange: below || above };
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Turns client input into rows ready to insert. Returns { rows, errors, outOfRange }.
function prepareReadings(params, input) {
  const byId = new Map(params.map((p) => [p.id, p]));
  const rows = [];
  const errors = [];
  const seen = new Set();
  let outOfRange = 0;
  for (const r of input) {
    const p = byId.get(r.parameterId);
    if (!p) {
      errors.push(`Parameter ${r.parameterId} does not belong to this equipment`);
      continue;
    }
    const ev = evaluateReading(p, r.value);
    if (ev.empty) continue;
    if (ev.error) {
      errors.push(ev.error);
      continue;
    }
    let time = p.timeBased ? (r.readingTime || '') : '';
    if (p.timeBased && !TIME_RE.test(time)) {
      errors.push(`${p.name}: a valid time (HH:MM) is required for each reading`);
      continue;
    }
    const key = `${p.id}|${time}`;
    if (seen.has(key)) {
      errors.push(`${p.name}: duplicate reading${time ? ` at ${time}` : ''}`);
      continue;
    }
    seen.add(key);
    if (ev.outOfRange) outOfRange++;
    rows.push({
      parameterId: p.id,
      readingTime: time,
      valueNumber: ev.valueNumber ?? null,
      valueText: ev.valueText ?? null,
      outOfRange: ev.outOfRange,
    });
  }
  return { rows, errors, outOfRange };
}

// Names of required parameters that have no reading.
function missingRequired(params, rows) {
  const have = new Set(rows.map((r) => r.parameterId));
  return params.filter((p) => p.isRequired && p.isActive && !have.has(p.id)).map((p) => p.name);
}

module.exports = { evaluateReading, prepareReadings, missingRequired };
