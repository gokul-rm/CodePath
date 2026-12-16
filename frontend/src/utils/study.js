export const topics = [
  'Arrays',
  'Strings',
  'Hashing',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Graphs',
  'Heaps',
  'Greedy',
  'Backtracking',
  'Dynamic Programming',
  'Java',
  'Spring Boot',
  'SQL',
  'OOP',
  'DBMS',
  'Operating Systems',
  'Networks',
  'System Design',
]
export const outcomes = ['Remembered', 'Partial', 'Hinted', 'Forgotten']
export const dayOf = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
export const dateOf = (d) => new Date(d + 'T12:00:00')
export function shift(day, count) {
  let d = dateOf(day)
  d.setDate(d.getDate() + count)
  return dayOf(d)
}
export const nice = (day, options = { month: 'short', day: 'numeric' }) =>
  dateOf(day).toLocaleDateString('en-US', options)
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : null)
export function schedule(stage, outcome, hints) {
  let next =
    outcome === 'Remembered' && !hints
      ? Math.min(5, stage + 1)
      : outcome === 'Partial' && !hints
        ? Math.max(0, stage - 1)
        : 0
  return { stage: next, days: [1, 3, 7, 15, 30, 60][next] }
}
export function summarize({ user, problems, reviews, attempts, day }) {
  const due = problems
    .filter((p) => p.nextReview <= day)
    .sort((a, b) => a.nextReview.localeCompare(b.nextReview))
  const activities = [
    ...problems.map((p) => p.solvedOn),
    ...reviews.map((r) => r.day),
    ...attempts.map((a) => a.day),
  ]
  const counts = {}
  for (const d of activities) counts[d] = (counts[d] || 0) + 1
  let streak = 0,
    cursor = counts[day] ? day : shift(day, -1)
  while (counts[cursor]) {
    streak++
    cursor = shift(cursor, -1)
  }
  const last = (n) => Array.from({ length: n }, (_, i) => shift(day, i - n + 1))
  const week = last(7),
    month = last(30)
  const good = (r) => r.outcome === 'Remembered' && !r.hints
  const retention = pct(reviews.filter(good).length, reviews.length)
  const best = (k) => {
    const a = attempts.find((a) => a.kind === k)
    return a ? pct(a.score, a.total) : null
  }
  const components = [
    ['DSA', retention ?? best('DSA') ?? best('Daily')],
    ['SQL', best('SQL')],
    ['OOP', best('OOP')],
    ['Projects', 25 * [1, 2, 4, 8].filter((b) => user.projects & b).length],
  ]
  const readiness = Math.round(components.reduce((s, [, n]) => s + (n ?? 0), 0) / 4)
  const skills = [
    ...new Set([...problems, ...reviews, ...attempts].map((x) => x.topic).filter(Boolean)),
  ]
    .map((name) => {
      const r = reviews.filter((x) => x.topic === name),
        a = attempts.filter((x) => x.topic === name)
      const rate = (since) => {
        const rr = r.filter((x) => x.day >= since),
          aa = a.filter((x) => x.day >= since)
        return pct(
          rr.filter(good).length + aa.reduce((s, x) => s + x.score, 0),
          rr.length + aa.reduce((s, x) => s + x.total, 0),
        )
      }
      return {
        name,
        solved: problems.filter((x) => x.topic === name).length,
        revised: r.length,
        accuracy: rate(''),
        recent: rate(week[0]),
      }
    })
    .sort((a, b) => (a.accuracy ?? 101) - (b.accuracy ?? 101))
  return {
    due,
    counts,
    streak,
    retention,
    week,
    month,
    skills,
    components,
    readiness,
    weekly: week.reduce((n, d) => n + (counts[d] || 0), 0),
  }
}
export const formatTime = (s) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
export const safeUrl = (v) => (/^https?:\/\//i.test(v || '') ? v : undefined)
export const blank = {
  title: '',
  url: '',
  topic: 'Arrays',
  pattern: '',
  difficulty: 'Easy',
  language: 'Java',
  notes: '',
  approach: '',
  timeComplexity: '',
  spaceComplexity: '',
  bookmarked: false,
}
export function parseImport(input, day) {
  const list = JSON.parse(input)
  if (!Array.isArray(list) || list.length < 1 || list.length > 200)
    throw Error('Choose a JSON array with 1 to 200 problems.')
  return list.map((p, i) => {
    const e = { ...blank, solvedOn: day }
    for (const k of Object.keys(e))
      if (p[k] != null) e[k] = k === 'bookmarked' ? p[k] === true : String(p[k]).trim()
    if (
      !e.title ||
      !e.topic ||
      !['Easy', 'Medium', 'Hard'].includes(e.difficulty) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.solvedOn) ||
      dayOf(dateOf(e.solvedOn)) !== e.solvedOn ||
      e.solvedOn > day ||
      (e.url && !safeUrl(e.url))
    )
      throw Error(
        'Check entry ' +
          (i + 1) +
          '. Use a title, difficulty, topic, valid date and an optional web URL.',
      )
    return e
  })
}
