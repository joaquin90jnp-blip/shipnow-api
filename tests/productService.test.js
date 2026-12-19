import assert from 'node:assert/strict';
import test from 'node:test';

import { HttpError } from '../src/utils/httpError.js';

function createFakeRepository() {
  const calls = [];
  return {
    async findAll() {
      calls.push({ method: 'findAll', args: [] });
      return [
        {
          _id: 'id1',
          name: 'Product A',
          description: 'Desc A',
          price: 10,
          stock: 5,
          status: 'AVAILABLE',
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
        {
          _id: 'id2',
          name: 'Product B',
          description: 'Desc B',
          price: 20,
          stock: 0,
          status: 'OUT_OF_STOCK',
          createdAt: new Date('2024-01-02'),
          updatedAt: new Date('2024-01-02'),
        },
      ];
    },
    async findById(id) {
      calls.push({ method: 'findById', args: [id] });
      if (id === 'notfound') return null;
      return {
        _id: id,
        name: 'Product',
        description: 'Desc',
        price: 10,
        stock: 5,
        status: 'AVAILABLE',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };
    },
    async create(data) {
      calls.push({ method: 'create', args: [data] });
      return {
        _id: 'new-id',
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    },
    async updateById(id, data) {
      calls.push({ method: 'updateById', args: [id, data] });
      if (id === 'notfound') return null;
      return {
        _id: id,
        ...data,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      };
    },
    async deleteById(id) {
      calls.push({ method: 'deleteById', args: [id] });
      if (id === 'notfound') return null;
      return { _id: id };
    },
    _calls: calls,
  };
}

async function createService() {
  const { createProductService } = await import(
    '../src/services/productService.js'
  );
  const repository = createFakeRepository();
  return { repository, service: createProductService(repository) };
}

async function assertHttpError(operation, statusCode, code) {
  await assert.rejects(operation, (error) => {
    assert.ok(error instanceof HttpError, 'should throw HttpError');
    assert.equal(error.statusCode, statusCode);
    assert.equal(error.code, code);
    return true;
  });
}

test('exports a product service instance with the CRUD methods', async () => {
  const { createProductService, productService } = await import(
    '../src/services/productService.js'
  );

  assert.equal(typeof productService, 'object');
  assert.notEqual(productService, createProductService);

  for (const method of [
    'findAll',
    'findById',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof productService[method], 'function');
  }
});

test('productService findAll delegates to repository and returns list', async () => {
  const { repository, service } = await createService();

  const result = await service.findAll();

  assert.equal(repository._calls[0].method, 'findAll');
  assert.equal(Array.isArray(result), true);
  assert.equal(result.length, 2);
});

test('productService findById delegates to repository and returns product', async () => {
  const { repository, service } = await createService();

  const result = await service.findById('abc123');

  assert.equal(repository._calls[0].method, 'findById');
  assert.equal(repository._calls[0].args[0], 'abc123');
  assert.equal(result._id, 'abc123');
  assert.equal(result.name, 'Product');
});

test('productService findById throws 404 HttpError when not found', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.findById('notfound'),
    404,
    'NOT_FOUND',
  );
});

