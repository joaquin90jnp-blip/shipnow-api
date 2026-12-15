import { describe, it } from 'node:test';
import assert from 'node:assert';
import { PRODUCT_STATUS, USER_ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../../src/constants/index.js';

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
  it('HTTP_STATUS has required values and is frozen', () => {
    assert.strictEqual(HTTP_STATUS.OK, 200);
    assert.strictEqual(HTTP_STATUS.CREATED, 201);
    assert.strictEqual(HTTP_STATUS.NO_CONTENT, 204);
    assert.strictEqual(HTTP_STATUS.BAD_REQUEST, 400);
    assert.strictEqual(HTTP_STATUS.NOT_FOUND, 404);
    assert.strictEqual(HTTP_STATUS.INTERNAL_SERVER_ERROR, 500);
    assert.throws(() => { HTTP_STATUS.TEAPOT = 418; }, /Cannot add property/);
  });
  it('ERROR_MESSAGES has required values and is frozen', () => {
    assert.strictEqual(ERROR_MESSAGES.PRODUCT_NOT_FOUND, 'Producto no encontrado');
    assert.strictEqual(ERROR_MESSAGES.USER_NOT_FOUND, 'Usuario no encontrado');
    assert.throws(() => { ERROR_MESSAGES.OTHER = 'x'; }, /Cannot add property/);
  });
});