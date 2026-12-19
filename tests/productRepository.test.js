import assert from 'node:assert/strict';
import test from 'node:test';

const PUBLIC_PROJECTION = {
  name: 1,
  description: 1,
  price: 1,
  stock: 1,
  status: 1,
  createdAt: 1,
  updatedAt: 1,
};

function createFakeModel() {
  const calls = [];
  const products = [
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
      return createQuery('find', { filter }, () => products);
    },
    findById(id) {
      return createQuery('findById', { id }, () => {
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
      });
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
        () => {
          if (id === 'notfound') return null;
          return {
            _id: id,
            ...data,
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date(),
          };
        },
      );
    },
    findByIdAndDelete(id) {
      return createQuery('findByIdAndDelete', { id }, () => {
        if (id === 'notfound') return null;
        return { _id: id };
      });
    },
    _calls: calls,
  };
}

function getCall(fakeModel, type) {
  const matchingCalls = fakeModel._calls.filter((call) => call.type === type);
  assert.equal(matchingCalls.length, 1, `Expected exactly one ${type} call`);
  return matchingCalls[0];
}

test('exports a product repository instance with the CRUD methods', async () => {
  const { createProductRepository, productRepository } = await import(
    '../src/repositories/productRepository.js'
  );

  assert.equal(typeof productRepository, 'object');
  assert.notEqual(productRepository, createProductRepository);

  for (const method of [
    'findAll',
    'findById',
    'create',
    'updateById',
    'deleteById',
  ]) {
    assert.equal(typeof productRepository[method], 'function');
  }
});

test('productRepository findAll calls model.find with empty filter, public projection, sort createdAt desc, and lean', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.findAll();

  const findCall = getCall(fakeModel, 'find');
  assert.deepEqual(findCall.filter, {});
  assert.deepEqual(findCall.select, PUBLIC_PROJECTION);
  assert.deepEqual(findCall.sort, { createdAt: -1 });
  assert.equal(findCall.lean, true);
  assert.equal(Array.isArray(result), true);
  assert.equal(result.length, 2);
});

test('productRepository findById calls model.findById with id, public projection, and lean', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.findById('abc123');

  const call = getCall(fakeModel, 'findById');
  assert.equal(call.id, 'abc123');
  assert.deepEqual(call.select, PUBLIC_PROJECTION);
  assert.equal(call.lean, true);
  assert.equal(result._id, 'abc123');
  assert.equal(result.name, 'Product');
});

test('productRepository findById returns null when not found', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.findById('notfound');

  getCall(fakeModel, 'findById');
  assert.equal(result, null);
});

test('productRepository create calls model.create with data and returns plain object via toObject', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const input = {
    name: 'New',
    description: 'Desc',
    price: 15,
    stock: 3,
    status: 'AVAILABLE',
  };
  const result = await repo.create(input);

  const call = getCall(fakeModel, 'create');
  assert.deepEqual(call.data, input);
  assert.equal(result._id, 'new-id');
  assert.equal(result.name, 'New');
  assert.equal('toObject' in result, false);
});

test('productRepository updateById calls model.findByIdAndUpdate with id, data, options new:true runValidators:true, public projection, and lean', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.updateById('abc123', { name: 'Updated', price: 25 });

  const call = getCall(fakeModel, 'findByIdAndUpdate');
  assert.equal(call.id, 'abc123');
  assert.deepEqual(call.data, { name: 'Updated', price: 25 });
  assert.deepEqual(call.options, { new: true, runValidators: true });
  assert.deepEqual(call.select, PUBLIC_PROJECTION);
  assert.equal(call.lean, true);
  assert.equal(result._id, 'abc123');
  assert.equal(result.name, 'Updated');
});

test('productRepository updateById returns null when not found', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.updateById('notfound', { name: 'Updated' });

  getCall(fakeModel, 'findByIdAndUpdate');
  assert.equal(result, null);
});

test('productRepository deleteById calls model.findByIdAndDelete with id, projection _id, and lean', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.deleteById('abc123');

  const call = getCall(fakeModel, 'findByIdAndDelete');
  assert.equal(call.id, 'abc123');
  assert.deepEqual(call.select, { _id: 1 });
  assert.equal(call.lean, true);
  assert.deepEqual(result, { _id: 'abc123' });
});

test('productRepository deleteById returns null when not found', async () => {
  const { createProductRepository } = await import(
    '../src/repositories/productRepository.js'
  );
  const fakeModel = createFakeModel();
  const repo = createProductRepository(fakeModel);

  const result = await repo.deleteById('notfound');

  getCall(fakeModel, 'findByIdAndDelete');
  assert.equal(result, null);
});
