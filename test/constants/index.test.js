import { describe, it } from 'node:test';
import assert from 'node:assert';
import { PRODUCT_STATUS, USER_ROLES } from '../../src/constants/index.js';

describe('constants', () => {
  it('PRODUCT_STATUS has required values and is frozen', () => {
    assert.strictEqual(PRODUCT_STATUS.AVAILABLE, 'AVAILABLE');
    assert.strictEqual(PRODUCT_STATUS.OUT_OF_STOCK, 'OUT_OF_STOCK');
    assert.strictEqual(PRODUCT_STATUS.DISCONTINUED, 'DISCONTINUED');
    assert.throws(() => { PRODUCT_STATUS.NEW = 'x'; }, /Cannot add property/);
  });
  it('USER_ROLES has required values and is frozen', () => {
    assert.strictEqual(USER_ROLES.ADMIN, 'ADMIN');
    assert.strictEqual(USER_ROLES.USER, 'USER');
    assert.throws(() => { USER_ROLES.GUEST = 'x'; }, /Cannot add property/);
  });
});