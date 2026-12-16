import test from 'node:test'
import assert from 'node:assert/strict'
import { shift, parseImport, schedule, summarize } from '../src/utils/study.js'

const empty = { day: '2026-12-16', problems: [], reviews: [], attempts: [], user: { projects: 0 } }
test('empty profile has no invented progress', () => {
  const s = summarize(empty)
  assert.equal(s.weekly, 0)
  assert.equal(s.readiness, 0)
  assert.equal(s.streak, 0)
  assert.equal(s.retention, null)
})
test('a leap day remains local', () => assert.equal(shift('2024-02-28', 1), '2024-02-29'))
test('a hint resets the schedule and intervals stop at 60 days', () => {
  assert.deepEqual(schedule(3, 'Remembered', 1), { stage: 0, days: 1 })
  assert.deepEqual(schedule(5, 'Remembered', 0), { stage: 5, days: 60 })
  assert.equal(schedule(4, 'Partial', 0).days, 15)
})
test('solves, reviews and quiz results update different metrics', () => {
  const stats = summarize({
    ...empty,
    problems: [{ topic: 'Trees', solvedOn: '2026-12-15', nextReview: '2026-12-18' }],
    reviews: [{ day: empty.day, topic: 'Trees', outcome: 'Remembered', hints: 0 }],
    attempts: [{ day: empty.day, topic: 'SQL', kind: 'SQL', score: 4, total: 5 }],
  })
  assert.equal(stats.streak, 2)
  assert.equal(stats.readiness, 45)
  assert.equal(stats.weekly, 3)
  assert.equal(stats.due.length, 0)
  assert.equal(stats.skills[0].name, 'SQL')
})
test('JSON import rejects invalid dates and unsafe URLs', () => {
  for (const entry of [
    { title: 'Test', solvedOn: '2025-02-29' },
    { title: 'Test', url: 'javascript:void(0)' },
    { title: 'Test', solvedOn: '2027-01-01' },
  ])
    assert.throws(() => parseImport(JSON.stringify([entry]), empty.day))
  assert.equal(parseImport('[{"title":"Pair sum"}]', empty.day)[0].solvedOn, empty.day)
})
