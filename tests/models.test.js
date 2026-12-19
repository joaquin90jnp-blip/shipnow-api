import assert from 'node:assert/strict';
import test from 'node:test';

import { PRODUCT_STATUS, ROLES } from '../src/constants/index.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

function createProduct(overrides = {}) {
  return new Product({
    name: 'Camera',
    price: 100,
    stock: 5,
    ...overrides,
  });
}

function createUser(overrides = {}) {
  return new User({
    name: 'Alice',
    email: 'alice@example.com',
    ...overrides,
  });
}

async function assertValidationFails(document) {
  await assert.rejects(async () => {
    await document.validate();
  });
}

async function assertValidationSucceeds(document) {
  await document.validate();
}

test('exports the Product and User models', () => {
  assert.equal(Product.modelName, 'Product');
  assert.equal(User.modelName, 'User');
});

test('validates a valid product document', async () => {
  const product = new Product({
    name: 'Camera',
    description: 'Digital camera',
    price: 99.95,
    stock: 3,
    status: PRODUCT_STATUS.AVAILABLE,
  });

  await assertValidationSucceeds(product);

  assert.equal(product.name, 'Camera');
  assert.equal(product.description, 'Digital camera');
  assert.equal(product.price, 99.95);
  assert.equal(product.stock, 3);
  assert.equal(product.status, PRODUCT_STATUS.AVAILABLE);
});

test('applies product description and status defaults', async () => {
  const product = createProduct({ price: 0, stock: 0 });

  await assertValidationSucceeds(product);

  assert.equal(product.description, '');
  assert.equal(product.status, PRODUCT_STATUS.OUT_OF_STOCK);
});

test('trims product name and description', async () => {
  const product = createProduct({
    name: '  Camera  ',
    description: '  Digital camera  ',
  });

  await assertValidationSucceeds(product);

  assert.equal(product.name, 'Camera');
  assert.equal(product.description, 'Digital camera');
});

test('does not derive product status from available stock', async () => {
  const product = createProduct({ stock: 10 });

  await assertValidationSucceeds(product);

  assert.equal(product.status, PRODUCT_STATUS.OUT_OF_STOCK);
});

test('requires a product name', async () => {
  const data = { name: 'Camera', price: 100, stock: 5 };
  delete data.name;

  await assertValidationFails(new Product(data));
});

test('requires a product price', async () => {
  const data = { name: 'Camera', price: 100, stock: 5 };
  delete data.price;

  await assertValidationFails(new Product(data));
});

test('requires a product stock', async () => {
  const data = { name: 'Camera', price: 100, stock: 5 };
  delete data.stock;

  await assertValidationFails(new Product(data));
});

test('rejects a negative product price', async () => {
  await assertValidationFails(createProduct({ price: -0.01 }));
});

test('rejects non-finite product prices', async () => {
  await assertValidationFails(
    createProduct({ price: Number.POSITIVE_INFINITY }),
  );
  await assertValidationFails(createProduct({ price: Number.NaN }));
});

test('rejects a negative product stock', async () => {
  await assertValidationFails(createProduct({ stock: -1 }));
});

test('rejects a decimal product stock', async () => {
  await assertValidationFails(createProduct({ stock: 1.5 }));
});

test('rejects an invalid product status', async () => {
  await assertValidationFails(createProduct({ status: 'RESERVED' }));
});

test('casts product price and stock to numbers', async () => {
  const product = createProduct({ price: '19.95', stock: '3' });

  await assertValidationSucceeds(product);

  assert.equal(product.price, 19.95);
  assert.equal(typeof product.price, 'number');
  assert.equal(product.stock, 3);
  assert.equal(typeof product.stock, 'number');
});

test('configures product timestamps and disables its version key', () => {
  assert.equal(Product.schema.options.timestamps, true);
  assert.equal(Product.schema.options.versionKey, false);
});

test('validates a valid user document', async () => {
  const user = new User({
    name: 'Alice',
    email: 'alice@example.com',
    role: ROLES.ADMIN,
  });

  await assertValidationSucceeds(user);

  assert.equal(user.name, 'Alice');
  assert.equal(user.email, 'alice@example.com');
  assert.equal(user.role, ROLES.ADMIN);
});

test('applies the default user role', async () => {
  const user = createUser();

  await assertValidationSucceeds(user);

  assert.equal(user.role, ROLES.USER);
});

test('trims the user name and lowercases the user email', async () => {
  const user = createUser({
    name: '  Alice Smith  ',
    email: '  ALICE@EXAMPLE.COM  ',
  });

  await assertValidationSucceeds(user);

  assert.equal(user.name, 'Alice Smith');
  assert.equal(user.email, 'alice@example.com');
});

test('requires a user name', async () => {
  const data = { name: 'Alice', email: 'alice@example.com' };
  delete data.name;

  await assertValidationFails(new User(data));
});

test('requires a user email', async () => {
  const data = { name: 'Alice', email: 'alice@example.com' };
  delete data.email;

  await assertValidationFails(new User(data));
});

test('rejects an invalid user email', async () => {
  await assertValidationFails(createUser({ email: 'not-an-email' }));
});

test('rejects an invalid user role', async () => {
  await assertValidationFails(createUser({ role: 'MODERATOR' }));
});

test('configures user timestamps and disables its version key', () => {
  assert.equal(User.schema.options.timestamps, true);
  assert.equal(User.schema.options.versionKey, false);
});

test('defines a unique index for the user email', () => {
  const emailIndex = User.schema.indexes().find(
    ([fields]) => fields.email === 1,
  );

  assert.ok(emailIndex, 'Expected a public schema index on email');
  assert.equal(emailIndex[1].unique, true);
});
