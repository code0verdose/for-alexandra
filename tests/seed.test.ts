import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { seedGeometry, seedPose } from '../src/units/flower/lib/seed.util.ts'
test('seed has a round back and front, and becomes narrower when turned sideways', () => {
  const g = seedGeometry()
  g.computeBoundingBox()
  const b = g.boundingBox!
  const size = b.getSize(new Vector3())
  assert.ok(size.z > 1 && size.x > 1.5 * size.z)
  assert.ok(b.min.z < -0.5 && b.max.z > 0.5)
  const p = g.attributes.position
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i)) > 0.45) assert.ok(n.getZ(i) * p.getZ(i) > 0)
  }
  const side = g.rotateY(Math.PI / 2)
  side.computeBoundingBox()
  assert.ok(side.boundingBox!.getSize(new Vector3()).x < size.x * 0.7)
  g.dispose()
})
test('the seed turns, falls to the planting point and disappears before sprouting', () => {
  const start = seedPose(500),
    late = seedPose(1750),
    land = seedPose(2800)
  assert.ok(late.spin !== start.spin)
  assert.equal(late.drop, 0)
  assert.ok(seedPose(2300).drop > 0)
  assert.equal(land.drop, 1)
  assert.equal(land.opacity, 0)
  assert.ok(land.size < start.size)
})

test('a fully visible seed takes over from the assembly without a fade or size change', () => {
  assert.equal(seedPose(0).opacity, 1)
  assert.equal(seedPose(0).size, 1)
  assert.equal(seedPose(0).drop, 0)
  assert.equal(seedPose(-18000).drop, 0)
})
