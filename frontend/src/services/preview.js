import { makeRound } from '../utils/round.js'
import bank from '../../../backend/src/main/resources/questions.json'
import coding from '../../../backend/src/main/resources/coding.json'
import { dayOf, shift, schedule, summarize } from '../utils/study'
const key = 'codepath.study.v1'
const defaults = JSON.parse(document.getElementById('saved-practice')?.textContent || '{}')
const seed = {
  user: {
    fullName: defaults.displayName || 'Learner',
    weeklyGoal: 5,
    projects: 0,
    company: defaults.company || '',
    targetDate: '',
    focus: '',
    source: '',
  },
  problems: [],
  reviews: [],
  attempts: [],
  runner: false,
}
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || structuredClone(seed)
  } catch {
    return structuredClone(seed)
  }
}
let data = read(),
  quiz = null,
  seq = 0
const newId = () => Date.now() * 100 + (seq++ % 100)
function pick() {
  const { due, skills } = summarize(data)
  const focus = [
    ...due.map((x) => [x.topic, 'A review is due in this topic.']),
    ...skills
      .filter((x) => x.accuracy !== null && x.accuracy < (x.name === 'Graphs' ? 30 : 40))
      .map((x) => [x.name, 'Your recent work suggests revisiting this topic.']),
    ...data.reviews
      .filter((r) => r.day >= shift(data.day, -7) && r.outcome !== 'Remembered')
      .map((r) => [r.topic, 'You needed help in a recent review.']),
    [data.user.focus, 'This matches your interview focus.'],
  ]
  for (const [topic, reason] of focus) {
    const task = coding.find((x) => x.topic === topic)
    if (task) return { ...task, reason }
  }
  return {
    ...coding[Math.floor(Date.parse(data.day) / 86400000) % coding.length],
    reason: 'A rotating fundamentals exercise for today.',
  }
}
export async function localApi(method, url, body) {
  const day = dayOf()
  data.day = day
  if (url === '/workspace') return structuredClone({ ...data, daily: pick() })
  const id = Number(url.split('/')[2]),
    p = data.problems.find((x) => x.id === id)
  let result
  if (url === '/users/profile') data.user = { ...data.user, ...body }
  else if (url === '/problems' || url === '/problems/import') {
    for (const entry of body.entries || [body])
      data.problems.unshift({
        ...entry,
        id: newId(),
        stage: 0,
        nextReview: shift(entry.solvedOn, 1),
      })
  } else if (method === 'DELETE' && p) {
    data.problems = data.problems.filter((x) => x.id !== id)
    data.reviews = data.reviews.filter((x) => x.problemId !== id)
  } else if (method === 'PUT' && p) {
    if (p.solvedOn !== body.solvedOn && p.nextReview === shift(p.solvedOn, 1))
      p.nextReview = shift(body.solvedOn, 1)
    Object.assign(p, body)
  } else if (url.startsWith('/revisions/') && p) {
    const next = schedule(p.stage, body.outcome, body.hints)
    p.stage = next.stage
    p.nextReview = shift(day, next.days)
    data.reviews.unshift({ ...body, id: newId(), topic: p.topic, day, problemId: id })
  } else if (url === '/tests/start') {
    const { kind } = body,
      seconds = kind === 'Mock' ? 600 : kind === 'Daily' ? 1200 : 300
    quiz = { kind, id: newId(), start: Date.now(), seconds }
    const exercise = kind === 'Daily' ? { ...pick(), example: pick().cases[0] } : null
    const completed = data.attempts.filter(a => a.kind === kind).length
    quiz.round = exercise ? [] : makeRound(bank, kind, completed)
    const questions = quiz.round.map(({prompt, options, topic}) => ({prompt, options, topic}))
    return { id: quiz.id, kind, seconds, questions, exercise }
  } else if (url.startsWith('/tests/') && quiz?.id === id && quiz.kind !== 'Daily') {
    const { kind, start, seconds } = quiz,
      elapsed = Math.floor((Date.now() - start) / 1000)
    if (elapsed > seconds + 5) throw Error('Time expired. Please restart.')
    if (!Array.isArray(body.answers) || body.answers.length !== quiz.round.length)
      throw Error('Check the answer count.')
    if (body.answers.some((a,i) => !Number.isInteger(a) || a < -1 || a >= quiz.round[i].options.length))
      throw Error('Invalid answer.')
    const feedback = quiz.round,
      score = feedback.filter((q, i) => q.answer === body.answers[i]).length
    result = { score, total: feedback.length, feedback }
    data.attempts.unshift({
      day,
      kind,
      id,
      topic: kind,
      seconds: elapsed,
      score,
      total: result.total,
    })
    quiz = null
  } else throw Error('This action needs the full application.')
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    data.memoryOnly = true
  }
  return result
}
