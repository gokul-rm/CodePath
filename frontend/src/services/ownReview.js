import { counts, events } from './publicProfile.js'
import { analyse } from '../utils/complexity.js'
import { dateKey, keyFor, verify } from '../utils/coach.js'

// Only the packaged extension can make a signed-in request. Ordinary HTML never sends credentials.
export const extension =
  globalThis.location?.protocol === 'chrome-extension:' && !!globalThis.chrome?.runtime?.id
const identity = 'userStatus { isSignedIn username }'
const list =
  'query Practice($username:String!) { ' +
  identity +
  ' recentAcSubmissionList(username:$username,limit:20) { id title titleSlug timestamp } }'
const summary =
  'query MyPractice($username:String!){ ' +
  identity +
  ' matchedUser(username:$username){username submitStats {acSubmissionNum {difficulty count}}} recentAcSubmissionList(username:$username,limit:20){ id title titleSlug timestamp } recentSubmissionList(username:$username,limit:20){title titleSlug statusDisplay timestamp} }'
export async function signedActivity(input, read = request) {
  const { handle, previous = [] } = input
  let data
  try {
    data = await read(summary, { username: handle })
  } catch (error) {
    if (!Object.keys(input.visits).length) throw error
    return { rows: await reviewOwn(input, read) }
  }
  checkAccount(data, handle)
  if (keyFor(data.matchedUser?.username) !== keyFor(handle))
    throw Error('The LeetCode profiles do not match.')
  const sizes = Object.fromEntries(
    (data.matchedUser.submitStats?.acSubmissionNum || []).map((x) => [x.difficulty, x.count]),
  )
  const totals = counts({
    totalSolved: sizes.All,
    easySolved: sizes.Easy,
    mediumSolved: sizes.Medium,
    hardSolved: sizes.Hard,
  })
  const rows = await reviewOwn(input, (q, params) =>
    q === list ? Promise.resolve(data) : read(q, params),
  )
  return {
    rows,
    totals,
    events: mergeActivities(
      previous,
      events(data.recentSubmissionList, false, input.now),
      events(data.recentAcSubmissionList, true, input.now),
      rows,
    ),
  }
}
const details =
  'query Detail($id:Int!) { ' +
  identity +
  ' submissionDetails(submissionId:$id) { statusCode timestamp code runtimeDisplay memoryDisplay lang { name } question { titleSlug } } }'
async function request(query, variables) {
  if (!extension) throw Error('Open CodePath from the extension.')
  const url = new URL('https://leetcode.com/graphql/')
  url.search = new URLSearchParams({ query, variables: JSON.stringify(variables) })
  const options = {
    credentials: 'include',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(8000),
  }
  let r = await fetch(url, options)
  if ([400, 405].includes(r.status))
    r = await fetch('https://leetcode.com/graphql/', {
      ...options,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    })
  if (!r.ok) throw Error('LeetCode did not return account details. Sign in or try later.')
  const body = await r.json()
  if (body.errors?.length || !body.data)
    throw Error('Submission details are unavailable from LeetCode.')
  return body.data
}
function checkAccount(data, handle) {
  if (data?.userStatus?.isSignedIn !== true || keyFor(data.userStatus.username) !== keyFor(handle))
    throw Error('Sign in to LeetCode with the linked username in this browser.')
}
const short = (v) => (typeof v === 'string' ? v.slice(0, 32) : '')
export async function reviewOwn(
  { handle, visits, day, zone, previous = [], now = Date.now() },
  read = request,
) {
  if (!handle || dateKey(now, zone) !== day) return []
  const result = await read(list, { username: handle })
  checkAccount(result, handle)
  if (!Array.isArray(result.recentAcSubmissionList)) throw Error('No submission list was returned.')
  const matches = []
  for (const row of result.recentAcSubmissionList) {
    const slug = row?.titleSlug,
      at = Number(row?.timestamp) * 1000,
      id = Number(row?.id)
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !Number.isSafeInteger(at) ||
      !Object.hasOwn(visits, slug)
    )
      continue
    const e = {
      slug,
      title: String(row.title || slug).slice(0, 180),
      at,
      ok: true,
      key: slug + '@' + at + ':true',
      id: String(id),
    }
    if (events([row], true, now)[0]?.ok && verify(visits[slug], [e], day, zone, now))
      matches.push(e)
  }
  const newest = new Set()
  let left = 3
  for (const e of matches.sort((a, b) => b.at - a.at)) {
    if (newest.has(e.slug)) continue
    newest.add(e.slug)
    const old = previous.find((x) => x.key === e.key && x.id === e.id)
    if (old?.review) {
      e.review = old.review
      continue
    }
    if (left-- <= 0) break
    let detail
    try {
      detail = await read(details, { id: Number(e.id) })
    } catch {
      continue
    }
    checkAccount(detail, handle)
    const d = detail.submissionDetails
    if (
      Number(d?.statusCode) !== 10 ||
      Number(d.timestamp) * 1000 !== e.at ||
      d.question?.titleSlug !== e.slug ||
      typeof d.code !== 'string' ||
      !d.code.trim()
    )
      continue
    const language = short(d.lang?.name)
    // Only bounded measurements and an explanation travel to the dashboard.
    e.review = {
      ...analyse(d.code, language),
      language,
      runtime: short(d.runtimeDisplay),
      memory: short(d.memoryDisplay),
    }
  }
  return matches
}
export function mergeActivities(...groups) {
  const result = new Map()
  for (const group of groups)
    for (const event of group || []) {
      const old = result.get(event.key)
      result.set(event.key, {
        ...old,
        ...event,
        ...(old?.review && !event.review ? { review: old.review, id: old.id } : {}),
      })
    }
  return [...result.values()].sort((a, b) => b.at - a.at).slice(0, 20000)
}
export function observeReturn(win, doc, refresh) {
  const resume = () => {
    if (!doc.hidden) refresh()
  }
  const listeners = [
    [doc, 'visibilitychange'],
    [win, 'focus'],
    [win, 'pageshow'],
    [win, 'online'],
  ]
  for (const [obj, name] of listeners) obj.addEventListener(name, resume)
  return () => {
    for (const [obj, name] of listeners) obj.removeEventListener(name, resume)
  }
}
