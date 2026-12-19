import assert from 'node:assert/strict';
import test from 'node:test';

import defaultUserRepository, {
  createUserRepository,
  userRepository,
} from '../src/repositories/userRepository.js';

const PUBLIC_PROJECTION = {
  name: 1,
  email: 1,
  role: 1,
  createdAt: 1,
  updatedAt: 1,
};

function createFakeModel() {
  const calls = [];
  const users = [
    {
      _id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      _id: 'user-2',
      name: 'Bob',
      email: 'bob@example.com',
      role: 'ADMIN',
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
  ];

  function createQuery(type, parameters, resolveResult) {
    return {
      projection: null,
      sortOrder: null,
      isLean: false,
      select(projection) {
        this.projection = projection;
        return this;
      },
      sort(sortOrder) {
        this.sortOrder = sortOrder;
        return this;
      },
      lean() {
        this.isLean = true;
        return this;
      },
      async exec() {
        calls.push({
          type,
          ...parameters,
          select: this.projection,
          sort: this.sortOrder,
          lean: this.isLean,
        });
        return resolveResult();
      },
    };
  }

  return {
    find(filter) {
      return createQuery('find', { filter }, () => users);
    },
    findById(id) {
      return createQuery('findById', { id }, () =>
        id === 'missing' ? null : users.find((user) => user._id === id),
      );
    },
    findOne(filter) {
      return createQuery('findOne', { filter }, () =>
        filter.email === 'missing@example.com'
          ? null
          : users.find((user) => user.email === filter.email),
      );
    },
    async create(data) {
      calls.push({ type: 'create', data });
      const plainDocument = {
        ...data,
        _id: 'new-id',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      return {
        ...plainDocument,
        toObject() {
          return { ...plainDocument };
        },
      };
    },
    findByIdAndUpdate(id, data, options) {
      return createQuery(
        'findByIdAndUpdate',
        { id, data, options },
        () =>
          id === 'missing'
            ? null
            : { _id: id, ...data, updatedAt: new Date('2024-01-03') },
      );
    },
    findByIdAndDelete(id) {
      return createQuery('findByIdAndDelete', { id }, () =>
        id === 'missing' ? null : { _id: id },
      );
    },
    _calls: calls,
  };
}

function getCall(fakeModel, type) {
  const matchingCalls = fakeModel._calls.filter((call) => call.type === type);
  assert.equal(matchingCalls.length, 1, `Expected exactly one ${type} call`);
  return matchingCalls[0];
}

test('exports a user repository instance with the CRUD methods', () => {
  assert.equal(typeof userRepository, 'object');
  assert.notEqual(userRepository, createUserRepository);
  assert.equal(defaultUserRepository, userRepository);

  for (const method of [
    'findAll',
    'findById',
    'findByEmail',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof userRepository[method], 'function');
  }
});

test('findAll returns users with the public projection, newest first, and lean', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.findAll();

  const call = getCall(fakeModel, 'find');
  assert.deepEqual(call.filter, {});
  assert.deepEqual(call.select, PUBLIC_PROJECTION);
  assert.deepEqual(call.sort, { createdAt: -1 });
  assert.equal(call.lean, true);
  assert.equal(result.length, 2);
  assert.equal(result[0].email, 'alice@example.com');
});

test('findById returns the user with the public projection and lean', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.findById('user-1');

  const call = getCall(fakeModel, 'findById');
  assert.equal(call.id, 'user-1');
  assert.deepEqual(call.select, PUBLIC_PROJECTION);
  assert.equal(call.lean, true);
  assert.equal(result._id, 'user-1');
  assert.equal(result.email, 'alice@example.com');
});

test('findById returns null when the user does not exist', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.findById('missing');

  getCall(fakeModel, 'findById');
  assert.equal(result, null);
});

test('findByEmail returns the user with an id-only projection and lean', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.findByEmail('alice@example.com');

  const call = getCall(fakeModel, 'findOne');
  assert.deepEqual(call.filter, { email: 'alice@example.com' });
  assert.deepEqual(call.select, { _id: 1 });
  assert.equal(call.lean, true);
  assert.equal(result._id, 'user-1');
});

test('findByEmail returns null when the email does not exist', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.findByEmail('missing@example.com');

  getCall(fakeModel, 'findOne');
  assert.equal(result, null);
});

test('create calls model.create and returns a plain object', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);
  const data = {
    name: 'Alice',
    email: 'alice@example.com',
    role: 'USER',
  };

  const result = await repository.create(data);

  const call = getCall(fakeModel, 'create');
  assert.deepEqual(call.data, data);
  assert.equal(result._id, 'new-id');
  assert.equal(result.name, 'Alice');
  assert.equal('toObject' in result, false);
});

test('updateById updates with validators and returns the public user', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);
  const data = { name: 'Updated' };

  const result = await repository.updateById('user-1', data);

  const call = getCall(fakeModel, 'findByIdAndUpdate');
  assert.equal(call.id, 'user-1');
  assert.deepEqual(call.data, data);
  assert.deepEqual(call.options, { new: true, runValidators: true });
  assert.deepEqual(call.select, PUBLIC_PROJECTION);
  assert.equal(call.lean, true);
  assert.equal(result._id, 'user-1');
  assert.equal(result.name, 'Updated');
});

test('updateById returns null when the user does not exist', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.updateById('missing', { name: 'Updated' });

  getCall(fakeModel, 'findByIdAndUpdate');
  assert.equal(result, null);
});

test('deleteById deletes with an id-only projection and lean', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.deleteById('user-1');

  const call = getCall(fakeModel, 'findByIdAndDelete');
  assert.equal(call.id, 'user-1');
  assert.deepEqual(call.select, { _id: 1 });
  assert.equal(call.lean, true);
  assert.deepEqual(result, { _id: 'user-1' });
});

test('deleteById returns null when the user does not exist', async () => {
  const fakeModel = createFakeModel();
  const repository = createUserRepository(fakeModel);

  const result = await repository.deleteById('missing');

  getCall(fakeModel, 'findByIdAndDelete');
  assert.equal(result, null);
});
