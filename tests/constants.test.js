import assert from 'node:assert/strict';
import test from 'node:test';

import { PRODUCT_STATUS, ROLES } from '../src/constants/index.js';

test('exports the expected product statuses', () => {
  assert.deepEqual(PRODUCT_STATUS, {
    AVAILABLE: 'AVAILABLE',
    OUT_OF_STOCK: 'OUT_OF_STOCK',
  });
});

test('exports the expected user roles', () => {
  assert.deepEqual(ROLES, {
    ADMIN: 'ADMIN',
    USER: 'USER',
  });
});

test('freezes the exported constant objects', () => {
  assert.equal(Object.isFrozen(PRODUCT_STATUS), true);
  assert.equal(Object.isFrozen(ROLES), true);
});
