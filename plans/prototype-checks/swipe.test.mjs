import test from 'node:test'
import assert from 'node:assert/strict'
import { swipeVelocity } from '../prototype/background.js'

test('swipes start stronger, respond to speed and coast to rest', () => {
  const fast = swipeVelocity(0, 10, 16)
  assert.ok(fast > 10)
  assert.ok(fast > swipeVelocity(0, 10, 32))
  const coast = swipeVelocity(fast, 0, 16)
  assert.ok(coast > 0 && coast < fast)
  assert.equal(swipeVelocity(coast, 0, 1000), 0)
  assert.ok(swipeVelocity(fast, -20, 16) < 0)
  assert.equal(swipeVelocity(0, 1000, 1), 64)
})

test('same swipe and coast at 60 and 120 Hz', () => {
  const once = swipeVelocity(0, 10, 16)
  const twice = swipeVelocity(swipeVelocity(0, 5, 8), 5, 8)
  assert.ok(Math.abs(once - twice) < 1e-9)
  assert.ok(Math.abs(swipeVelocity(once, 0, 16) -
    swipeVelocity(swipeVelocity(twice, 0, 8), 0, 8)) < 1e-9)
})
