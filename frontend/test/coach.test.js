import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  begin,
  byId,
  bySlug,
  companySet,
  dateKey,
  evidence,
  handleOf,
  makePlan,
  names,
  problems,
  readStatus,
  topicEntries,
  verify,
} from '../src/utils/coach.js'
import { events, counts, publicProfile } from '../src/services/publicProfile.js'
const zone = 'Asia/Kolkata',
  day = '2026-12-16',
  started = Date.parse('2026-12-16T06:30:00Z')
const dp = 'Dynamic Programming'
const accepted = (slug, t, ok = true) => ({ slug, at: t, ok, key: slug + '@' + t + ':' + ok })
const history = {
  user_name: 'practice',
  stat_status_pairs: [70, 198, 322, 746].map((id) => ({
    stat: { question__title_slug: byId.get(id).slug },
    status: id === 746 ? null : 'ac',
  })),
}
const old = accepted('coin-change', started - 50000)
const visit = begin(null, old.slug, [old], day, started)
test('all curated company links resolve once', () => {
  assert.equal(names.length, 28)
  assert.equal(problems.length, 501)
  assert.equal(problems.length, byId.size)
  assert.equal(bySlug.size, problems.length)
  for (const name of names) {
    const shortlist = companySet(name)
    assert.ok(shortlist.length > 0)
    assert.equal(shortlist.length, new Set(shortlist.map((q) => q.slug)).size)
    for (const q of shortlist) assert.match(q.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/)
  }
})
test('profile URL, import account and status checks', () => {
  assert.equal(handleOf('https://leetcode.com/u/practice/'), 'practice')
  assert.throws(() => handleOf('https://example.org/user'))
  assert.throws(() => readStatus(history, 'someone'))
  assert.throws(() => readStatus({ user_name: 'practice', problems: [] }))
})
test('three different prior DP problems plus one confirmed unsolved DP challenge', () => {
  const ev = evidence({ events: [old, old] }, readStatus(history, 'practice'), 'Zoho')
  const plan = makePlan(ev, day, 'practice')
  assert.equal(plan.topic, dp)
  assert.deepEqual(
    plan.tasks.map((q) => q.type),
    ['review', 'review', 'review', 'unsolved'],
  )
  assert.equal(plan.tasks.at(-1).slug, 'min-cost-climbing-stairs')
  assert.equal(new Set(plan.tasks.map((q) => q.slug)).size, 4)
  assert.ok(plan.tasks.every((q) => q.topic === dp))
})
test('empty history creates no fictitious reviews and never assumes unsolved', () => {
  const p = makePlan(evidence(null, null, 'Zoho'), day, 'practice', dp)
  assert.equal(p.tasks.length, 4)
  assert.ok(p.tasks.every((q) => q.type === 'candidate'))
  assert.ok(companySet('Zoho').some((q) => q.slug === p.tasks[0].slug))
})
test('a recent unsuccessful attempt is resolved by a later acceptance', () => {
  const wrong = accepted('two-sum', started, false)
  const find = (events) =>
    evidence({ events }, null, 'Zoho').rows.find((r) => r.topic === bySlug.get('two-sum').topic)
  assert.equal(find([wrong]).missed, 1)
  assert.equal(find([wrong, accepted('two-sum', started + 2000)]).missed, 0)
})
test('newer problem metadata fills topic gaps without inventing activity', () => {
  const entries = topicEntries({
    problemsetQuestionList: [
      { title: 'New task', titleSlug: 'new-task', topicTags: [{ name: 'Array' }, { name: dp }] },
    ],
  })
  const ev = evidence({ events: [accepted('new-task', started)] }, null, 'Zoho', entries)
  assert.equal(ev.rows.find((r) => r.topic === dp).solved.length, 1)
  assert.equal(makePlan(ev, day, 'practice').tasks[0].title, 'New task')
})
test('only a fresh matching AC counts, time stops at the first one', () => {
  const fresh = accepted('coin-change', started + 34000)
  const check = (events) => verify(visit, events, day, zone, started + 100000)
  assert.equal(check([]), null)
  assert.equal(
    check([old, accepted('two-sum', started + 3000), accepted(old.slug, started + 6000, false)]),
    null,
  )
  assert.equal(check([{ ...fresh, key: old.key }]), null)
  assert.equal(check([accepted(old.slug, started + 100100)]), null)
  assert.equal(check([fresh, accepted(old.slug, started + 55000)]).seconds, 34)
  assert.equal(begin(visit, old.slug, [], day, started + 40000), visit)
})
test('an acceptance after local midnight cannot finish a prior day', () => {
  const t = Date.parse('2026-12-16T18:29:59Z')
  const v = begin(null, 'coin-change', [], day, t)
  assert.equal(dateKey(t + 2000, zone), '2026-12-17')
  assert.equal(verify(v, [accepted(v.slug, t + 2000)], day, zone, t + 3000), null)
})
test('accepted-only and mixed feeds have different evidence rules', () => {
  const row = { titleSlug: 'coin-change', timestamp: String(started / 1000) }
  assert.equal(events([row], false, started).length, 0)
  assert.equal(events({ submission: [row] }, true, started)[0].ok, true)
  assert.equal(events([{ ...row, statusDisplay: 'Wrong Answer' }], true, started)[0].ok, false)
  assert.equal(counts({ totalSolved: 33, easySolved: 3, mediumSolved: 2, hardSolved: 1 }), null)
})
test('a stale stats response cannot hide a newer accepted response from the second provider', async (t) => {
  const payload = {
    totalSolved: 1,
    easySolved: 0,
    mediumSolved: 1,
    hardSolved: 0,
    recentSubmissions: [],
  }
  const timestamp = 1700000000
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit')
    const result = url.endsWith('acSubmission')
      ? { submission: [{ titleSlug: 'coin-change', timestamp }] }
      : payload
    return { ok: true, json: async () => result }
  })
  const feed = await publicProfile('practice', { events: [], visits: {} }, true)
  assert.equal(feed.events[0].at, timestamp * 1000)
  assert.equal(feed.events[0].ok, true)
})

