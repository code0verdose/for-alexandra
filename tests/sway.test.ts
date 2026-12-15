import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sway, still } from '../src/units/flower/lib/sway.util.ts'

test('rotation bends the tip against the drag, rebounds slightly and settles at rest', () => {
  assert.deepEqual(sway(still, 0, 0.017), still)
  let state = sway(still, 0.36, 0.016)
  assert.ok(state.angle < 0)
  assert.ok(sway(still, -0.36, 0.016).angle > 0)
  let bounced = false
  for (let i = 0; i < 180; i++) {
    state = sway(state, 0, 1 / 60)
    if (state.angle > 0) bounced = true
  }
  assert.ok(bounced)
  assert.deepEqual(state, still)
})
test('a fast continuous turn stays subtle and a suspended tab returns at rest', () => {
  let state = still
  for (let i = 0; i < 250; i++) {
    state = sway(state, 2, 0.016)
    assert.ok(Math.abs(state.angle) < 0.029)
  }
  assert.deepEqual(sway(state, 0, 9), still)
})
