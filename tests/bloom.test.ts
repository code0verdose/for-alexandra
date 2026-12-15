import { test } from 'node:test'
import assert from 'node:assert/strict'
import { timeline } from '../src/units/flower/lib/timeline.util.ts'
import { seedLines } from '../src/units/flower/model/seed.constant.ts'
test('the seed contains four languages including Armenian, Russian and English', () => {
  assert.deepEqual(
    seedLines.slice(0, 4).map((x) => x.lang),
    ['en', 'ru', 'hy', 'fr'],
  )
  assert.equal(seedLines.length, 32)
  assert.match(seedLines[2].text, /Ես քեզ սիրում եմ/)
})
test('planting, sprout, bud and bloom in sequence', () => {
  assert.equal(timeline(2200).growth, 0)
  assert.ok(timeline(4300).growth > 0 && timeline(4300).growth < 1)
  assert.equal(timeline(8000).growth, 1)
  assert.equal(timeline(8000).bloom, 0)
  assert.equal(timeline(6800).done, false)
  assert.deepEqual(timeline(12000), { growth: 1, bloom: 1, done: true })
})
test('opening waits for a developed stem, even after the seed has fallen', () => {
  assert.ok(timeline(6100).growth < 1)
  assert.equal(timeline(8100).bloom, 0)
  assert.equal(timeline(9900).done, false)
})
test('absorbed letters accelerate the shoot and the opening petals without jumps', () => {
  const diff = (t: number, field: 'growth' | 'bloom') =>
    timeline(t + 50)[field] - timeline(t)[field]
  assert.ok(diff(4960, 'growth') > 1.25 * diff(4800, 'growth'))
  assert.ok(diff(8840, 'bloom') > 1.25 * diff(8700, 'bloom'))
  let last = timeline(0)
  for (let t = 10; t < 11500; t += 10) {
    const now = timeline(t)
    assert.ok(now.growth >= last.growth && now.bloom >= last.bloom)
    assert.ok(
      now.growth - last.growth < 0.012 && now.bloom - last.bloom < 0.012,
    )
    last = now
  }
})
import { cycleTime } from '../src/units/flower/lib/timeline.util.ts'
test('18 seconds of drifting letters precede the complete 75 second plant cycle', () => {
  assert.equal(cycleTime(0), -18000)
  assert.equal(cycleTime(18000), 0)
  assert.equal(cycleTime(24300), 2800)
  assert.equal(timeline(cycleTime(24000)).growth, 0)
  assert.equal(timeline(cycleTime(92999)).done, false)
  assert.equal(timeline(cycleTime(93000)).done, true)
})
