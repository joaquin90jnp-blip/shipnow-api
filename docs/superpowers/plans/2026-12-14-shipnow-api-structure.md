# ShipNow API Structure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the initial ShipNow API with a professional 3-layer architecture (Controller → Service → Repository) plus validated environment configuration and domain constants.

**Architecture:** Layered architecture with strict dependency flow: Controller (HTTP layer) → Service (business logic) → Repository (data access). Configuration and constants are centralized. No Mongoose in Controllers, no process.env outside config.

**Tech Stack:** Node.js, Express, Mongoose, dotenv, Zod (for validation)

**Spec:** Requirements from the pre-entrega briefing (EARS-style requirements in Spanish)

## Global Constraints

- Node.js project with ES modules (`"type": "module"`)
- Environment variables validated at startup; app exits with descriptive error if MONGODB_URI, PORT, or NODE_ENV missing
- `.env` not in repo; `.env.example` exists with placeholder keys
- Constants frozen with `Object.freeze` for product states and user roles
- Controllers never import Mongoose directly
- Routes are minimal — only connect path to Controller method
- Repository encapsulates data access (default filters, projections); no business logic
- Service contains business logic (validation, calculations, permissions)
- Spanish for UI/docs; code in clear English
- Tests must pass before considering a task complete

## Review Focus

| Input / Condition | Expected Behavior |
|-------------------|-------------------|
| Missing MONGODB_URI in .env | App fails fast at startup with clear error message |
| Invalid NODE_ENV value | App fails fast with validation error |
| Direct process.env usage outside config | None — lint/check catches it |
| Controller importing Mongoose | None — architecture violation |
| Magic strings for roles/states | None — constants used everywhere |

---

### Task 1: Project Initialization & Package Setup

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `.env.example`

**Interfaces:**
- Produces: Basic Node.js project with dependencies installed

- [ ] **Step 1: Write package.json with required dependencies**
```json
{
  "name": "shipnow-api",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "node --test"
  },
  "dependencies": {
    "express": "^4.19.2",
    "mongoose": "^8.5.0",
    "dotenv": "^16.4.5",
    "zod": "^3.23.8"
  },
  "devDependencies": {}
}
```

- [ ] **Step 2: Write .gitignore**
```
node_modules/
.env
*.log
dist/
coverage/
```

- [ ] **Step 3: Write .env.example**
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/shipnow
NODE_ENV=development
```

- [ ] **Step 4: Run npm install**
Run: `npm install`
Expected: Dependencies installed successfully

- [ ] **Step 5: Commit**
```bash
git init
git add package.json .gitignore .env.example
git commit -m "chore: init project with dependencies and env example"
```

---

### Task 2: Environment Configuration Module

**Files:**
- Create: `src/config/env.config.js`

**Interfaces:**
- Consumes: .env file (via dotenv)
- Produces: `config` object with validated `PORT`, `MONGODB_URI`, `NODE_ENV`

- [ ] **Step 1: Write failing test for config validation**
```javascript
// test/config/env.config.test.js
import { describe, it, assert } from 'node:test';
import { validateConfig } from '../src/config/env.config.js';

describe('env.config validation', () => {
  it('throws descriptive error when MONGODB_URI is missing', () => {
    assert.throws(() => validateConfig({ PORT: '3000', NODE_ENV: 'test' }), /MONGODB_URI/);
  });
  it('throws descriptive error when PORT is missing', () => {
    assert.throws(() => validateConfig({ MONGODB_URI: 'mongodb://x', NODE_ENV: 'test' }), /PORT/);
  });
  it('throws descriptive error when NODE_ENV is missing', () => {
    assert.throws(() => validateConfig({ PORT: '3000', MONGODB_URI: 'mongodb://x' }), /NODE_ENV/);
  });
  it('returns config object when all vars present', () => {
    const config = validateConfig({ PORT: '3000', MONGODB_URI: 'mongodb://x', NODE_ENV: 'test' });
    assert.strictEqual(config.PORT, 3000);
    assert.strictEqual(config.MONGODB_URI, 'mongodb://x');
    assert.strictEqual(config.NODE_ENV, 'test');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/config/env.config.test.js`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `src/config/env.config.js`**
```javascript
// src/config/env.config.js
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive(),
  MONGODB_URI: z.string().url().or(z.string().startsWith('mongodb')),
  NODE_ENV: z.enum(['development', 'production', 'test']),
});

export function validateConfig(raw = process.env) {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.errors.map(e => e.path.join('.')).join(', ');
    throw new Error(`Configuración inválida: faltan o son inválidas [${missing}]`);
  }
  return result.data;
}

export const config = validateConfig();
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/config/env.config.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/config/env.config.js test/config/env.config.test.js
git commit -m "feat(config): add validated environment configuration with Zod"
```

---

### Task 3: Domain Constants Module

**Files:**
- Create: `src/constants/index.js`

**Interfaces:**
- Produces: `PRODUCT_STATUS`, `USER_ROLES` frozen objects

- [ ] **Step 1: Write failing test for constants**
```javascript
// test/constants/index.test.js
import { describe, it, assert } from 'node:test';
import { PRODUCT_STATUS, USER_ROLES } from '../src/constants/index.js';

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
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/constants/index.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/constants/index.js`**
```javascript
// src/constants/index.js

export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  DISCONTINUED: 'DISCONTINUED',
});

