import { describe, it, mock } from 'node:test';
import assert from 'node:assert';
import { ProductController } from '../../src/controllers/ProductController.js';
import { AppError } from '../../src/errors/AppError.js';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../src/constants/index.js';

describe('ProductController', () => {
  it('getAll calls service and returns 200', async () => {
    const mockService = { getAll: mock.fn(() => [{ name: 'P1' }]) };
    const controller = new ProductController(mockService);
    const req = { query: {} };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getAll(req, res);
    assert.strictEqual(res.status.mock.callCount(), 1);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.OK]);
    assert.strictEqual(res.json.mock.callCount(), 1);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [[{ name: 'P1' }]]);
  });
  it('getById returns 404 when service throws not found', async () => {
    const mockService = {
      getById: mock.fn(() => { throw new AppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND); }),
    };
    const controller = new ProductController(mockService);
    const req = { params: { id: '123' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getById(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NOT_FOUND]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.PRODUCT_NOT_FOUND }]);
  });
  it('create returns 201 on success', async () => {
    const mockService = { create: mock.fn(() => ({ name: 'New', _id: '1' })) };
    const controller = new ProductController(mockService);
    const req = { body: { name: 'New', description: 'd', price: 10, stock: 5 } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.CREATED]);
  });
  it('update returns 400 on validation error', async () => {
    const mockService = {
      update: mock.fn(() => { throw new AppError(ERROR_MESSAGES.PRICE_INVALID, HTTP_STATUS.BAD_REQUEST); }),
    };
    const controller = new ProductController(mockService);
    const req = { params: { id: '1' }, body: { price: -5 } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.update(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.BAD_REQUEST]);
  });
  it('delete returns 204 on success', async () => {
    const mockService = { delete: mock.fn(() => ({})) };
    const controller = new ProductController(mockService);
    const req = { params: { id: '1' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.delete(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NO_CONTENT]);
  });
  it('returns 500 when service throws an unexpected error', async () => {
    const mockService = { getAll: mock.fn(() => { throw new Error('boom'); }) };
    const controller = new ProductController(mockService);
    const req = { query: {} };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getAll(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.INTERNAL_SERVER_ERROR]);
  });
});