import { describe, it, mock } from 'node:test';
import assert from 'node:assert';
import { ProductController } from '../../src/controllers/ProductController.js';

describe('ProductController', () => {
  it('getAll calls service and returns 200', async () => {
    const mockService = { getAll: mock.fn(() => [{ name: 'P1' }]) };
    const controller = new ProductController(mockService);
    const req = { query: {} };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getAll(req, res);
    assert.strictEqual(res.status.mock.callCount(), 1);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [200]);
    assert.strictEqual(res.json.mock.callCount(), 1);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [[{ name: 'P1' }]]);
  });
  it('getById returns 404 when service throws', async () => {
    const mockService = { getById: mock.fn(() => { throw new Error('Producto no encontrado'); }) };
    const controller = new ProductController(mockService);
    const req = { params: { id: '123' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getById(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [404]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: 'Producto no encontrado' }]);
  });
  it('create returns 201 on success', async () => {
    const mockService = { create: mock.fn(() => ({ name: 'New', _id: '1' })) };
    const controller = new ProductController(mockService);
    const req = { body: { name: 'New', description: 'd', price: 10, stock: 5 } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [201]);
  });
  it('update returns 400 on validation error', async () => {
    const mockService = { update: mock.fn(() => { throw new Error('Price must be >= 0'); }) };
    const controller = new ProductController(mockService);
    const req = { params: { id: '1' }, body: { price: -5 } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.update(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [400]);
  });
  it('delete returns 204 on success', async () => {
    const mockService = { delete: mock.fn(() => ({})) };
    const controller = new ProductController(mockService);
    const req = { params: { id: '1' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.delete(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [204]);
  });
});