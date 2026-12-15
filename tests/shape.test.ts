import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { flower } from '../src/units/flower/lib/flower.util.ts'
import { initial, constrain } from '../src/units/flower/lib/view.util.ts'
test('all petals and leaves have lighting and finite coordinates', () => {
  const g = flower()
  const count = g.attributes.position.count
  assert.equal(count, readFileSync('assets/light.bin').length)
  assert.ok(count > 100000)
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, count)
    assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(g.index!.array.every((i) => i < count))
  g.dispose()
})
test('panning cannot lose the subject at maximum zoom', () => {
  const a = { ...initial, zoom: 24, x: 8, y: 6 }
  const b = constrain(a, new Float32Array([0, 0, 0, 0.2, -0.16, 0]), 1)
  assert.ok(Math.hypot(b.x, b.y) < 0.2)
  assert.equal(constrain(initial, new Float32Array([0, 0, 0]), 1), initial)
})
test('petal lettering runs from the root to the edge, stem letters spiral', () => {
  const geo = flower()
  const uv = geo.attributes.uv,
    part = geo.attributes.part
  const last = 65 * 36
  assert.ok(uv.getX(last + 32) > uv.getX(32) + 1)
  assert.ok(Math.abs(uv.getY(last + 32) - uv.getY(32)) < 0.02)
  const stem = Array.from({ length: part.count }, (_, i) => i).find(
    (i) => part.getZ(i) === 2,
  )!
  assert.ok(Math.abs(uv.getY(stem + 21) - uv.getY(stem)) > 0.02)
})
test('stem flares at leaf nodes and narrows at the growing tip', () => {
  const g = flower(),
    a = g.attributes
  let tip = 0,
    node = 0,
    middle = 0
  for (let i = 0; i < a.part.count; i++) {
    if (a.growth.getW(i) !== -1 || a.part.getX(i) !== 0) continue
    const t = a.part.getY(i)
    const diam = Math.hypot(
      ...[0, 1, 2].map(
        (k) => a.position.array[i * 3 + k] - a.position.array[(i + 10) * 3 + k],
      ),
    )
    if (t === 0) tip = diam
    if (Math.abs(t - 0.44) < 0.01) node = Math.max(diam, node)
    if (Math.abs(t - 0.31) < 0.012) middle = Math.max(diam, middle)
  }
  assert.ok(node > middle * 1.2 && middle > tip * 1.4)
})
test('leaf coordinates have a continuous midrib with symmetrical side distances', () => {
  const g = flower(),
    { uv, part } = g.attributes
  const row = Array.from({ length: part.count }, (_, i) => i).find(
    (i) => part.getZ(i) === 1 && part.getY(i) === 0.5,
  )!
  assert.ok(row > 0)
  for (let i = 1; i <= 12; i++) {
    assert.equal(uv.getX(row + 12 - i), uv.getX(row + 12))
    assert.equal(uv.getX(row + 12 + i), uv.getX(row + 12))
    assert.equal(uv.getY(row + 12 - i), -uv.getY(row + 12 + i))
  }
  assert.ok(uv.getY(row + 12) === 0)
})
test('the six open sepals fan out below the blossom with tapered tips', () => {
  const mesh = flower()
  const { position, growth, part } = mesh.attributes
  const tips = []
  for (let i = 0; i < part.count; i++) {
    if (growth.getW(i) > 0.5 && part.getX(i) === 0.5 && part.getY(i) === 1) {
      tips.push([position.getX(i), position.getY(i)])
    }
  }
  assert.equal(tips.length, 6)
  assert.ok(tips.filter(([, y]) => y < -1.87).length >= 3)
  assert.ok(tips.some(([x, y]) => x < -0.9 && y < -1.85))
  assert.ok(tips.some(([x, y]) => x > 1 && y < -1.85))
  mesh.dispose()
})
test('the upper stem meets the blossom on its axis with a flared green collar', () => {
  const mesh = flower()
  const { position, part, growth } = mesh.attributes
  const rows = []
  let inner = 0
  for (let i = 0; i < part.count; i++) {
    if (growth.getW(i) === -1 && part.getX(i) === 0 && part.getY(i) < 0.022) {
      rows.push(
        [0, 1, 2].map(
          (k) =>
            (position.array[3 * i + k] + position.array[3 * (i + 10) + k]) / 2,
        ),
      )
    }
    if (growth.getW(i) > 0.5 && part.getY(i) === 0 && part.getX(i) === 0.5) {
      const distance = Math.hypot(
        ...rows[0].map((v, k) => v - position.array[3 * i + k]),
      )
      if (distance < 0.5) inner++
    }
  }
  const direction = rows[0].map((v, k) => v - rows[2][k])
  const alignment =
    direction.reduce((sum, v, k) => sum - v * rows[0][k], 0) /
    Math.hypot(...direction) /
    Math.hypot(...rows[0])
  assert.ok(alignment > 0.99)
  assert.equal(inner, 6)
  mesh.dispose()
})
test('the mature stem stays near vertical, with a gentle bend', () => {
  const { position, part, growth } = flower().attributes
  let bend = 0
  for (let i = 0; i < part.count; i++) {
    if (growth.getW(i) !== -1 || part.getX(i) !== 0) continue
    const offset = (position.getX(i) + position.getX(i + 10)) / 2
    bend = Math.max(bend, Math.abs(offset))
  }
  assert.ok(bend > 0.1 && bend < 0.45)
})
