import catalog from './catalog.json' with { type: 'json' }
import { dayOf } from './study.js'
export const problems = catalog.problems
export const directory = catalog.companies
export const sourceDate = catalog.asOf
export const names = Object.keys(directory).sort()
export const companyValid = (name) => names.includes(name)
export const bySlug = new Map(problems.map((q) => [q.slug, q]))
export const byId = new Map(problems.map((q) => [q.id, q]))
export const topics = [...new Set(problems.map((x) => x.topic))].sort()
export const URLof = (q) => 'https://leetcode.com/problems/' + q.slug + '/'
export const companySet = (name) =>
  companyValid(name) ? directory[name].ids.map((id) => byId.get(id)).filter(Boolean) : []
export const handleOf = (input) => {
  const name = String(input || '')
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?/i, '')
    .replace(/^@/, '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '')
  if (!/^[\w-]{1,40}$/.test(name))
    throw Error('Enter a LeetCode username or a link to your public profile.')
  return name
}
export const keyFor = (handle) =>
  String(handle || '')
    .trim()
    .toLowerCase()
export function dateKey(ms, zone) {
  if (!zone) return dayOf(new Date(ms))
  const seg = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(ms)
  const val = (k) => seg.find((p) => p.type === k).value
  return [val('year'), val('month'), val('day')].join('-')
}
export function readStatus(input, expected) {
  const user = handleOf(input.user_name || input.username || '')
  if (expected && keyFor(user) !== keyFor(handleOf(expected)))
    throw Error('This file belongs to another LeetCode account.')
  const rows = input.stat_status_pairs || input.problems
  if (!Array.isArray(rows) || rows.length > 12000)
    throw Error('Choose your LeetCode problem-status JSON file.')
  const solved = new Set(),
    unsolved = new Set(),
    counts = [0, 0, 0, 0],
    seen = new Set()
  for (const q of rows) {
    const slug = q.stat?.question__title_slug || q.slug || q.titleSlug
    if (
      typeof slug !== 'string' ||
      !/^[a-z0-9-]{1,180}$/.test(slug || '') ||
      seen.has(slug) ||
      !Object.hasOwn(q, 'status')
    )
      continue
    seen.add(slug)
    const status = String(q.status).toLowerCase()
    if (['ac', 'accepted', 'solved'].includes(status)) {
      solved.add(slug)
      const level =
        Number(q.difficulty?.level) ||
        ['', 'Easy', 'Medium', 'Hard'].indexOf(q.difficulty || bySlug.get(slug)?.difficulty)
      if (level >= 1 && level <= 3) counts[level]++
    } else if (
      ['notac', 'not_ac', 'notstarted', 'todo', 'attempted', 'unsolved', 'null', ''].includes(
        status,
      )
    )
      unsolved.add(slug)
  }
  if (!solved.size && !unsolved.size)
    throw Error('No problem statuses found. Use a signed-in export containing problem slugs.')
  return {
    handle: user,
    solved: [...solved],
    unsolved: [...unsolved],
    counts: { total: solved.size, easy: counts[1], medium: counts[2], hard: counts[3] },
    importedAt: Date.now(),
  }
}
const alias = {
  Array: 'Arrays',
  String: 'Strings',
  'Binary Tree': 'Trees',
  Tree: 'Trees',
  'Hash Table': 'Hashing',
  Graph: 'Graphs',
  Stack: 'Stacks',
  'Linked List': 'Linked Lists',
  'Heap (Priority Queue)': 'Heaps',
  Database: 'SQL',
  'Graph Theory': 'Graphs',
}
const canonical = (name) => alias[name] || name
const attemptsOf = (events, slug) => events.filter((x) => x.slug === slug)
const tagOrder = [
  'Dynamic Programming',
  'Backtracking',
  'Graphs',
  'Trees',
  'Linked Lists',
  'Heaps',
  'Sliding Window',
  'Two Pointers',
  'Binary Search',
  'Stacks',
  'Design',
  'Greedy',
  'SQL',
  'Hashing',
  'Math',
  'Strings',
  'Arrays',
]
// A public question can have several tags. Use one primary study topic per identity.
export function topicEntries(body) {
  const list =
    [
      body,
      body?.problemsetQuestionList,
      body?.problemsetQuestionList?.questions,
      body?.questions,
      body?.data?.problemsetQuestionList?.questions,
      body?.problems,
    ].find(Array.isArray) || []
  const entries = []
  for (const q of list) {
    const slug = q?.titleSlug
    if (
      typeof slug !== 'string' ||
      !/^[a-z0-9-]{1,180}$/.test(slug || '') ||
      bySlug.has(slug) ||
      !Array.isArray(q.topicTags)
    )
      continue
    const tags = q.topicTags.map((t) => canonical(t?.name || t))
    const topic = tagOrder.find((tag) => tags.includes(tag))
    if (!topic) continue
    const difficulty =
      ['Easy', 'Medium', 'Hard'].find(
        (x) => x.toLowerCase() === String(q.difficulty).toLowerCase(),
      ) || ''
    entries.push({ slug, title: String(q.title || slug).slice(0, 180), difficulty, topic })
  }
  return entries
}
// Keep broad title-based groups separate from official tags. They only help to
// pair recent questions with practice when the public tag list is incomplete.
function untagged(slug, title) {
  const text = slug.replaceAll('-', ' ')
  const match = [
    ['Linked Lists', /\blinked lists?\b/],
    ['Trees', /\b(?:sub)?trees?\b/],
    ['Graphs', /\b(?:graphs?|shortest path)\b/],
    ['Arrays', /\b(?:arrays?|subarrays?|matri(?:x|ces)|prefix sums?)\b/],
    ['Strings', /\b(?:strings?|substrings?|letters?|vowels?|characters?)\b/],
    ['Stacks', /\bstacks?\b/],
    ['Heaps', /\b(?:heap|priority queue)\b/],
    ['Math', /\b(?:primes?|divisors?|gcd|lcm)\b/],
    ['SQL', /\b(?:sql|database)\b/],
  ].find(([, pattern]) => pattern.test(text))
  return {
    slug,
    title: title || text,
    topic: match?.[0] || 'Other',
    inferred: !!match,
    difficulty: '',
  }
}
export function evidence(feed, imported, company, extras = []) {
  const events = feed?.events || [],
    solved = new Set(imported?.solved || [])
  const unsolved = new Set(imported?.unsolved || [])
  const last = {},
    known = new Map(bySlug)
  for (const e of extras) if (!known.has(e.slug)) known.set(e.slug, e)
  // Saved profile rows have dates only. Use them for planning, never for a timed acceptance.
  for (const row of feed?.archived || []) {
    solved.add(row.slug)
    if (!known.has(row.slug)) known.set(row.slug, untagged(row.slug, row.title))
  }
  for (const e of events) {
    if (e.ok) {
      solved.add(e.slug)
      last[e.slug] = Math.max(last[e.slug] || 0, e.at)
    }
    if (!known.has(e.slug)) known.set(e.slug, untagged(e.slug, e.title))
  }
  for (const slug of solved) {
    unsolved.delete(slug)
    if (!known.has(slug)) known.set(slug, untagged(slug))
  }
  const skill = {}
  for (const [raw, value] of Object.entries(feed?.skills || {})) {
    const name = canonical(raw)
    if (topics.includes(name)) skill[name] = Math.max(skill[name] || 0, Number(value) || 0)
  }
  const reported = companySet(company)
  const rows = topics.map((topic) => {
    const mapped = [...solved].filter((s) => known.get(s)?.topic === topic)
    const coverage = Math.max(
      skill[topic] || 0,
      mapped.filter((slug) => !known.get(slug)?.inferred).length,
    )
    const companyHits = reported.filter((q) => q.topic === topic).length
    const activity = events.filter(
      (e) => known.get(e.slug)?.topic === topic && !known.get(e.slug)?.inferred,
    )
    const missed = new Set(
      activity.filter((e) => !e.ok && (!last[e.slug] || e.at > last[e.slug])).map((e) => e.slug),
    )
    const failed = activity.filter((e) => !e.ok).length
    return {
      topic,
      coverage,
      companyHits,
      missed: missed.size,
      failed,
      tries: activity.length,
      solved: mapped,
      source: skill[topic] != null ? 'tag' : 'library',
    }
  })
  const max = Math.max(1, ...rows.map((r) => r.coverage))
  const tagMode = Object.keys(skill).length > 0
  for (const r of rows) {
    r.share = r.coverage / max
    r.priority =
      (r.missed ? 40 + Math.min(20, 5 * r.missed) : 0) +
      Math.min(25, 9 * r.companyHits) +
      Math.round(15 * (1 - r.share)) +
      (r.solved.length >= 3 ? 7 : 0)
    r.reason = r.missed
      ? r.missed +
        ' unresolved ' +
        (r.missed === 1 ? 'problem' : 'problems') +
        ' in recent attempts.'
      : r.companyHits
        ? r.companyHits +
          ' of the ' +
          reported.length +
          ' selected ' +
          company +
          ' questions cover this topic.'
        : r.coverage
          ? 'You have ' + r.coverage + ' known solves here.'
          : 'No matching solves in available history.'
  }
  rows.sort((a, b) => b.priority - a.priority || a.topic.localeCompare(b.topic))
  return { events, solved, unsolved, last, known, rows, reported, tagMode }
}
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
export function makePlan(ev, day, handle, forced = '', previous = []) {
  const { rows, solved, unsolved, last, reported, known, events } = ev
  const canAdd = (t) => problems.some((q) => q.topic === t && !solved.has(q.slug))
  const viable = rows.filter((r) => canAdd(r.topic))
  const enough = viable.filter((r) => r.solved.length >= 3)
  const count = Math.max(0, ...viable.map((r) => r.solved.length))
  const pool = enough.length
    ? enough
    : count
      ? viable.filter((r) => r.solved.length === count)
      : viable
  const rotation = pool.filter((r) => !previous.includes(r.topic))
  const candidates = (rotation.length ? rotation : pool).slice(0, 3)
  const chosen =
    rows.find((r) => r.topic === forced) ||
    candidates.find((r) => r.missed) ||
    candidates[0] ||
    rows[0]
  const topic = chosen.topic
  const fromCompany = (q) => reported.some((p) => p.slug === q.slug)
  const compare = (a, b) =>
    Number(b.topic === topic) - Number(a.topic === topic) ||
    Number(!!a.inferred) - Number(!!b.inferred) ||
    Number(fromCompany(b)) - Number(fromCompany(a)) ||
    (last[a.slug] || 0) - (last[b.slug] || 0) ||
    hash(day + a.slug) - hash(day + b.slug)
  const review = [...solved]
    .map((s) => known.get(s))
    .filter(Boolean)
    .sort(compare)
    .slice(0, 3)
  const rank = (q) =>
    100 * Number(unsolved.has(q.slug)) +
    30 * Number(events.some((e) => !e.ok && e.slug === q.slug)) +
    18 * Number(fromCompany(q)) +
    8 * Number(q.difficulty === (chosen.coverage >= 5 ? 'Medium' : 'Easy')) +
    (hash(day + handle + q.slug) % 7)
  const fresh = problems
    .filter((q) => q.topic === topic && !solved.has(q.slug))
    .sort((a, b) => rank(b) - rank(a))
  const tasks = review.map((q) => ({ ...q, type: 'review' }))
  for (const q of fresh.slice(0, 4 - review.length))
    tasks.push({ ...q, type: unsolved.has(q.slug) ? 'unsolved' : 'candidate' })
  return {
    topic,
    tasks,
    day,
    reason: review.some((q) => q.inferred && q.topic === topic)
      ? 'Some review topics are estimated from the problem title. They do not affect your skill counts.'
      : chosen.reason,
  }
}
export function verify(visit, events, day, zone, now = Date.now()) {
  if (!visit || visit.day !== day || dateKey(visit.started, zone) !== day) return null
  const hit = events
    .filter(
      (e) =>
        e.ok === true &&
        e.slug === visit.slug &&
        e.at > visit.started &&
        e.at <= now &&
        dateKey(e.at, zone) === day &&
        !(visit.baseline || []).includes(e.key),
    )
    .sort((a, b) => a.at - b.at)[0]
  return hit
    ? { at: hit.at, seconds: Math.max(1, Math.round((hit.at - visit.started) / 1000)) }
    : null
}
export function begin(visit, slug, events, day, started) {
  if (visit?.day === day) return visit
  return { slug, day, started, baseline: attemptsOf(events, slug).map((x) => x.key) }
}
export const prompts = {
  'Dynamic Programming':
    'Write the state and base cases first. Explain which earlier answers you need for the next state.',
  Graphs: 'Decide what a node represents. Trace the visited set on a cycle and an isolated node.',
  Strings: 'Test repeated letters, boundaries and empty input before you optimise.',
  'Sliding Window': 'State precisely when the window becomes invalid and which pointer moves next.',
  'Binary Search': 'Write the invariant for both bounds. Test the first and last valid positions.',
  Arrays: 'Trace the indices on a one-element array and a list with duplicates.',
  Hashing: 'Define each key and value before coding. Check whether lookup comes before insertion.',
  Stacks: 'Explain when an item leaves the stack. Trace a nested example.',
  Trees: 'Identify the base case and the value each subtree returns.',
  'Linked Lists': 'Draw the pointers before rewiring a link. Test an empty list and a single node.',
  SQL: 'State the expected row per group and check how null values affect the result.',
  'Two Pointers': 'Explain why moving one pointer cannot discard a better answer.',
  Heaps: 'Choose which element must stay at the top and justify the heap size.',
  Greedy: 'Try to break your local choice with a small counterexample. Then justify it.',
  Backtracking: 'Trace choose, explore and undo steps. Identify one valid pruning condition.',
  Math: 'Trace zero, negatives and the largest allowed input. Check for overflow.',
  Design: 'Write the operations and the time each must take before choosing a structure.',
}
