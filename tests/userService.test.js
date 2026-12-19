import assert from 'node:assert/strict';
import test from 'node:test';

import { ROLES } from '../src/constants/index.js';
import { HttpError } from '../src/utils/httpError.js';
import defaultUserService, {
  createUserService,
  userService,
} from '../src/services/userService.js';

const USERS = [
  {
    _id: 'user-1',
    name: 'Alice',
    email: 'alice@example.com',
    role: ROLES.USER,
  },
  {
    _id: 'user-2',
    name: 'Bob',
    email: 'bob@example.com',
    role: ROLES.ADMIN,
  },
];

function createFakeRepository(overrides = {}) {
  const calls = [];
  const implementations = {
    findAll: async () => USERS,
    findById: async (id) =>
      id === 'missing'
        ? null
        : { _id: id, name: 'Alice', email: 'alice@example.com', role: ROLES.USER },
    findByEmail: async () => null,
    create: async (data) => ({ _id: 'new-id', ...data }),
    updateById: async (id, data) =>
      id === 'missing' ? null : { _id: id, ...data },
    deleteById: async (id) => (id === 'missing' ? null : { _id: id }),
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
    async findByEmail(...args) {
      calls.push({ method: 'findByEmail', args });
      return implementations.findByEmail(...args);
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

function createService(repositoryOverrides = {}) {
  const repository = createFakeRepository(repositoryOverrides);
  return { repository, service: createUserService(repository) };
}

async function assertHttpError(operation, statusCode, code) {
  await assert.rejects(operation, (error) => {
    assert.ok(error instanceof HttpError, 'should throw HttpError');
    assert.equal(error.statusCode, statusCode);
    assert.equal(error.code, code);
    return true;
  });
}

test('exports a user service instance with the CRUD methods', () => {
  assert.equal(typeof userService, 'object');
  assert.notEqual(userService, createUserService);
  assert.equal(defaultUserService, userService);

  for (const method of [
    'findAll',
    'findById',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof userService[method], 'function');
  }
});

test('findAll delegates to the repository and returns the user list', async () => {
  const { repository, service } = createService();

  const result = await service.findAll();

  assert.deepEqual(repository.calls, [{ method: 'findAll', args: [] }]);
  assert.deepEqual(result, USERS);
});

test('findById delegates to the repository and returns the user', async () => {
  const { repository, service } = createService();

  const result = await service.findById('user-1');

  assert.deepEqual(repository.calls, [
    { method: 'findById', args: ['user-1'] },
  ]);
  assert.equal(result._id, 'user-1');
});

test('findById throws 404 when the user does not exist', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.findById('missing'),
    404,
    'NOT_FOUND',
  );

  assert.deepEqual(repository.calls, [
    { method: 'findById', args: ['missing'] },
  ]);
});

test('deleteById delegates to the repository and returns the deleted user', async () => {
  const { repository, service } = createService();

  const result = await service.deleteById('user-1');

  assert.deepEqual(repository.calls, [
    { method: 'deleteById', args: ['user-1'] },
  ]);
  assert.deepEqual(result, { _id: 'user-1' });
});

test('deleteById throws 404 when the user does not exist', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.deleteById('missing'),
    404,
    'NOT_FOUND',
  );

  assert.deepEqual(repository.calls, [
    { method: 'deleteById', args: ['missing'] },
  ]);
});

