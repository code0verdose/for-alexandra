import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { soilGeometry, glyphs } from '../src/units/flower/lib/soil.util.ts'
import { root } from '../src/units/flower/lib/stem.util.ts'
import { pose } from '../src/units/flower/lib/pose.util.ts'
import { initial } from '../src/units/flower/lib/view.util.ts'
test('terrain is a relief of single glyphs with the stem planted at its centre', () => {
  const g = soilGeometry()
  const p = g.attributes.position
  assert.ok(p.count > 4000)
  assert.ok(glyphs.every((c) => Array.from(c).length === 1))
  assert.ok(glyphs.some((c) => /[a-z]/i.test(c)) && glyphs.includes('*'))
  g.computeBoundingBox()
  const size = g.boundingBox!.getSize(new Vector3())
  assert.ok(size.x > 7 && size.z > 7 && size.y > 0.5)
  assert.ok(root.distanceTo(new Vector3().fromBufferAttribute(p, 0)) < 0.08)
  g.dispose()
})
test('soil and root orbit together, with a visible planting point from seed to bloom', () => {
  for (const [w, h] of [
    [390, 844],
    [1320, 860],
    [844, 390],
  ]) {
    for (const zoom of [0.82, 1]) {
      for (const growth of [0, 0.25, 0.5, 0.75, 1]) {
        for (const yaw of [0, 1.57, 3.14, 4.71]) {
          const { rotation, scale, offset } = pose(
            { ...initial, zoom, yaw },
            w,
            h,
            growth,
          )
          const projected = root
            .clone()
            .applyEuler(rotation)
            .add(offset)
            .multiplyScalar(scale * zoom)
          const y = 0.5 - projected.y / h
          assert.ok(y > 0.55 && y < 0.96)
          assert.ok(Math.abs(projected.x) < w * 0.33)
          if (!growth) assert.ok(Math.abs(projected.x) < 0.01)
          const vertical = new Vector3(0, 1, 0).applyEuler(rotation)
          assert.ok(Math.abs(vertical.x) < 1e-5)
        }
      }
    }
  }
})
