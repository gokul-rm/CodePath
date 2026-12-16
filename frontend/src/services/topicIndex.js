import { read } from './publicProfile.js'
import { topicEntries } from '../utils/coach.js'
const key = 'cp.topicIndex.1'
let request
function cached() {
  try {
    const item = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(item?.entries)) return item
  } catch {}
  return { entries: [], at: 0 }
}
export function storedIndex() {
  return cached().entries
}
export function loadTopicIndex() {
  if (request) return request
  const old = cached()
  if (Date.now() - old.at < 7 * 86400000) return Promise.resolve(old.entries)
  request = (async () => {
    const root = 'https://alfa-leetcode-api.onrender.com/problems?limit='
    let body = await read(root + '5000')
    if (!body || body.error || body.errors) body = await read(root + '100')
    const rows = topicEntries(body)
    const total = Number(body?.totalQuestions || body?.total || body?.totalNum)
    if (rows.length < 700 && total > 500 && total < 20000) {
      rows.push(...topicEntries(await read(root + '300&skip=' + (total - 300))))
    }
    const entries = [...new Map([...old.entries, ...rows].map((q) => [q.slug, q])).values()]
    if (rows.length)
      try {
        localStorage.setItem(key, JSON.stringify({ at: Date.now(), entries }))
      } catch {}
    return entries
  })().catch(() => old.entries)
  return request
}
