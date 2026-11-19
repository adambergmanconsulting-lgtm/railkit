'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { clockErrors } = require('./check-unused-export');

test('queued clock fails when due is before today', () => {
  const errors = clockErrors(
    { owner: 'maintainer', due: '2020-01-01' },
    '2026-11-16',
    'unused-export queued'
  );
  assert.equal(errors.some((line) => line.includes('before 2026-11-16')), true);
});

test('queued clock allows a due of today', () => {
  const errors = clockErrors(
    { owner: 'maintainer', due: '2026-11-16' },
    '2026-11-16',
    'unused-export queued'
  );
  assert.deepEqual(errors, []);
});

test('queued clock requires owner and a real date', () => {
  const errors = clockErrors({ owner: ' ', due: 'tomorrow' }, '2026-11-16', 'unused-export queued');
  assert.equal(errors.length, 2);
});
