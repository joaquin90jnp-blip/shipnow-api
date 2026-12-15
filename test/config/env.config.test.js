import { describe, it } from 'node:test';
import assert from 'node:assert';
import { validateConfig } from '../../src/config/env.config.js';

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
    const config = validateConfig({ PORT: '3000', MONGODB_URI: 'mongodb://localhost:27017/test', NODE_ENV: 'test' });
    assert.strictEqual(config.PORT, 3000);
    assert.strictEqual(config.MONGODB_URI, 'mongodb://localhost:27017/test');
    assert.strictEqual(config.NODE_ENV, 'test');
  });
  it('throws error for invalid NODE_ENV', () => {
    assert.throws(() => validateConfig({ PORT: '3000', MONGODB_URI: 'mongodb://x', NODE_ENV: 'invalid' }), /NODE_ENV/);
  });
});