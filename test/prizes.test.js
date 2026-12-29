import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMALS, pickAnimal } from '../src/web/prizes.js';

test('every animal is won once before any repeats, and then the collection keeps growing', () => {
  assert.equal(new Set(ANIMALS).size, 40);
  const won = [];
  for (let i = 0; i < 80; i++) won.push(pickAnimal(won));
  assert.equal(new Set(won.slice(0, 40)).size, 40);
  assert.equal(new Set(won.slice(40)).size, 40);
});
