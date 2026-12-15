import assert from 'node:assert/strict'
import { test } from 'node:test'
import { messages } from '../src/units/flower/model/messages.constant.ts'
test('complete language records and RTL text', () => {
  assert.ok(messages.length > 120)
  assert.equal(new Set(messages.map((m) => m.lang)).size, messages.length)
  assert.ok(messages.every((m) => m.text?.length > 6))
  assert.ok(messages.some((m) => m.text === 'Alexandra. I love you'))
  assert.equal(messages.find((m) => m.lang === 'ar')?.rtl, true)
})