test('create rejects invalid request bodies', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.create(null),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create([]),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('create rejects missing, blank, or non-string names', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.create({ email: 'alice@example.com' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: '   ', email: 'alice@example.com' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: 42, email: 'alice@example.com' }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('create rejects missing, malformed, or non-string emails', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.create({ name: 'Alice' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: 'Alice', email: 'not-an-email' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.create({ name: 'Alice', email: 42 }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('create rejects roles outside the allowed enum', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () =>
      service.create({
        name: 'Alice',
        email: 'alice@example.com',
        role: 'OWNER',
      }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('create rejects a null role', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () =>
      service.create({
        name: 'Alice',
        email: 'alice@example.com',
        role: null,
      }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('create normalizes fields and sends only allowed values', async () => {
  const { repository, service } = createService();
  const input = {
    name: '  Alice Smith  ',
    email: '  ALICE@EXAMPLE.COM  ',
    role: ROLES.ADMIN,
    unknown: 'ignored',
  };

  const result = await service.create(input);

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['alice@example.com'] },
    {
      method: 'create',
      args: [
        {
          name: 'Alice Smith',
          email: 'alice@example.com',
          role: ROLES.ADMIN,
        },
      ],
    },
  ]);
  assert.equal(result._id, 'new-id');
  assert.equal(result.email, 'alice@example.com');
});

test('create defaults the role to USER', async () => {
  const { repository, service } = createService();

  await service.create({ name: 'Alice', email: 'alice@example.com' });

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['alice@example.com'] },
    {
      method: 'create',
      args: [
        {
          name: 'Alice',
          email: 'alice@example.com',
          role: ROLES.USER,
        },
      ],
    },
  ]);
});

test('create throws 409 when the normalized email already exists', async () => {
  const { repository, service } = createService({
    findByEmail: async () => ({ _id: 'existing-id' }),
  });

  await assertHttpError(
    () =>
      service.create({
        name: 'Alice',
        email: '  ALICE@EXAMPLE.COM  ',
      }),
    409,
    'CONFLICT',
  );

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['alice@example.com'] },
  ]);
});

test('update rejects invalid request bodies', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', null),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.updateById('user-1', []),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update requires at least one allowed field', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', {}),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.updateById('user-1', { unknown: 'ignored' }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update rejects missing, blank, or non-string names', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', { name: '' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.updateById('user-1', { name: '   ' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.updateById('user-1', { name: 42 }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update rejects malformed or non-string emails', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', { email: 'not-an-email' }),
    400,
    'VALIDATION_ERROR',
  );
  await assertHttpError(
    () => service.updateById('user-1', { email: 42 }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update rejects roles outside the allowed enum', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', { role: 'OWNER' }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update rejects a null role', async () => {
  const { repository, service } = createService();

  await assertHttpError(
    () => service.updateById('user-1', { role: null }),
    400,
    'VALIDATION_ERROR',
  );

  assert.deepEqual(repository.calls, []);
});

test('update normalizes a partial name without checking email uniqueness', async () => {
  const { repository, service } = createService();

  const result = await service.updateById('user-1', {
    name: '  Updated Alice  ',
    unknown: 'ignored',
  });

  assert.deepEqual(repository.calls, [
    {
      method: 'updateById',
      args: ['user-1', { name: 'Updated Alice' }],
    },
  ]);
  assert.equal(result._id, 'user-1');
  assert.equal(result.name, 'Updated Alice');
});

test('update normalizes email and checks uniqueness before updating', async () => {
  const { repository, service } = createService();

  await service.updateById('user-1', {
    email: '  NEW@EXAMPLE.COM  ',
    role: ROLES.ADMIN,
    unknown: 'ignored',
  });

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['new@example.com'] },
    {
      method: 'updateById',
      args: [
        'user-1',
        { email: 'new@example.com', role: ROLES.ADMIN },
      ],
    },
  ]);
});

test('update allows the same email when the existing user id matches', async () => {
  const { repository, service } = createService({
    findByEmail: async () => ({ _id: 'user-1' }),
  });

  await service.updateById('user-1', { email: 'alice@example.com' });

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['alice@example.com'] },
    {
      method: 'updateById',
      args: ['user-1', { email: 'alice@example.com' }],
    },
  ]);
});

test('update throws 409 when the email belongs to another user', async () => {
  const { repository, service } = createService({
    findByEmail: async () => ({ _id: 'user-2' }),
  });

  await assertHttpError(
    () => service.updateById('user-1', { email: 'bob@example.com' }),
    409,
    'CONFLICT',
  );

  assert.deepEqual(repository.calls, [
    { method: 'findByEmail', args: ['bob@example.com'] },
  ]);
});

test('update throws 404 when the repository does not update the user', async () => {
  const { repository, service } = createService({
    updateById: async () => null,
  });

  await assertHttpError(
    () => service.updateById('missing', { name: 'Updated' }),
    404,
    'NOT_FOUND',
  );

  assert.deepEqual(repository.calls, [
    {
      method: 'updateById',
      args: ['missing', { name: 'Updated' }],
    },
  ]);
});
