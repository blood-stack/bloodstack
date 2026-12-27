import assert from 'node:assert/strict'
import test from 'node:test'
import { countWord } from '../prototype/app.js'

test('project count reads as a word, so the menu follows new projects', () => {
  assert.equal(countWord(9), 'nine')
  assert.equal(countWord(10), 'ten')
  assert.equal(countWord(12), 'twelve')
  assert.equal(countWord(21), '21')
})
