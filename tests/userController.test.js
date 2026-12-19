import assert from 'node:assert/strict';
import test from 'node:test';

import defaultUserController, {
  createUserController,
  userController,
} from '../src/controllers/userController.js';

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

test('exports the controller factory and default controller instance', () => {
  assert.equal(typeof createUserController, 'function');
  assert.equal(typeof userController, 'object');
  assert.notEqual(userController, createUserController);
  assert.equal(defaultUserController, userController);

  for (const method of [
    'getAll',
    'getById',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof userController[method], 'function');
  }
});

test('getAll returns the service list with status 200', async () => {
  const users = [
    { id: 'user-1', name: 'User 1' },
    { id: 'user-2', name: 'User 2' },
  ];
  const service = createFakeService({ findAll: async () => users });
  const controller = createUserController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.getAll(createRequest(), response, next.next);

  assert.deepEqual(service.calls, [{ method: 'findAll', args: [] }]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [users]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('getById returns the service user with status 200', async () => {
  const user = { id: 'user-1', name: 'User 1' };
  const service = createFakeService({
    findById: async (id) => ({ ...user, id }),
  });
  const controller = createUserController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.getById(
    createRequest({ id: 'user-1' }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'findById', args: ['user-1'] },
  ]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [{ ...user, id: 'user-1' }]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('create returns the service user with status 201', async () => {
  const body = { name: 'New user', email: 'new@example.com' };
  const createdUser = { id: 'new-id', ...body };
  const service = createFakeService({
    create: async (data) => ({ ...createdUser, ...data }),
  });
  const controller = createUserController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.create(createRequest({ body }), response, next.next);

  assert.deepEqual(service.calls, [{ method: 'create', args: [body] }]);
  assert.equal(response.statusCode, 201);
  assert.deepEqual(response.jsonCalls, [createdUser]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('updateById returns the service user with status 200', async () => {
  const body = { name: 'Updated user' };
  const updatedUser = { id: 'user-1', ...body };
  const service = createFakeService({
    updateById: async (id, data) => ({ ...updatedUser, id, ...data }),
  });
  const controller = createUserController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.updateById(
    createRequest({ id: 'user-1', body }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'updateById', args: ['user-1', body] },
  ]);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.jsonCalls, [updatedUser]);
  assert.deepEqual(response.sendCalls, []);
  assert.deepEqual(next.calls, []);
});

test('deleteById calls the service and sends status 204 without a body', async () => {
  const service = createFakeService();
  const controller = createUserController(service);
  const response = createFakeResponse();
  const next = createNextSpy();

  await controller.deleteById(
    createRequest({ id: 'user-1' }),
    response,
    next.next,
  );

  assert.deepEqual(service.calls, [
    { method: 'deleteById', args: ['user-1'] },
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
    request: { id: 'user-1' },
    expectedCall: { method: 'findById', args: ['user-1'] },
  },
  {
    controllerMethod: 'create',
    serviceMethod: 'create',
    request: { body: { name: 'New user' } },
    expectedCall: {
      method: 'create',
      args: [{ name: 'New user' }],
    },
  },
  {
    controllerMethod: 'updateById',
    serviceMethod: 'updateById',
    request: { id: 'user-1', body: { name: 'Updated user' } },
    expectedCall: {
      method: 'updateById',
      args: ['user-1', { name: 'Updated user' }],
    },
  },
  {
    controllerMethod: 'deleteById',
    serviceMethod: 'deleteById',
    request: { id: 'user-1' },
    expectedCall: { method: 'deleteById', args: ['user-1'] },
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
    const controller = createUserController(service);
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
