import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptLicense, decryptLicense } from '../../src/utils/crypto.js';

test('encrypt/decrypt license', () => {
  const original = 'LIC-0000-ABCD-1234';
  const encrypted = encryptLicense(original);
  const decrypted = decryptLicense(encrypted);
  assert.equal(decrypted, original);
});
