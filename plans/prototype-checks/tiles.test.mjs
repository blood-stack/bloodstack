import test from 'node:test'
import assert from 'node:assert/strict'

import { tiles } from '../prototype/app.js'

test('each shell is half the one before, in the same clockwise spiral', () => {
  const out = tiles(1000, 625, 5)
  assert.deepEqual(out, [
    { x: 0, y: 0, w: 500, h: 625 },
    { x: 500, y: 0, w: 500, h: 313 },
    { x: 500, y: 313, w: 250, h: 312 },
    { x: 750, y: 313, w: 250, h: 156 },
    { x: 750, y: 469, w: 250, h: 156 },
  ])
})

test('splits alternate vertical then horizontal as they nest inward', () => {
  const [first, second, third] = tiles(1000, 625, 4)
  assert.equal(first.w, 500)
  assert.equal(second.h, 313)
  assert.equal(third.w, 250)
})

test('one shell fills the box and the last shell takes the remainder', () => {
  assert.deepEqual(tiles(1000, 625, 1), [{ x: 0, y: 0, w: 1000, h: 625 }])
  const out = tiles(1000, 625, 3)
  const remainder = out.at(-1)
  assert.equal(remainder.x + remainder.w, 1000)
  assert.equal(remainder.y + remainder.h, 625)
})
