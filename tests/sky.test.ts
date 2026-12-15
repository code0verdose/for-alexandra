import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import {
  skyFrame,
  skyParticles,
  sampleSky,
} from '../src/units/flower/lib/sky.util.ts'
import { initial } from '../src/units/flower/lib/view.util.ts'
import { pose } from '../src/units/flower/lib/pose.util.ts'

test('sky particles share the flower camera at all growth stages, including pan and zoom', () => {
  for (const growth of [0, 0.5, 1])
    for (const zoom of [0.82, 1, 2.3]) {
      const v = { ...initial, yaw: 0.6, pitch: 0.24, x: 0.03, y: -0.06, zoom }
      const { rotation, offset, scale } = pose(v, 390, 844, growth)
      const point = new Vector3(-1, -3, -4)
      const expected = point.clone().applyEuler(rotation).add(offset)
      const actual = point.clone().applyMatrix4(skyFrame(v, 390, 844, growth))
      assert.ok(Math.abs(actual.x - (195 + expected.x * scale * zoom)) < 0.0001)
      assert.ok(Math.abs(actual.y - (422 - expected.y * scale * zoom)) < 0.0001)
      assert.ok(Math.abs(actual.z - expected.z) < 0.0001)
    }
})
test('depth separates the letters on a turn, a full rotation restores them', () => {
  const project = (z: number, yaw: number) =>
    new Vector3(1, 0, z).applyMatrix4(
      skyFrame({ ...initial, yaw }, 1280, 820, 1),
    )
  assert.equal(project(-2, 0).x, project(-7, 0).x)
  assert.ok(Math.abs(project(-2, 0.34).x - project(-7, 0.34).x) > 90)
  assert.ok(project(-7, 2 * Math.PI).distanceTo(project(-7, 0)) < 0.0001)
})
test('floating and falling letters occupy several depths, falling follows the world vertical', () => {
  for (const kind of ['float', 'fall']) {
    const group = skyParticles.filter((p) => p.kind === kind)
    assert.ok(group.some((p) => p.z < -4) && group.some((p) => p.z > 4))
  }
  const rain = skyParticles.find(
    (p) => p.kind === 'fall' && p.phase > 0.3 && p.phase < 0.6,
  )!
  const point = new Vector3()
  assert.equal(sampleSky(rain, 0, 0, point), 0)
  assert.ok(sampleSky(rain, 2, 2, point) > 0)
  const y = point.y
  sampleSky(rain, 3, 3, point)
  assert.ok(point.y < y)
})
import { skyOrbit } from '../src/units/flower/lib/sky.util.ts'
test('the flight path stays in the same place in space while the view changes', () => {
  const w = 1280,
    h = 800
  const start = new Vector3(108, 237, -4)
  const view = { ...initial, yaw: 1.25, pitch: -0.21, zoom: 1.4 }
  for (const growth of [0, 0.52, 1]) {
    assert.ok(
      start
        .clone()
        .applyMatrix4(skyOrbit(initial, w, h, growth))
        .distanceTo(start) < 0.0001,
    )
    const turned = start.clone().applyMatrix4(skyOrbit(view, w, h, growth))
    assert.ok(turned.distanceTo(start) > 50)
    assert.ok(
      turned
        .applyMatrix4(skyFrame(view, w, h, growth).invert())
        .distanceTo(
          start.clone().applyMatrix4(skyFrame(initial, w, h, growth).invert()),
        ) < 0.0001,
    )
  }
})