test('title clues group new reviews without affecting skill counts', () => {
  const ev = evidence(
    {
      events: [
        'k-step-array-simulation',
        'longest-resilient-subarray-i',
        'valid-prefix-sum-rearrangement',
      ].map((s) => accepted(s, started)),
    },
    null,
    'Zoho',
  )
  const plan = makePlan(ev, day, 'practice')
  assert.equal(plan.topic, 'Arrays')
  assert.equal(plan.tasks.filter((q) => q.inferred).length, 3)
  assert.equal(ev.rows.find((r) => r.topic === 'Arrays').coverage, 0)
})

test('full profile links preserve consecutive underscores and ignore share parameters', () => {
  assert.equal(handleOf('https://leetcode.com/u/Practice__id/?source=share'), 'Practice__id')
  assert.equal(handleOf('leetcode.com/u/Practice__id/'), 'Practice__id')
  assert.equal(handleOf('@Practice__id'), 'Practice__id')
})
test('a saved profile supports reviews but has no verification events', () => {
  const feed = {
    archived: [{ slug: 'coin-change', title: 'Coin Change', day: '2026-12-10' }],
    events: [],
  }
  const ev = evidence(feed, null, 'TCS')
  assert.equal(ev.solved.has('coin-change'), true)
  assert.equal(verify(visit, ev.events, day, zone, started + 1000), null)
})
test('a blocked profile count endpoint does not discard public acceptances', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) =>
    url.endsWith('acSubmission')
      ? {
          ok: true,
          json: async () => ({ submission: [{ titleSlug: 'coin-change', timestamp: 1700000000 }] }),
        }
      : { ok: false, status: 503 },
  )
  const result = await publicProfile('practice', null)
  assert.equal(result.counts, null)
  assert.equal(result.events[0].ok, true)
})
test('offline requests produce a specific retry message and retain the snapshot', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('disconnected')
  })
  const feed = {
    checkedAt: 0,
    handle: 'practice',
    counts: { total: 3 },
    archived: [{ slug: 'coin-change' }],
  }
  await assert.rejects(publicProfile('practice', feed), /Live sync is unavailable/)
  assert.equal(feed.counts.total, 3)
})
test('a different username cannot inherit saved totals or events', async (t) => {
  const old = { handle: 'original', events: [accepted('two-sum', started)], counts: { total: 7 } }
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      username: 'original',
      totalSolved: 7,
      easySolved: 7,
      mediumSolved: 0,
      hardSolved: 0,
    }),
  }))
  await assert.rejects(publicProfile('different', old), /No public activity/)
})