export const USER_ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
});
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/constants/index.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/constants/index.js test/constants/index.test.js
git commit -m "feat(constants): add frozen domain constants for product status and user roles"
```

---

### Task 4: MongoDB Connection Setup

**Files:**
- Create: `src/config/db.js`

**Interfaces:**
- Consumes: `config.MONGODB_URI` from env.config
- Produces: Connected Mongoose instance

- [ ] **Step 1: Write failing test for db connection**
```javascript
// test/config/db.test.js
import { describe, it, assert, before, after } from 'node:test';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';

describe('db connection', () => {
  before(async () => {
    await connectDB();
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('connects to MongoDB and returns mongoose instance', () => {
    assert.strictEqual(mongoose.connection.readyState, 1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/config/db.test.js`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `src/config/db.js`**
```javascript
// src/config/db.js
import mongoose from 'mongoose';
import { config } from './env.config.js';

export async function connectDB() {
  try {
    await mongoose.connect(config.MONGODB_URI);
    console.log(`MongoDB conectado: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('Error conectando a MongoDB:', error.message);
    process.exit(1);
  }
}
```

- [ ] **Step 4: Run test to verify it passes (requires MongoDB running)**
Run: `node --test test/config/db.test.js`
Expected: PASS (if MongoDB available)

- [ ] **Step 5: Commit**
```bash
git add src/config/db.js test/config/db.test.js
git commit -m "feat(config): add MongoDB connection module"
```

---

### Task 5: Product Model

**Files:**
- Create: `src/models/Product.js`

**Interfaces:**
- Produces: Mongoose Product model with schema

- [ ] **Step 1: Write failing test for Product model**
```javascript
// test/models/Product.test.js
import { describe, it, assert, before, after } from 'node:test';
import mongoose from 'mongoose';
import { Product } from '../src/models/Product.js';
import { connectDB } from '../src/config/db.js';

describe('Product model', () => {
  before(async () => {
    await connectDB();
    await Product.deleteMany({});
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('creates a product with required fields', async () => {
    const product = await Product.create({
      name: 'Test Product',
      description: 'Test description',
      price: 100,
      stock: 10,
      status: 'AVAILABLE',
    });
    assert.strictEqual(product.name, 'Test Product');
    assert.strictEqual(product.price, 100);
    assert.strictEqual(product.stock, 10);
  });
  it('defaults status to AVAILABLE', async () => {
    const product = await Product.create({
      name: 'Default Status',
      description: 'Test',
      price: 50,
      stock: 5,
    });
    assert.strictEqual(product.status, 'AVAILABLE');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/models/Product.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/models/Product.js`**
```javascript
// src/models/Product.js
import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '../constants/index.js';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
  status: {
    type: String,
    enum: Object.values(PRODUCT_STATUS),
    default: PRODUCT_STATUS.AVAILABLE,
  },
}, {
  timestamps: true,
  versionKey: false,
});

export const Product = mongoose.model('Product', productSchema);
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/models/Product.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/models/Product.js test/models/Product.test.js
git commit -m "feat(models): add Product model with schema and status enum"
```

---

### Task 6: Product Repository

**Files:**
- Create: `src/repositories/ProductRepository.js`

**Interfaces:**
- Consumes: `Product` model
- Produces: Repository methods: `findAll()`, `findById()`, `create()`, `update()`, `delete()`

- [ ] **Step 1: Write failing test for ProductRepository**
```javascript
// test/repositories/ProductRepository.test.js
import { describe, it, assert, before, after } from 'node:test';
import mongoose from 'mongoose';
import { ProductRepository } from '../src/repositories/ProductRepository.js';
import { Product } from '../src/models/Product.js';
import { connectDB } from '../src/config/db.js';

describe('ProductRepository', () => {
  before(async () => {
    await connectDB();
    await Product.deleteMany({});
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('findAll returns products with default projection', async () => {
    await Product.create({ name: 'P1', description: 'd', price: 10, stock: 5 });
    await Product.create({ name: 'P2', description: 'd', price: 20, stock: 0, status: 'OUT_OF_STOCK' });
    const products = await ProductRepository.findAll();
    assert.strictEqual(products.length, 2);
    // Should not include __v
    assert.ok(!products[0].__v);
  });
  it('findById returns product or null', async () => {
    const created = await Product.create({ name: 'FindMe', description: 'd', price: 10, stock: 5 });
    const found = await ProductRepository.findById(created._id);
    assert.strictEqual(found.name, 'FindMe');
    const notFound = await ProductRepository.findById(new mongoose.Types.ObjectId());
    assert.strictEqual(notFound, null);
  });
  it('create persists product', async () => {
    const product = await ProductRepository.create({ name: 'New', description: 'd', price: 15, stock: 3 });
    assert.strictEqual(product.name, 'New');
    assert.ok(product._id);
  });
  it('update modifies product', async () => {
    const created = await Product.create({ name: 'Old', description: 'd', price: 10, stock: 5 });
    const updated = await ProductRepository.update(created._id, { price: 20 });
    assert.strictEqual(updated.price, 20);
  });
  it('delete removes product', async () => {
    const created = await Product.create({ name: 'ToDelete', description: 'd', price: 10, stock: 5 });
    await ProductRepository.delete(created._id);
    const found = await ProductRepository.findById(created._id);
    assert.strictEqual(found, null);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/repositories/ProductRepository.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/repositories/ProductRepository.js`**
```javascript
// src/repositories/ProductRepository.js
import { Product } from '../models/Product.js';

const DEFAULT_PROJECTION = '-__v';

export const ProductRepository = {
  async findAll(filter = {}) {
    return Product.find(filter, DEFAULT_PROJECTION).lean();
  },

  async findById(id) {
    return Product.findById(id, DEFAULT_PROJECTION).lean();
  },

  async create(data) {
    const product = new Product(data);
    return product.save();
  },

  async update(id, data) {
    return Product.findByIdAndUpdate(id, data, { new: true, projection: DEFAULT_PROJECTION }).lean();
  },

  async delete(id) {
    return Product.findByIdAndDelete(id, DEFAULT_PROJECTION).lean();
  },
};
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/repositories/ProductRepository.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/repositories/ProductRepository.js test/repositories/ProductRepository.test.js
git commit -m "feat(repositories): add ProductRepository with encapsulated data access"
```

---

### Task 7: Product Service

**Files:**
- Create: `src/services/ProductService.js`

**Interfaces:**
- Consumes: `ProductRepository`, `PRODUCT_STATUS` constants
- Produces: Business logic methods: `getAll()`, `getById()`, `create()`, `update()`, `delete()`

- [ ] **Step 1: Write failing test for ProductService**
```javascript
// test/services/ProductService.test.js
import { describe, it, assert, before, after } from 'node:test';
import mongoose from 'mongoose';
import { ProductService } from '../src/services/ProductService.js';
import { Product } from '../src/models/Product.js';
import { connectDB } from '../src/config/db.js';
import { PRODUCT_STATUS } from '../src/constants/index.js';

describe('ProductService', () => {
  before(async () => {
    await connectDB();
    await Product.deleteMany({});
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('getAll returns only available products by default', async () => {
    await Product.create({ name: 'Available', description: 'd', price: 10, stock: 5, status: PRODUCT_STATUS.AVAILABLE });
    await Product.create({ name: 'OutOfStock', description: 'd', price: 10, stock: 0, status: PRODUCT_STATUS.OUT_OF_STOCK });
    const products = await ProductService.getAll();
    assert.strictEqual(products.length, 1);
    assert.strictEqual(products[0].name, 'Available');
  });
  it('getAll with includeUnavailable returns all', async () => {
    const products = await ProductService.getAll({ includeUnavailable: true });
    assert.strictEqual(products.length, 2);
  });
  it('getById throws if not found', async () => {
    await assert.rejects(
      ProductService.getById(new mongoose.Types.ObjectId()),
      /Producto no encontrado/
    );
  });
  it('create validates price and stock are non-negative', async () => {
    await assert.rejects(
      ProductService.create({ name: 'Test', description: 'd', price: -5, stock: 10 }),
      /Price must be >= 0/
    );
    await assert.rejects(
      ProductService.create({ name: 'Test', description: 'd', price: 10, stock: -1 }),
      /Stock must be >= 0/
    );
  });
  it('update recalculates status based on stock', async () => {
    const created = await ProductService.create({ name: 'StockTest', description: 'd', price: 10, stock: 5 });
    assert.strictEqual(created.status, PRODUCT_STATUS.AVAILABLE);
    const updated = await ProductService.update(created._id, { stock: 0 });
    assert.strictEqual(updated.status, PRODUCT_STATUS.OUT_OF_STOCK);
  });
  it('delete removes product', async () => {
    const created = await ProductService.create({ name: 'ToDelete', description: 'd', price: 10, stock: 5 });
    await ProductService.delete(created._id);
    await assert.rejects(
      ProductService.getById(created._id),
      /Producto no encontrado/
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/services/ProductService.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/services/ProductService.js`**
```javascript
// src/services/ProductService.js
import { ProductRepository } from '../repositories/ProductRepository.js';
import { PRODUCT_STATUS } from '../constants/index.js';

function validateProductData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new Error('Name is required');
    if (!data.description?.trim()) throw new Error('Description is required');
    if (typeof data.price !== 'number' || data.price < 0) throw new Error('Price must be >= 0');
    if (typeof data.stock !== 'number' || data.stock < 0) throw new Error('Stock must be >= 0');
  } else {
    if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) {
      throw new Error('Price must be >= 0');
    }
    if (data.stock !== undefined && (typeof data.stock !== 'number' || data.stock < 0)) {
      throw new Error('Stock must be >= 0');
    }
  }
}

function computeStatus(stock) {
  return stock <= 0 ? PRODUCT_STATUS.OUT_OF_STOCK : PRODUCT_STATUS.AVAILABLE;
}

export const ProductService = {
  async getAll(options = {}) {
    const filter = options.includeUnavailable ? {} : { status: PRODUCT_STATUS.AVAILABLE };
    return ProductRepository.findAll(filter);
  },

  async getById(id) {
    const product = await ProductRepository.findById(id);
    if (!product) throw new Error('Producto no encontrado');
    return product;
  },

  async create(data) {
    validateProductData(data);
    const status = computeStatus(data.stock);
    return ProductRepository.create({ ...data, status });
  },

  async update(id, data) {
    validateProductData(data, true);
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new Error('Producto no encontrado');

    const newStock = data.stock ?? existing.stock;
    const status = computeStatus(newStock);
    return ProductRepository.update(id, { ...data, status });
  },

  async delete(id) {
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new Error('Producto no encontrado');
    return ProductRepository.delete(id);
  },
};
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/services/ProductService.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/services/ProductService.js test/services/ProductService.test.js
git commit -m "feat(services): add ProductService with business logic and status computation"
```

---

### Task 8: Product Controller

**Files:**
- Create: `src/controllers/ProductController.js`

**Interfaces:**
- Consumes: `ProductService`
- Produces: HTTP handler methods: `getAll()`, `getById()`, `create()`, `update()`, `delete()`

- [ ] **Step 1: Write failing test for ProductController**
```javascript
// test/controllers/ProductController.test.js
import { describe, it, assert, mock } from 'node:test';
import { ProductController } from '../src/controllers/ProductController.js';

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
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/controllers/ProductController.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/controllers/ProductController.js`**
```javascript
// src/controllers/ProductController.js

export class ProductController {
  constructor(productService) {
    this.productService = productService;
  }

  async getAll(req, res) {
    try {
      const includeUnavailable = req.query.includeUnavailable === 'true';
      const products = await this.productService.getAll({ includeUnavailable });
      res.status(200).json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const product = await this.productService.getById(req.params.id);
      res.status(200).json(product);
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const product = await this.productService.create(req.body);
      res.status(201).json(product);
    } catch (error) {
      const status = error.message.includes('must be') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const product = await this.productService.update(req.params.id, req.body);
      res.status(200).json(product);
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 :
                     error.message.includes('must be') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      await this.productService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**
Run: `node --test test/controllers/ProductController.test.js`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/controllers/ProductController.js test/controllers/ProductController.test.js
git commit -m "feat(controllers): add ProductController with HTTP handling"
```

---

### Task 9: Product Routes

**Files:**
- Create: `src/routes/productRoutes.js`

**Interfaces:**
- Consumes: `ProductController`
- Produces: Express router with product endpoints

- [ ] **Step 1: Write failing test for productRoutes**
```javascript
// test/routes/productRoutes.test.js
import { describe, it, assert } from 'node:test';
import express from 'express';
import request from 'supertest';
import { productRoutes } from '../src/routes/productRoutes.js';

describe('productRoutes', () => {
  it('GET /products returns 200', async () => {
    const app = express();
    app.use(express.json());
    app.use('/products', productRoutes);
    const res = await request(app).get('/products');
    assert.strictEqual(res.status, 200);
  });
  it('POST /products returns 400 for missing body', async () => {
    const app = express();
    app.use(express.json());
    app.use('/products', productRoutes);
    const res = await request(app).post('/products').send({});
    assert.strictEqual(res.status, 400);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/routes/productRoutes.test.js`
Expected: FAIL (supertest not installed, but we'll add it as dev dep)

- [ ] **Step 3: Add supertest to package.json devDependencies and install**
```json
"devDependencies": {
  "supertest": "^7.0.0"
}
```
Run: `npm install`

- [ ] **Step 4: Implement `src/routes/productRoutes.js`**
```javascript
// src/routes/productRoutes.js
import { Router } from 'express';
import { ProductController } from '../controllers/ProductController.js';
import { ProductService } from '../services/ProductService.js';

const router = Router();
const controller = new ProductController(ProductService);

router.get('/', controller.getAll.bind(controller));
router.get('/:id', controller.getById.bind(controller));
router.post('/', controller.create.bind(controller));
router.put('/:id', controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));

export { router as productRoutes };
```

- [ ] **Step 5: Run test to verify it passes**
Run: `node --test test/routes/productRoutes.test.js`
Expected: PASS

- [ ] **Step 6: Commit**
```bash
git add src/routes/productRoutes.js test/routes/productRoutes.test.js package.json
git commit -m "feat(routes): add product routes connecting to controller"
```

---

### Task 10: User Model, Repository, Service, Controller, Routes (Repeat Pattern)

**Files:**
- Create: `src/models/User.js`
- Create: `src/repositories/UserRepository.js`
- Create: `src/services/UserService.js`
- Create: `src/controllers/UserController.js`
- Create: `src/routes/userRoutes.js`
- Tests for each

**Interfaces:**
- Similar to Product but with USER_ROLES constants
- User: name, email (unique), passwordHash, role (ADMIN/USER)

- [ ] **Step 1: Write tests for all User layers** (follow Product patterns)
- [ ] **Step 2: Implement User model with email unique index and role enum**
- [ ] **Step 3: Implement UserRepository with findByEmail**
- [ ] **Step 4: Implement UserService with role validation**
- [ ] **Step 5: Implement UserController**
- [ ] **Step 6: Implement userRoutes**
- [ ] **Step 7: Run all tests**
- [ ] **Step 8: Commit**
```bash
git add src/models/User.js src/repositories/UserRepository.js src/services/UserService.js src/controllers/UserController.js src/routes/userRoutes.js test/
git commit -m "feat(users): add complete User entity with 3-layer architecture"
```

---

### Task 11: Main Server & App Entry Point

**Files:**
- Create: `src/app.js`
- Create: `src/server.js`

**Interfaces:**
- Consumes: `config`, `connectDB`, `productRoutes`, `userRoutes`
- Produces: Configured Express app and HTTP server

- [ ] **Step 1: Write failing test for app setup**
```javascript
// test/app.test.js
import { describe, it, assert, before, after } from 'node:test';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('app', () => {
  it('mounts product and user routes', async () => {
    const app = createApp();
    const res = await request(app).get('/products');
    assert.strictEqual(res.status, 200);
  });
  it('returns 404 for unknown routes', async () => {
    const app = createApp();
    const res = await request(app).get('/unknown');
    assert.strictEqual(res.status, 404);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `node --test test/app.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `src/app.js`**
```javascript
// src/app.js
import express from 'express';
import { productRoutes } from './routes/productRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/products', productRoutes);
  app.use('/users', userRoutes);
  app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
  return app;
}
```

- [ ] **Step 4: Implement `src/server.js`**
```javascript
// src/server.js
import { config } from './config/env.config.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(config.PORT, () => {
    console.log(`Server running on port ${config.PORT} in ${config.NODE_ENV} mode`);
  });
}

start();
```

- [ ] **Step 5: Run test to verify it passes**
Run: `node --test test/app.test.js`
Expected: PASS

- [ ] **Step 6: Commit**
```bash
git add src/app.js src/server.js test/app.test.js
git commit -m "feat(server): add Express app factory and server entry point"
```

---

### Task 12: README Documentation

**Files:**
- Create: `README.md`

**Interfaces:**
- Produces: Project documentation with setup instructions and architecture explanation

- [ ] **Step 1: Write README.md**
```markdown
# ShipNow API

API REST para gestión de productos y usuarios con arquitectura por capas.

## Instalación y ejecución local

```bash
# Clonar repositorio
git clone <url>
cd shipnow-api

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con valores reales (MONGODB_URI, PORT, NODE_ENV)

# Ejecutar en desarrollo
npm run dev

# Ejecutar tests
npm test
```

## Estructura del proyecto

```
src/
├── config/         # Configuración de entorno y BD
│   ├── env.config.js   # Validación de variables con Zod
│   └── db.js           # Conexión a MongoDB
├── constants/      # Constantes de dominio congeladas
│   └── index.js        # PRODUCT_STATUS, USER_ROLES
├── controllers/    # Capa HTTP (req/res)
├── services/       # Lógica de negocio
├── repositories/   # Acceso a datos (Mongoose)
├── models/         # Esquemas Mongoose
├── routes/         # Definición de rutas Express
├── app.js          # Factory de Express app
└── server.js       # Punto de entrada
```

## Decisiones de arquitectura

### Separación Service vs Repository

- **Repository**: Único responsable de hablar con MongoDB/Mongoose. Encapsula queries, proyecciones por defecto (`-__v`), y operaciones CRUD puras. No conoce reglas de negocio.
- **Service**: Contiene toda la lógica de negocio: validaciones, cálculo de estados (ej. stock <= 0 → OUT_OF_STOCK), permisos, orquestación de múltiples repositorios. El Controller delega en el Service.

Esto permite:
- Testear lógica de negocio sin base de datos (mocking Repository)
- Cambiar la capa de datos sin tocar lógica de negocio
- Reutilizar lógica de negocio en otros contextos (jobs, CLI, GraphQL)

### Constantes congeladas

`Object.freeze` en `src/constants/index.js` evita strings mágicos y permite IDE autocomplete. Cualquier intento de mutación lanza error en strict mode.

### Configuración validada al arranque

`src/config/env.config.js` usa Zod para validar `PORT`, `MONGODB_URI`, `NODE_ENV`. Si falta alguna, la app termina con mensaje claro antes de intentar conectar a BD.

## Endpoints

### Products
- `GET /products` — Lista productos (solo AVAILABLE por defecto; `?includeUnavailable=true` para todos)
- `GET /products/:id` — Obtiene producto por ID
- `POST /products` — Crea producto
- `PUT /products/:id` — Actualiza producto
- `DELETE /products/:id` — Elimina producto

### Users
- `GET /users` — Lista usuarios
- `GET /users/:id` — Obtiene usuario por ID
- `POST /users` — Crea usuario
- `PUT /users/:id` — Actualiza usuario
- `DELETE /users/:id` — Elimina usuario
```

- [ ] **Step 2: Commit**
```bash
git add README.md
git commit -m "docs: add README with setup instructions and architecture explanation"
```

---

### Task 13: Final Verification & Cleanup

**Files:**
- Verify: All tests pass
- Verify: No process.env outside config
- Verify: No Mongoose in controllers
- Verify: .env not tracked

- [ ] **Step 1: Run full test suite**
Run: `npm test`
Expected: All tests PASS

- [ ] **Step 2: Verify no process.env usage outside config**
Run: `grep -r "process\.env" src/ --include="*.js" | grep -v "env.config.js"`
Expected: No matches

- [ ] **Step 3: Verify no Mongoose in controllers**
Run: `grep -r "mongoose" src/controllers/ --include="*.js"`
Expected: No matches

- [ ] **Step 4: Verify .env not in git**
Run: `git status`
Expected: .env not listed

- [ ] **Step 5: Final commit**
```bash
git add -A
git commit -m "chore: final verification and cleanup"
```

---

## Summary

This plan creates a complete ShipNow API with:
1. Validated environment configuration (Zod + dotenv)
2. Frozen domain constants (PRODUCT_STATUS, USER_ROLES)
3. MongoDB connection with graceful error handling
4. Product entity: Model → Repository → Service → Controller → Routes
5. User entity: Same 3-layer structure
6. Express app factory and server entry point
7. Comprehensive tests for each layer
8. README with architecture rationale

Total tasks: 13 (each independently testable and commitable)