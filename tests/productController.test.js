import assert from 'node:assert/strict';
import test from 'node:test';

import defaultProductController, {
  createProductController,
} from '../src/controllers/productController.js';

function createFakeService(overrides = {}) {
  const calls = [];
  const implementations = {
    findAll: async () => [],
    findById: async (id) => ({ id }),
    create: async (data) => ({ id: 'new-id', ...data }),
    updateById: async (id, data) => ({ id, ...data }),
    deleteById: async () => undefined,
    ...overrides,
  };

  return {
    calls,
    async findAll(...args) {
      calls.push({ method: 'findAll', args });
      return implementations.findAll(...args);
    },
    async findById(...args) {
      calls.push({ method: 'findById', args });
      return implementations.findById(...args);
    },
    async create(...args) {
      calls.push({ method: 'create', args });
      return implementations.create(...args);
    },
    async updateById(...args) {
      calls.push({ method: 'updateById', args });
      return implementations.updateById(...args);
    },
    async deleteById(...args) {
      calls.push({ method: 'deleteById', args });
      return implementations.deleteById(...args);
    },
  };
}

function createFakeResponse() {
  return {
    statusCode: null,
    jsonCalls: [],
    sendCalls: [],
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.jsonCalls.push(body);
      return this;
    },
    send(body) {
      this.sendCalls.push(body);
      return this;
    },
  };
}

function createNextSpy() {
  const calls = [];
  return {
    calls,
    next(error) {
      calls.push(error);
    },
  };
}

function createRequest({ id, body } = {}) {
  return {
    params: id === undefined ? {} : { id },
    body: body ?? {},
  };
}

test('exports the controller factory and default controller', () => {
  assert.equal(typeof createProductController, 'function');
  assert.ok(defaultProductController);

  for (const method of [
    'getAll',
    'getById',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof defaultProductController[method], 'function');
  }
});

test('getAll returns the service list with status 200', async () => {
  const products = [
    { id: 'product-1', name: 'Product 1' },
    { id: 'product-2', name: 'Product 2' },
  ];
  const service = createFakeService({ findAll: async () => products });
  const controller = createProductController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.getAll(createRequest(), response, next.next);

  assert.deepEqual(service.calls, [{ method: 'findAll', args: [] }]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [products]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('getById returns the service product with status 200', async () => {
  const product = { id: 'product-1', name: 'Product 1' };
  const service = createFakeService({ findById: async (id) => ({ ...product, id }) });
  const controller = createProductController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.getById(
    createRequest({ id: 'product-1' }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'findById', args: ['product-1'] },
  ]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [{ ...product, id: 'product-1' }]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('create returns the service product with status 201', async () => {
  const body = { name: 'New product', price: 10, stock: 3 };
  const createdProduct = { id: 'new-id', ...body };
  const service = createFakeService({ create: async (data) => ({ ...createdProduct, ...data }) });
  const controller = createProductController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.create(createRequest({ body }), response, next.next);

  assert.deepEqual(service.calls, [{ method: 'create', args: [body] }]);
  assert.equal(response.statusCode, 201);
  assert.deepEqual(response.jsonCalls, [createdProduct]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('updateById returns the service product with status 200', async () => {
  const body = { name: 'Updated product', price: 20 };
  const updatedProduct = { id: 'product-1', ...body };
  const service = createFakeService({
    updateById: async (id, data) => ({ ...updatedProduct, id, ...data }),
  });
  const controller = createProductController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.updateById(
    createRequest({ id: 'product-1', body }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'updateById', args: ['product-1', body] },
  ]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [updatedProduct]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('deleteById calls the service and sends status 204 without a body', async () => {
  const service = createFakeService();
  const controller = createProductController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.deleteById(
    createRequest({ id: 'product-1' }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'deleteById', args: ['product-1'] },
  ]);
  assert.equal(response.statusCode, 204);
  assert.deepEqual(response.jsonCalls, []);
  assert.equal(response.sendCalls.length, 1);
  assert.equal(response.sendCalls[0], undefined);
  assert.deepEqual(next.calls, []);
});

const ERROR_SCENARIOS = [
  {
    controllerMethod: 'getAll',
    serviceMethod: 'findAll',
    request: {},
    expectedCall: { method: 'findAll', args: [] },
  },
  {
    controllerMethod: 'getById',
    serviceMethod: 'findById',
    request: { id: 'product-1' },
    expectedCall: { method: 'findById', args: ['product-1'] },
  },
  {
    controllerMethod: 'create',
    serviceMethod: 'create',
    request: { body: { name: 'New product' } },
    expectedCall: {
      method: 'create',
      args: [{ name: 'New product' }],
    },
  },
  {
    controllerMethod: 'updateById',
    serviceMethod: 'updateById',
    request: { id: 'product-1', body: { name: 'Updated' } },
    expectedCall: {
      method: 'updateById',
      args: ['product-1', { name: 'Updated' }],
    },
  },
  {
    controllerMethod: 'deleteById',
    serviceMethod: 'deleteById',
    request: { id: 'product-1' },
    expectedCall: { method: 'deleteById', args: ['product-1'] },
  },
];

for (const scenario of ERROR_SCENARIOS) {
  test(`${scenario.controllerMethod} forwards service errors to next`, async () => {
    const expectedError = new Error(`${scenario.serviceMethod} failed`);
    const service = createFakeService({
      [scenario.serviceMethod]: async () => {
        throw expectedError;
      },
    });
    const controller = createProductController(service);
    const response = createFakeResponse();
    const next = createNextSpy();

    await controller[scenario.controllerMethod](
      createRequest(scenario.request),
      response,
      next.next,
    );

    assert.deepEqual(service.calls, [scenario.expectedCall]);
    assert.deepEqual(next.calls, [expectedError]);
    assert.equal(response.statusCode, null);
    assert.deepEqual(response.jsonCalls, []);
    assert.deepEqual(response.sendCalls, []);
  });
}
