import { extension, signedActivity, mergeActivities, observeReturn } from '../services/ownReview.js'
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
  const [setup, configure] = useState(() =>
    !data.feed && !saved?.handle && !read(base + '.skip') &&
    !['#space','#/space','#interview','#/interview'].includes(window.location.hash) &&
    !(offline && !window.location.hash && document.body.dataset.start==='space'))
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
  const [privateCheck, enablePrivate] = useState(
    () => extension && read(base + '.autoReview') === true,
  )
  const [reviewMessage, reviewStatus] = useState('')
  const checkingAt = useRef(0),
    queued = useRef(false),
    retry = useRef(0),
    opened = useRef(false)
  const accountRef = useRef(handle)
  accountRef.current = handle
  function autoReview(enabled) {
    enablePrivate(enabled)
    reviewStatus('')
    store(base + '.autoReview', enabled)
    nextSync.current = 0
    retry.current = 0
    if (enabled) checkingAt.current = 0
  }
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
    checkingAt.current = 0
    opened.current = false
    reviewStatus('')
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
  const todayVisits = Object.values(visits).filter((v) => v.day === day)
  const needsReview =
    privateCheck &&
    todayVisits.some(
      (v) =>
        verified[v.slug] &&
        !feed?.events?.find((e) => e.ok && e.slug === v.slug && e.at > v.started)?.review,
    )
  async function sync(force = false, returning = false) {
    if (!linked || document.hidden || setup) return
    if (locked.current) {
      if (returning && (opened.current || Date.now() - checkingAt.current > 1500))
        queued.current = true
      return
    }
    const time = Date.now()
    if (!force && !returning && time < nextSync.current) return
    if (!opened.current && time - checkingAt.current < 3000) {
      if (force) notify('Checked just now')
      return
    }
    locked.current = true
    checkingAt.current = time
    opened.current = false
    setSync(true)
    let incomplete = false
    try {
      const personal =
        privateCheck &&
        (retry.current === 0 ||
          returning ||
          force ||
          pending.length ||
          needsReview ||
          !feed?.counts)
      const privateResult = personal
        ? await signedActivity({ handle, visits, day, zone, previous: feed?.events }).catch(
            (error) => ({ error }),
          )
        : null
      const direct =
        privateResult?.totals && (privateResult.events?.length || privateResult.totals.total === 0)
      const result = direct
        ? {
            value: {
              ...feed,
              handle,
              counts: privateResult.totals,
              events: privateResult.events,
              checkedAt: Date.now(),
              savedOn: null,
              countsSaved: false,
              provider: 'LeetCode',
            },
          }
        : await (
            offline
              ? publicProfile(handle, feed, todayVisits.length > 0)
              : api('POST', '/leetcode/sync', { leetcodeUsername: handle })
          ).then(
            (value) => ({ value }),
            (error) => ({ error }),
          )
      if (accountRef.current !== handle) return
      const own = privateResult?.rows || []
      if (privateResult && needsReview && !pending.length) retry.current++
      if (privateResult)
        reviewStatus(
          privateResult.error?.message ||
            (own.length && !own.some((e) => e.review)
              ? 'Accepted submission found. Its source is unavailable.'
              : ''),
        )
      if (result.error && !own.length) throw result.error
      const updated = result.value || {
        ...feed,
        handle,
        checkedAt: Date.now(),
        countsSaved: true,
        provider: 'LeetCode',
      }
      if (keyFor(updated.handle) !== keyFor(handle))
        throw Error('The profile changed. Please reconnect.')
      const response = {
        ...updated,
        countsSaved: updated.countsSaved || updated.provider === 'Activity only',
        events: mergeActivities(feed?.events, updated.events, own),
      }
      const actualDay = dateKey(Date.now(), zone)
      const done = pending.filter((v) => verify(v, response.events, actualDay, zone))
      incomplete =
        pending.length > done.length ||
        (privateCheck && done.some((v) => !own.some((e) => e.slug === v.slug && e.review)))
      setFeed(response)
      setNow(Date.now())
      warning(
        result.error ? 'Public counts are delayed. Your signed-in activity has been checked.' : '',
      )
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
      if (!opened.current) {
        const delay = failed.current
          ? Math.min(300000, 15000 * 2 ** failed.current)
          : incomplete
            ? [10000, 25000, 45000][Math.min(2, retry.current++)]
            : 45000
        nextSync.current = Date.now() + delay
      }
      locked.current = false
      setSync(false)
      if (queued.current) {
        queued.current = false
        setTimeout(() => refreshRef.current(false, true), 300)
      }
    }
  }
  refreshRef.current = sync
  useEffect(() => {
    if (!linked || setup) return
    const stop = observeReturn(window, document, () => {
      setNow(Date.now())
      if (todayVisits.length || opened.current || Date.now() - (feed?.checkedAt || 0) > 300000)
        refreshRef.current(false, true)
    })
    const interval = setInterval(() => {
      if (
        watched ||
        (needsReview && retry.current < 3) ||
        Date.now() - (feed?.checkedAt || 0) > 900000
      )
        refreshRef.current()
    }, 2500)
    if (
      pending.length ||
      (needsReview && retry.current < 3) ||
      (privateCheck && !checkingAt.current) ||
      Date.now() - (feed?.checkedAt || 0) > 300000
    )
      refreshRef.current()
    return () => {
      clearInterval(interval)
      stop()
    }
  }, [
    linked,
    handle,
    setup,
    watched,
    pending.length,
    todayVisits.length,
    feed?.checkedAt,
    needsReview,
    privateCheck,
    day,
  ])
  function launch(q) {
    if (!linked) return
    const today = dateKey(Date.now(), zone)
    opened.current = true
    retry.current = 0
    nextSync.current = Date.now() + 15000
    if (visits[q.slug]?.day === today) return
    const starting = begin(null, q.slug, evidenceSet.events, today, Date.now())
    if (offline)
      track((v) => ({
        ...Object.fromEntries(Object.entries(v).filter(([, row]) => row.day === today)),
        [q.slug]: starting,
      }))
    else
      api('POST', '/leetcode/open', { slug: q.slug, leetcodeUsername: handle })
        .then((visit) => {
          if (accountRef.current !== handle) return
          track((v) => ({ ...v, [q.slug]: visit }))
          if (!document.hidden) nextSync.current = 0
        })
        .catch((e) => warning('Tracking did not start. Reopen the problem after reconnecting.'))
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
    extension,
    privateCheck,
    autoReview,
    reviewMessage,
    launch,
    ev: evidenceSet,
    noStorage,
  }
}