test('productService create validates name required non-empty string', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.create({ name: '', price: 10, stock: 5 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService create validates price finite number >= 0', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.create({ name: 'Test', price: -1, stock: 5 }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: 'Test', price: Number.NaN, stock: 5 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService create validates stock integer >= 0', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.create({ name: 'Test', price: 10, stock: -1 }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: 'Test', price: 10, stock: 1.5 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService create rejects a non-string description', async () => {
  const { service } = await createService();

  await assertHttpError(
    () =>
      service.create({
        name: 'Test',
        description: 123,
        price: 10,
        stock: 5,
      }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService create rejects a null description', async () => {
  const { repository, service } = await createService();

  await assertHttpError(
    () =>
      service.create({
        name: 'Test',
        description: null,
        price: 10,
        stock: 5,
      }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository._calls, []);
});

test('productService create trims name and description', async () => {
  const { repository, service } = await createService();

  await service.create({
    name: '  Test  ',
    description: '  Desc  ',
    price: 10,
    stock: 5,
  });

  const call = repository._calls.find((entry) => entry.method === 'create');
  assert.equal(call.args[0].name, 'Test');
  assert.equal(call.args[0].description, 'Desc');
});

test('productService create defaults description to empty string', async () => {
  const { repository, service } = await createService();

  await service.create({ name: 'Test', price: 10, stock: 5 });

  const call = repository._calls.find((entry) => entry.method === 'create');
  assert.equal(call.args[0].description, '');
});

test('productService create derives status AVAILABLE when stock > 0', async () => {
  const { repository, service } = await createService();

  await service.create({ name: 'Test', price: 10, stock: 5 });

  const call = repository._calls.find((entry) => entry.method === 'create');
  assert.equal(call.args[0].status, 'AVAILABLE');
});

test('productService create derives status OUT_OF_STOCK when stock === 0', async () => {
  const { repository, service } = await createService();

  await service.create({ name: 'Test', price: 10, stock: 0 });

  const call = repository._calls.find((entry) => entry.method === 'create');
  assert.equal(call.args[0].status, 'OUT_OF_STOCK');
});

test('productService create ignores provided status and unknown fields', async () => {
  const { repository, service } = await createService();

  await service.create({
    name: 'Test',
    price: 10,
    stock: 5,
    status: 'OUT_OF_STOCK',
    unknown: 'field',
  });

  const call = repository._calls.find((entry) => entry.method === 'create');
  assert.equal(call.args[0].status, 'AVAILABLE');
  assert.equal('unknown' in call.args[0], false);
});

test('productService create calls repository with only allowed and derived fields', async () => {
  const { repository, service } = await createService();

  await service.create({
    name: 'Test',
    description: 'Desc',
    price: 10,
    stock: 5,
  });

  const call = repository._calls.find((entry) => entry.method === 'create');
  const allowedKeys = ['name', 'description', 'price', 'stock', 'status'].sort();
  assert.deepEqual(Object.keys(call.args[0]).sort(), allowedKeys);
});

test('productService updateById validates name if present', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.updateById('abc123', { name: '' }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService updateById validates price if present', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.updateById('abc123', { price: -5 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService updateById validates stock if present', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.updateById('abc123', { stock: -1 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService updateById rejects a non-string description', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.updateById('abc123', { description: 123 }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService updateById rejects a null description', async () => {
  const { repository, service } = await createService();

  await assertHttpError(
    () => service.updateById('abc123', { description: null }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository._calls, []);
});

test('productService updateById rejects when no updatable fields provided', async () => {
  const { service } = await createService();

  await assertHttpError(
    () =>
      service.updateById('abc123', {
        status: 'AVAILABLE',
        unknown: 'field',
      }),
    400,
    'VALIDATION_ERROR',
  );
});

test('productService updateById ignores status and unknown fields', async () => {
  const { repository, service } = await createService();

  await service.updateById('abc123', {
    name: 'Updated',
    status: 'OUT_OF_STOCK',
    unknown: 'field',
  });

  const call = repository._calls.find((entry) => entry.method === 'updateById');
  assert.equal(call.args[1].name, 'Updated');
  assert.equal('status' in call.args[1], false);
  assert.equal('unknown' in call.args[1], false);
});

test('productService updateById recalculates status when stock is present', async () => {
  const { repository, service } = await createService();

  await service.updateById('abc123', { stock: 0 });

  const call = repository._calls.find((entry) => entry.method === 'updateById');
  assert.equal(call.args[1].status, 'OUT_OF_STOCK');
});

test('productService updateById does not modify status when stock not present', async () => {
  const { repository, service } = await createService();

  await service.updateById('abc123', { name: 'Updated' });

  const call = repository._calls.find((entry) => entry.method === 'updateById');
  assert.equal('status' in call.args[1], false);
});

test('productService updateById throws 404 HttpError when not found', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.updateById('notfound', { name: 'Updated' }),
    404,
    'NOT_FOUND',
  );
});

test('productService deleteById delegates to repository', async () => {
  const { repository, service } = await createService();

  const result = await service.deleteById('abc123');

  assert.equal(repository._calls[0].method, 'deleteById');
  assert.equal(repository._calls[0].args[0], 'abc123');
  assert.deepEqual(result, { _id: 'abc123' });
});

test('productService deleteById throws 404 HttpError when not found', async () => {
  const { service } = await createService();

  await assertHttpError(
    () => service.deleteById('notfound'),
    404,
    'NOT_FOUND',
  );
});
