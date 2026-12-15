import { describe, it } from 'node:test';
import assert from 'node:assert';
import { hashPassword, verifyPassword } from '../../src/utils/password.js';

describe('password utils', () => {
  it('hashPassword returns salt:hash and never the plain password', () => {
    const hash = hashPassword('secreto');
    assert.ok(hash.includes(':'));
    assert.notStrictEqual(hash, 'secreto');
    assert.ok(hash.length > 64);
  });

  it('hashPassword uses a random salt for each call', () => {
    const a = hashPassword('secreto');
    const b = hashPassword('secreto');
    assert.notStrictEqual(a, b);
  });

  it('verifyPassword accepts the original password', () => {
    const hash = hashPassword('secreto');
    assert.strictEqual(verifyPassword('secreto', hash), true);
  });

  it('verifyPassword rejects a wrong password or malformed hash', () => {
    const hash = hashPassword('secreto');
    assert.strictEqual(verifyPassword('otro', hash), false);
    assert.strictEqual(verifyPassword('secreto', 'sin-formato'), false);
    assert.strictEqual(verifyPassword('secreto', undefined), false);
  });
});