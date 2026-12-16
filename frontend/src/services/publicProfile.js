// Public data only. Never send account tokens, cookies, filenames or the target company.
const alfa = 'https://alfa-leetcode-api.onrender.com/'
const stats = 'https://leetcode-api-faisalshohag.vercel.app/'
// Some in-app browsers support AbortController but not AbortSignal.timeout.
async function request(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    })
    if (!res.ok) return { status: res.status }
    return { status: res.status, data: await res.json() }
  } catch (error) {
    return { status: controller.signal.aborted ? 'timeout' : 'unreachable' }
  } finally {
    clearTimeout(timer)
  }
}
export async function read(url) {
  return (await request(url)).data ?? null
}
export function counts(obj) {
  if (!obj || obj.error || obj.errors?.length) return null
  const sizes = [
    obj.totalSolved ?? obj.solvedProblem,
    obj.easySolved,
    obj.mediumSolved,
    obj.hardSolved,
  ]
  if (sizes.some((x) => x == null || x === '' || !Number.isInteger(+x) || +x < 0)) return null
  const [total, easy, medium, hard] = sizes.map(Number)
  return total === easy + medium + hard ? { total, easy, medium, hard } : null
}
export function events(obj, acOnly = false, now = Date.now()) {
  const rows =
    [
      obj,
      obj?.recentSubmissions,
      obj?.submission,
      obj?.submissions,
      obj?.acSubmission,
      obj?.recentAcSubmissionList,
    ].find(Array.isArray) || []
  return rows.flatMap((row) => {
    if (
      row?.isPending ||
      (row?.statusCode != null && Number(row.statusCode) !== 10 && !row?.statusDisplay)
    )
      return []
    const slug = row?.titleSlug
    if (!/^[a-z0-9-]{1,180}$/.test(slug || '')) return []
    let at = Number(row.timestamp)
    if (at < 1e11) at *= 1000
    if (!Number.isSafeInteger(at) || at < 1e12 || at > now) return []
    const status = String(row.statusDisplay || '')
      .trim()
      .toLowerCase()
    const ok =
      (row.statusCode == null || Number(row.statusCode) === 10) &&
      (['accepted', 'ac'].includes(status) ||
        (acOnly &&
          !status &&
          (row.status == null ||
            ['10', 'ac', 'accepted'].includes(String(row.status).toLowerCase()))))
    if (
      !ok &&
      ![
        'wrong answer',
        'time limit exceeded',
        'runtime error',
        'memory limit exceeded',
        'compile error',
        'output limit exceeded',
      ].includes(status)
    )
      return []
    const id = String(row.id ?? row.submissionId ?? '')
    return [
      {
        slug,
        title: String(row.title || slug).slice(0, 180),
        at,
        ok,
        ...(/^[0-9]{1,16}$/.test(id) ? { id } : {}),
        key: slug + '@' + at + ':' + ok,
      },
    ]
  })
}
function parseSkills(obj) {
  const tags = {}
  function walk(node) {
    if (!node || typeof node !== 'object') return
    if (node.tagName && Number.isInteger(node.problemsSolved) && node.problemsSolved >= 0)
      tags[node.tagName] = node.problemsSolved
    else Object.values(node).forEach(walk)
  }
  walk(obj)
  return tags
}
function compatible(body, handle) {
  if (
    !body ||
    body.error ||
    body.errors?.length ||
    (body.message && !body.totalSolved && !body.solvedProblem && !body.submission)
  )
    return null
  const owner = body.username || body.user_name
  return !owner || String(owner).toLowerCase() === handle.toLowerCase() ? body : null
}
export async function publicProfile(handle, old, watching = false) {
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(handle)) throw Error('Enter a valid public username.')
  if (old?.handle && old.handle.toLowerCase() !== handle.toLowerCase()) old = null
  const full = !old?.checkedAt || !old?.counts
  const checkSkills = full || Date.now() - (old?.skillsCheckedAt || 0) > 86400000
  const root = alfa + handle
  const summaryRequest = request(stats + handle)
  const acRequest = full || watching ? request(root + '/acSubmission') : null
  const skillRequest = checkSkills ? request(root + '/skill') : null
  const summaryResult = await summaryRequest
  const summary = compatible(summaryResult.data, handle)
  const primary = counts(summary)
  const recent = events(summary)
  const [fallback, ac, skillsResult] = await Promise.all([
    primary ? null : request(root + '/solved'),
    acRequest || (!recent.length ? request(root + '/acSubmission') : null),
    skillRequest,
  ])
  const secondary = counts(compatible(fallback?.data, handle))
  const accepted = events(compatible(ac?.data, handle), true)
  const current = primary || secondary
  const skills = parseSkills(compatible(skillsResult?.data, handle))
  const records = [...recent, ...accepted]
  const sources = [summaryResult, fallback, ac, skillsResult].filter(Boolean)
  if (!current && !records.length) {
    if (sources.some((s) => s.status === 429))
      throw Error('The public service is busy. Automatic checks will retry shortly.')
    if (sources.every((s) => s.status === 'unreachable' || s.status === 'timeout')) {
      throw Error(
        'Live sync is unavailable. Open the downloaded HTML in Chrome or Edge with internet access. CodePath will retry automatically.',
      )
    }
    throw Error('No public activity was available. Check the profile link or try again later.')
  }
  if (old?.events?.length && !records.length && current?.total > 0)
    throw Error('Submission history is temporarily unavailable. Keeping the last successful check.')
  const merged = new Map()
  for (const row of [...(old?.events || []), ...records]) merged.set(row.key, row)
  const providers = []
  if (primary || recent.length) providers.push('LeetCode Stats')
  if (secondary || accepted.length || Object.keys(skills).length) providers.push('Alfa')
  return {
    handle,
    counts: current || old?.counts || null,
    countsSaved: !current,
    events: [...merged.values()].sort((a, b) => b.at - a.at).slice(0, 20000),
    zone: old?.zone,
    skillsCheckedAt: checkSkills ? Date.now() : old?.skillsCheckedAt || 0,
    skills: { ...(old?.skills || {}), ...skills },
    provider: providers.join(' + '),
    checkedAt: Date.now(),
    visits: old?.visits || {},
    archived: old?.archived || [],
  }
}
