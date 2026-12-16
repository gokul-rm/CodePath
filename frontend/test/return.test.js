import { signedActivity } from '../src/services/ownReview.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyse } from '../src/utils/complexity.js'
import { begin, verify } from '../src/utils/coach.js'
import { events } from '../src/services/publicProfile.js'
import { observeReturn, reviewOwn, mergeActivities } from '../src/services/ownReview.js'

const zone = 'Asia/Kolkata',
  day = '2026-12-16',
  start = Date.parse(day + 'T09:45:00Z'),
  slug = 'two-sum'
const visits = { [slug]: begin(null, slug, [], day, start) }
const input = { handle: 'Demo', day, zone, visits, now: start + 60000 }
const userStatus = { isSignedIn: true, username: 'demo' }
const ac = { id: '1234', titleSlug: slug, timestamp: start / 1000 + 28 }
const solution =
  'class Solution { int run(int[] arr){ int total=0; for(int n:arr) {total+=n;} return total; }}'
const detail = {
  timestamp: ac.timestamp,
  statusCode: 10,
  code: solution,
  lang: { name: 'java' },
  runtimeDisplay: '4 ms',
  memoryDisplay: '47 MB',
  question: { titleSlug: slug },
}
const fake =
  (rows, d = detail, user = userStatus) =>
  async (_, params) =>
    params.id
      ? { userStatus: user, submissionDetails: d }
      : { userStatus, recentAcSubmissionList: rows }

test('return from hidden tab, history restore and reconnect all trigger checks; cleanup detaches', () => {
  const win = new EventTarget(),
    doc = new EventTarget()
  let calls = 0
  const cleanup = observeReturn(win, doc, () => calls++)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('focus'))
  assert.equal(calls, 0)
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  for (const type of ['focus', 'pageshow', 'online']) win.dispatchEvent(new Event(type))
  assert.equal(calls, 4)
  cleanup()
  win.dispatchEvent(new Event('online'))
  assert.equal(calls, 4)
})
test('account, exact slug, day and timestamp must match; old attempts never request code', async () => {
  const rows = [
    { ...ac, timestamp: start / 1000 - 1 },
    { ...ac, titleSlug: 'three-sum' },
    { ...ac, timestamp: start / 1000 + 61 },
  ]
  assert.deepEqual(await reviewOwn(input, fake(rows)), [])
  await assert.rejects(
    reviewOwn(input, async () => ({
      userStatus: { ...userStatus, username: 'other' },
      recentAcSubmissionList: [ac],
    })),
    /Sign in/,
  )
  await assert.rejects(
    reviewOwn(input, fake([ac], detail, { ...userStatus, isSignedIn: false })),
    /Sign in/,
  )
  assert.deepEqual(await reviewOwn({ ...input, day: '2026-12-17' }, fake([ac])), [])
})
test('a verified acceptance retains measured cost and estimated bounds, never the source', async () => {
  const rows = await reviewOwn(input, fake([ac]))
  assert.equal(verify(visits[slug], rows, day, zone, input.now).seconds, 28)
  assert.equal(rows[0].review.runtime, '4 ms')
  assert.equal(rows[0].review.time, 'O(n)')
  assert.equal(rows[0].review.space, 'O(1)')
  assert.ok(!JSON.stringify(rows).includes('class Solution'))
  assert.equal(mergeActivities(rows, events([ac], true, input.now))[0].review.memory, '47 MB')
})
test('a changed or unavailable submission cannot contribute an estimate', async () => {
  for (const d of [
    null,
    { ...detail, statusCode: 11 },
    { ...detail, question: { titleSlug: 'three-sum' } },
    { ...detail, timestamp: ac.timestamp - 1 },
    { ...detail, code: '' },
  ]) {
    const rows = await reviewOwn(input, fake([ac], d))
    assert.equal(rows[0].review, undefined)
  }
})
test('resubmission updates the review without extending the timer or double counting', async () => {
  const next = { ...ac, id: 4567, timestamp: ac.timestamp + 10 }
  const rows = await reviewOwn(input, fake([ac, next], { ...detail, timestamp: next.timestamp }))
  const merged = mergeActivities(rows, rows)
  assert.equal(merged.length, 2)
  assert.equal(merged[0].review.language, 'java')
  assert.equal(verify(visits[slug], merged, day, zone, input.now).seconds, 28)
})
test('no accepted result is inferred from a pending or contradictory record', () => {
  for (const flags of [
    { statusCode: 11 },
    { status: 'Wrong Answer' },
    { isPending: true },
    { statusCode: 11, statusDisplay: 'Accepted' },
  ])
    assert.ok(!events([{ ...ac, ...flags }], true, input.now).some((e) => e.ok))
})
test('nested iterations, independent loops, sorting, hash maps and binary search', () => {
  assert.equal(analyse('for(int i=0;i<n;i++){for(int j=i;j<n;j++){x++;}}', 'java').time, 'O(n²)')
  assert.equal(analyse('for(int i:xs){} for(int j:ys){}', 'java').time, 'O(n)')
  assert.equal(
    analyse('def f(xs):\n  for x in xs:\n    for y in xs:\n      print(x,y)').time,
    'O(n²)',
  )
  assert.equal(analyse('Arrays.sort(a);', 'java').time, 'O(n log n)')
  assert.equal(
    analyse('const m=new Map(); for(const i of a){m.set(i,1)}', 'javascript').space,
    'O(n)',
  )
  assert.equal(
    analyse('while(l<=r){int mid=(l+r)/2; if(a[mid]<x)l=mid+1;else r=mid-1;}', 'java').time,
    'O(log n)',
  )
})
test('ambiguous recursion, SQL, untrusted long inputs and strings do not invent estimates', () => {
  for (const [source, lang] of [
    ['def fib(x):\n  return fib(x-1)+fib(x-2)', 'python3'],
    ['SELECT * FROM t', 'mysql'],
    ['x'.repeat(61000), 'java'],
    ['String s="for(;;)"; //for(;;)', 'java'],
  ])
    assert.equal(analyse(source, lang).time, 'Unclear')
})

test('direct signed-in activity combines unique totals with repeat attempts and local analysis', async () => {
  const read = async (q, params) =>
    params.id
      ? { userStatus, submissionDetails: detail }
      : {
          userStatus,
          matchedUser: {
            username: 'demo',
            submitStats: {
              acSubmissionNum: ['All', 'Easy', 'Medium', 'Hard'].map((difficulty, i) => ({
                difficulty,
                count: i < 2 ? 1 : 0,
              })),
            },
          },
          recentAcSubmissionList: [ac],
          recentSubmissionList: [
            { ...ac, statusDisplay: 'Accepted' },
            { ...ac, timestamp: ac.timestamp - 1, statusDisplay: 'Wrong Answer' },
          ],
        }
  const result = await signedActivity(input, read)
  assert.equal(result.totals.total, 1)
  assert.equal(result.events.length, 2)
  assert.equal(result.events[0].review.time, 'O(n)')
  assert.equal(result.events[1].ok, false)
  assert.ok(!JSON.stringify(result).includes('class Solution'))
})
test('standalone build cannot query private account details', async () => {
  await assert.rejects(reviewOwn(input), /extension/)
})

test('a user-defined Java sum method is not a Python traversal', () => {
  const r = analyse('int sum(int[] a){int x=0;for(int y:a){x+=y;}return x;}', 'java')
  assert.equal(r.time, 'O(n)')
  assert.equal(r.space, 'O(1)')
  assert.equal(analyse('def add(nums):\n    return sum(nums)', 'python3').space, 'O(1)')
})
