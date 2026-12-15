import { test } from 'node:test'
import assert from 'node:assert/strict'
import { zoomAt, initial, move } from '../src/units/flower/lib/view.util.ts'
test('zoom pins the chosen point on the petal', () => {
  const a = zoomAt(initial, 5, 0.21, -0.1)
  assert.ok(Math.abs(a.x + 0.84) < 0.00001 && Math.abs(a.y - 0.4) < 0.00001)
  assert.deepEqual(zoomAt(a, 1, 0.2, 0.3), initial)
})
test('clamps runaway motion, ignores invalid input', () => {
  assert.equal(zoomAt(initial, 1e5, 0, 0).zoom, 24)
  assert.equal(zoomAt(initial, NaN, 0, 0), initial)
  assert.ok(Math.abs(move(initial, 500, 400).pitch) < 1.4)
  assert.ok(Math.abs(move({ ...initial, zoom: 5 }, 100, 100).x) < 5)
})
test('a small outward zoom stays centered at its lower limit', () => {
  const far = zoomAt(initial, 0.05, 0.28, -0.18)
  assert.deepEqual(far, { ...initial, zoom: 0.82 })
  assert.deepEqual(zoomAt(far, 1, 0.2, -0.07), initial)
})
