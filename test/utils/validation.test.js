import { describe, it } from 'node:test';
import assert from 'node:assert';
import { isValidObjectId } from '../../src/utils/validation.js';

describe('validation utils', () => {
  it('accepts a 24-char hex string', () => {
    assert.strictEqual(isValidObjectId('6b2092fd137430446cf9a596'), true);
  });

  it('accepts an ObjectId-like value with toHexString', () => {
    const objectIdLike = { toHexString: () => '6b2092fd137430446cf9a596' };
    assert.strictEqual(isValidObjectId(objectIdLike), true);
  });

  it('rejects invalid strings, null and undefined', () => {
    assert.strictEqual(isValidObjectId('abc'), false);
    assert.strictEqual(isValidObjectId('zzzzzzzzzzzzzzzzzzzzzzzz'), false);
    assert.strictEqual(isValidObjectId(null), false);
    assert.strictEqual(isValidObjectId(undefined), false);
  });
});