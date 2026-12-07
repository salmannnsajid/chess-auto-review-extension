import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeTcn } from '../src/tcn.ts';

test('decodes ordinary moves', () => {
  assert.deepEqual(decodeTcn('mC0K'), [
    { from: 'e2', to: 'e4' },
    { from: 'e7', to: 'e5' },
  ]);
});

test('decodes a straight promotion and capture promotions', () => {
  assert.deepEqual(decodeTcn('X~'), [{ from: 'b7', to: 'b8', promotion: 'q' }]);
  assert.deepEqual(decodeTcn('X{'), [{ from: 'b7', to: 'a8', promotion: 'q' }]);
  assert.deepEqual(decodeTcn('X)'), [{ from: 'b7', to: 'c8', promotion: 'n' }]);
  assert.deepEqual(decodeTcn('j~'), [{ from: 'b2', to: 'b1', promotion: 'q' }]);
});

test('rejects broken move lists', () => {
  assert.throws(() => decodeTcn('mC0'));
  assert.throws(() => decodeTcn('m '));
  assert.throws(() => decodeTcn('=C'));
});
