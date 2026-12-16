import { useEffect, useMemo, useRef, useState } from 'react'
import {
  begin,
  dateKey,
  companyValid,
  evidence,
  handleOf,
  keyFor,
  makePlan,
  readStatus,
  verify,
} from '../utils/coach.js'
import { loadTopicIndex, storedIndex } from '../services/topicIndex.js'
import { publicProfile } from '../services/publicProfile.js'

function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}
function store(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function useCoach({ api, data, offline, go, fetchData, notify, handleError }) {
  const owner = offline ? 'personal' : String(data.user.id)
  const base = 'cp.practice.4.' + owner
  const [initial] = useState(() => {
    if (!offline) return null
    const embedded = document.getElementById('saved-practice')
    return embedded ? JSON.parse(embedded.textContent) : null
  })
  const [saved] = useState(() => (offline ? read(base) || initial : null))
  const [setup, configure] = useState(() => !data.feed && !saved?.handle && !read(base + '.skip'))
  const [feed, setFeed] = useState(data.feed || saved?.feed || null)
  const [target, setTarget] = useState(saved?.company || data.user.company || '')
  const [handle, name] = useState(data.feed?.handle || saved?.handle || '')
  const [history, loadHistory] = useState(() =>
    read(base + '.history.' + keyFor(data.feed?.handle || saved?.handle)),
  )
  const [visits, track] = useState(data.feed?.visits || saved?.visits || {})
  const [issue, warning] = useState(''),
    [syncing, setSync] = useState(false),
    [noStorage, warnStorage] = useState(false)
  const [now, setNow] = useState(Date.now)
  const [focus, select] = useState('')
  const [revision, replan] = useState(0)
  const refreshRef = useRef(null),
    locked = useRef(false),
    nextSync = useRef(0),
    failed = useRef(0)
  const zone = feed?.zone
  const day = dateKey(now, zone)
  const company = companyValid(target) ? target : ''
  const linked = !!handle
  const account = base + '.' + keyFor(handle)
  const [index, setIndex] = useState(storedIndex)
  useEffect(() => {
    if (!linked && !setup) return
    let mounted = true
    loadTopicIndex().then((value) => {
      if (mounted && value.length) setIndex(value)
    })
    return () => {
      mounted = false
    }
  }, [linked, setup])
  const evidenceSet = useMemo(
    () => evidence(feed, history, company, index),
    [feed, history, company, index],
  )
  const planKey = account + '.plan.' + day + '.' + company + '.' + focus
  const plan = useMemo(() => {
    const cached = read(planKey)
    const inUse = cached?.tasks?.some((t) => visits[t.slug]?.day === day)
    if (
      cached?.day === day &&
      cached.tasks?.length &&
      cached.imported === (history?.importedAt || 0) &&
      (inUse ||
        (cached.mapped === index.length && (!cached.waitingForHistory || !evidenceSet.solved.size)))
    )
      return cached
    const past = read(account + '.past') || {}
    const recent = Object.entries(past)
      .filter(([d]) => d < day)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 2)
      .map((x) => x[1])
    return {
      ...makePlan(evidenceSet, day, handle, focus, recent),
      imported: history?.importedAt || 0,
      mapped: index.length,
      waitingForHistory: !evidenceSet.solved.size,
    }
  }, [planKey, revision, history?.importedAt, linked, index.length, !!evidenceSet.solved.size])
  useEffect(() => {
    if (!linked) return
    if (!store(planKey, plan)) warnStorage(true)
    if (!focus) store(account + '.past', { ...read(account + '.past'), [day]: plan.topic })
  }, [planKey, linked, plan])
  useEffect(() => {
    if (offline && linked && !store(base, { feed, company, handle, visits })) warnStorage(true)
  }, [offline, feed, company, handle, visits])
  useEffect(() => {
    const timer = setInterval(
      () => {
        if (!document.hidden) setNow(Date.now())
      },
      Object.keys(visits).length ? 1000 : 15000,
    )
    return () => clearInterval(timer)
  }, [visits])
  const verified = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(visits)
          .map(([slug, v]) => [slug, verify(v, evidenceSet.events, day, zone)])
          .filter(([, v]) => !!v),
      ),
    [visits, feed, day, zone],
  )
  const pending = Object.values(visits).filter((v) => v.day === day && !verified[v.slug])
  const watched = pending.some((v) => now - v.started < 2 * 3600000)
  function back() {
    store(base + '.skip', true)
    configure(false)
    warning('')
  }
  function settings() {
    configure(true)
    warning('')
  }
  function updateTarget(value) {
    setTarget(value)
  }
  useEffect(() => {
    if (companyValid(data.user.company)) setTarget(data.user.company)
  }, [data.user.company])
  async function setCompany(value) {
    if (!companyValid(value)) return
    await api('PUT', '/users/profile', { ...data.user, company: value })
    updateTarget(value)
    await fetchData()
    select('')
  }
  function apply(next, companyName, username, file) {
    name(username)
    setFeed(next)
    track(offline && keyFor(username) === keyFor(handle) ? visits : next?.visits || {})
    updateTarget(companyName)
    loadHistory(file || read(base + '.history.' + keyFor(username)))
    select('')
    setNow(Date.now())
    configure(false)
    replan((x) => x + 1)
    warning('')
    go('dashboard')
    nextSync.current = Date.now() + 25000
    failed.current = 0
  }
  async function connect(user, choice, file) {
    if (locked.current) return
    locked.current = true
    setSync(true)
    warning('')
    try {
      const handle = handleOf(user || file?.handle || '')
      if (!companyValid(choice)) throw Error('Select a company to tailor your plan.')
      if (file && keyFor(file.handle) !== keyFor(handle))
        throw Error('The file username does not match the profile.')
      if (file && !store(base + '.history.' + keyFor(handle), file)) warnStorage(true)
      if (offline) {
        const current =
          keyFor(feed?.handle) === keyFor(handle)
            ? feed
            : keyFor(initial?.handle) === keyFor(handle)
              ? initial.feed
              : null
        // Open the plan immediately. A failed network request must not trap the learner in setup.
        await api('PUT', '/users/profile', { ...data.user, company: choice })
        await fetchData()
        apply(current, choice, handle, file)
        nextSync.current = 0
        return
      }
      const next = await api('POST', '/leetcode/analyze', {
        leetcodeUsername: handle,
        company: choice,
      })
      await fetchData()
      apply(next, choice, handle, file)
    } catch (e) {
      if (e.status === 401) handleError(e)
      else warning(e.message)
    } finally {
      locked.current = false
      setSync(false)
    }
  }
  function importFile(file) {
    if (keyFor(handle) !== keyFor(file.handle)) throw Error('Use a file for the linked username.')
    if (!store(base + '.history.' + keyFor(handle), file)) warnStorage(true)
    loadHistory(file)
    select('')
    replan((x) => x + 1)
    notify('History added to this browser')
  }
  async function sync(force = false) {
    if (
      !linked ||
      locked.current ||
      document.hidden ||
      setup ||
      (!force && Date.now() < nextSync.current)
    )
      return
    if (force && feed && Date.now() - feed.checkedAt < 20000) {
      notify('Checked recently. Automatic checks will continue.')
      return
    }
    locked.current = true
    setSync(true)
    try {
      const response = offline
        ? await publicProfile(handle, feed, pending.length > 0)
        : await api('POST', '/leetcode/sync', { leetcodeUsername: handle })
      if (keyFor(response.handle) !== keyFor(handle))
        throw Error('The profile changed. Please reconnect.')
      const done = pending.filter((v) => verify(v, response.events, day, zone))
      setFeed(response)
      setNow(Date.now())
      warning('')
      failed.current = 0
      if (!offline) track((old) => ({ ...old, ...response.visits }))
      if (done.length)
        notify(
          done.length === 1
            ? 'Accepted submission verified'
            : done.length + ' acceptances verified',
        )
      else if (force) notify('Public history refreshed')
    } catch (e) {
      failed.current++
      if (e.status === 401) handleError(e)
      else warning(e.message)
    } finally {
      nextSync.current = Date.now() + Math.min(300000, 45000 * 2 ** failed.current)
      locked.current = false
      setSync(false)
    }
  }
  refreshRef.current = sync
  useEffect(() => {
    if (!linked || setup) return
    const returned = () => {
      setNow(Date.now())
      if (!document.hidden && (pending.length || Date.now() - (feed?.checkedAt || 0) > 300000))
        refreshRef.current()
    }
    document.addEventListener('visibilitychange', returned)
    window.addEventListener('focus', returned)
    const interval = setInterval(() => {
      if (watched || Date.now() - (feed?.checkedAt || 0) > 900000) refreshRef.current()
    }, 10000)
    if (pending.length || Date.now() - (feed?.checkedAt || 0) > 300000) refreshRef.current()
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', returned)
      window.removeEventListener('focus', returned)
    }
  }, [linked, handle, setup, watched, pending.length, feed?.checkedAt])
  function launch(q) {
    if (!linked) return
    const today = dateKey(Date.now(), zone)
    if (visits[q.slug]?.day === today) return
    const starting = begin(null, q.slug, evidenceSet.events, today, Date.now())
    if (offline)
      track((v) => ({
        ...Object.fromEntries(Object.entries(v).filter(([, row]) => row.day === today)),
        [q.slug]: starting,
      }))
    else
      api('POST', '/leetcode/open', { slug: q.slug, leetcodeUsername: handle })
        .then((visit) => track((v) => ({ ...v, [q.slug]: visit })))
        .catch((e) => warning('Tracking did not start. Reopen the problem after reconnecting.'))
    nextSync.current = Date.now() + 22000
  }
  return {
    setup,
    settings,
    back,
    feed,
    handle,
    history,
    linked,
    target: company,
    connect,
    setCompany,
    importFile,
    issue,
    warning,
    sync,
    syncing,
    now,
    day,
    plan,
    focus,
    select,
    verified,
    visits,
    pending,
    watched,
    launch,
    ev: evidenceSet,
    noStorage,
  }
}
