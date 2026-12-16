const test = require('node:test');
const assert = require('node:assert');
const { evaluateReading, prepareReadings, missingRequired } = require('../src/services/readings');

const num = { id: 1, name: 'Param A', dataType: 'NUMBER', minValue: 10, maxValue: 20, isRequired: true, timeBased: false, isActive: true };
const timed = { id: 2, name: 'Param B', dataType: 'NUMBER', minValue: null, maxValue: null, isRequired: false, timeBased: true, isActive: true };

test('in-range value is accepted', () => assert.deepStrictEqual(evaluateReading(num, '15'), { valueNumber: 15, outOfRange: false }));
test('out-of-range value is flagged, not rejected', () => assert.strictEqual(evaluateReading(num, 25).outOfRange, true));
test('boundary values are in range', () => { assert.strictEqual(evaluateReading(num, 10).outOfRange, false); assert.strictEqual(evaluateReading(num, 20).outOfRange, false); });
test('non numeric input is an error', () => assert.ok(evaluateReading(num, 'abc').error));
test('blank is empty', () => assert.ok(evaluateReading(num, '  ').empty));
test('time-based readings need HH:MM and unique times', () => {
  const bad = prepareReadings([timed], [{ parameterId: 2, readingTime: '', value: 5 }]);
  assert.strictEqual(bad.errors.length, 1);
  const dup = prepareReadings([timed], [{ parameterId: 2, readingTime: '08:00', value: 5 }, { parameterId: 2, readingTime: '08:00', value: 6 }]);
  assert.strictEqual(dup.errors.length, 1);
  const ok = prepareReadings([timed], [{ parameterId: 2, readingTime: '08:00', value: 5 }, { parameterId: 2, readingTime: '12:00', value: 6 }]);
  assert.strictEqual(ok.rows.length, 2);
});
test('parameter from another equipment is rejected', () => assert.strictEqual(prepareReadings([num], [{ parameterId: 99, value: 1 }]).errors.length, 1));
test('missing required readings are listed', () => assert.deepStrictEqual(missingRequired([num, timed], []), ['Param A']));
