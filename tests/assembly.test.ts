import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  strandLayout,
  assemblyStage,
} from '../src/units/flower/lib/assembly.util.ts'
import { seedLines } from '../src/units/flower/model/seed.constant.ts'
import { cycleTime } from '../src/units/flower/lib/timeline.util.ts'
test('every row preserves spaces and complete glyphs from exactly four originals', () => {
  const originals = []
  for (const [row, { text, lang }] of seedLines.entries()) {
    const cells = strandLayout(row, (s) => s.length * 36)
    assert.equal(cells.map((c) => c.letter).join(''), text)
    if (cells[0].primary === row) originals.push(lang)
    assert.equal(cells[0].left, 0)
    assert.equal(cells.at(-1)!.right, 1)
    assert.equal(new Set(cells.map((c) => c.word)).size, text.split(' ').length)
    for (const [i, c] of cells.entries()) {
      assert.ok(c.right > c.left)
      if (i) assert.equal(c.left, cells[i - 1].right)
    }
  }
  assert.deepEqual(originals.sort(), ['en', 'fr', 'hy', 'ru'])
})
test('letters gather into words and phrases before they curl', () => {
  assert.deepEqual(
    [0, 6000, 10200, 16500].map((t) => assemblyStage(cycleTime(t))),
    ['letters', 'words', 'phrases', 'wrapping'],
  )
})
