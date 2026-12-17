import { ThemeSwitch } from '../components/Appearance'
import { SubmissionReview, localTime } from '../components/SubmissionReview.jsx'
import React, { useRef, useState } from 'react'
import {
  CodeXml,
  ExternalLink,
  Clock3,
  ArrowRight,
  Check,
  CheckCircle2,
  Bookmark,
  Shuffle,
  Search,
  RefreshCw,
  CloudOff,
  Upload,
  Building2,
  Flag,
  Target,
  History,
  ChartNoAxesColumn,
  Pencil,
  ChevronRight,
  Plus,
  RotateCcw,
  GraduationCap,
  CalendarDays,
} from 'lucide-react'
import Ridge from '../components/Ridge'
import SearchLab from '../components/SearchLab'
import { Brand } from '../components/Desk'
import {
  companySet,
  companyValid,
  directory,
  names,
  topics,
  sourceDate,
  readStatus,
  prompts,
  URLof,
  dateKey,
  problems,
  bySlug,
} from '../utils/coach.js'
import { nice, formatTime } from '../utils/study.js'

function CompanyPicker({ value, onChange, required = false }) {
  return (
    <select
      aria-label="Dream company"
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Choose your company
      </option>
      {names.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  )
}
function Importer({ coach, onLoad, user, inline = false }) {
  const [msg, say] = useState(''),
    ref = useRef(null)
  async function file(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 16e6) throw Error('Choose a problem-status file under 16 MB.')
      const approved = readStatus(JSON.parse(await f.text()), user)
      onLoad(approved)
      say('Loaded ' + approved.solved.length + ' solves from ' + approved.handle + '.')
    } catch (err) {
      say(err instanceof SyntaxError ? 'Expected a JSON file with problem statuses.' : err.message)
    }
  }
  return (
    <details className={'importHistory ' + (inline ? 'inForm' : '')}>
      <summary>
        {inline ? 'Add older solves from a file (optional)' : 'Add your full problem history'}
      </summary>
      <div className="stack">
        <small>
          Older solves can be missing from public activity. If available, open{' '}
          <a href="https://leetcode.com/api/problems/all/" rel="noreferrer" target="_blank">
            your problem statuses
          </a>{' '}
          while signed into LeetCode. Save the JSON and select it here. The file stays in your
          browser.
        </small>
        <input hidden ref={ref} type="file" accept=".json,application/json" onChange={file} />
        <button className="soft" type="button" onClick={() => ref.current.click()}>
          <Upload />
          Select JSON file
        </button>
        {msg && <small role="status">{msg}</small>}
      </div>
    </details>
  )
}
export function Onboard({ coach: c, offline, logout, go }) {
  const [user, setUser] = useState(c.handle),
    [company, setCompany] = useState(c.target),
    [file, setFile] = useState(null)
  return (
    <div className="tw-mx-auto tw-flex tw-min-h-dvh tw-max-w-[1240px] tw-flex-col tw-px-5 sm:tw-px-10">
      <div className="tw-flex tw-min-h-20 tw-items-center tw-justify-between">
        <Brand />
        <div className="row">
          <ThemeSwitch />
          {!offline && <button onClick={logout}>Sign out</button>}
        </div>
      </div>
      <div className="tw-grid tw-flex-1 tw-items-center tw-gap-6 tw-pb-10 lg:tw-grid-cols-[1.12fr_1fr] lg:tw-gap-12">
        <section className="nightPanel tw-flex tw-min-h-48 tw-flex-col tw-justify-end tw-p-7 lg:tw-min-h-[590px] lg:tw-p-12">
          <div className="tw-text-xs tw-font-bold tw-uppercase tw-tracking-[.14em] tw-text-highlight">
            Daily practice
          </div>
          <h1 className="tw-mt-4 tw-max-w-md tw-text-4xl tw-font-bold lg:tw-text-6xl">
            What should you solve next?
          </h1>
          <p className="tw-mt-4 tw-max-w-sm">
            Revisit problems you’ve solved and try a new challenge based on your target company.
          </p>
        </section>
        <form
          className="panel stack linkForm motion-safe:tw-animate-enter"
          onSubmit={(e) => {
            e.preventDefault()
            c.connect(user, company, file)
          }}
        >
          <div>
            <h2>{c.linked ? 'Update your plan' : 'Build my study plan'}</h2>
            <p>Start with your public LeetCode profile.</p>
          </div>
          <label>
            LeetCode username
            <div className="username">
              <CodeXml size={19} />
              <input
                autoComplete="off"
                spellCheck="false"
                value={user}
                onChange={(e) => {
                  setUser(e.target.value)
                  setFile(null)
                  c.warning('')
                }}
                required
                maxLength={100}
                placeholder="Username or profile link"
              />
            </div>
          </label>
          <label>
            Dream company
            <CompanyPicker value={company} required onChange={setCompany} />
          </label>
          <Importer
            inline
            user={user}
            coach={c}
            onLoad={(snapshot) => {
              setFile(snapshot)
              setUser(snapshot.handle)
              c.warning('')
            }}
          />
          {c.issue && (
            <p role="alert" className="warn">
              {c.issue}
            </p>
          )}
          <button className="primary" disabled={c.syncing}>
            {c.syncing ? (
              <>
                <RefreshCw className="spin" />
                Reading public activity…
              </>
            ) : (
              <>
                <ChartNoAxesColumn />
                Analyse my profile
              </>
            )}
          </button>
          <small>
            We send your public username to LeetCode Stats and Alfa. Public activity can be delayed.{' '}
            {c.extension && 'Optional Auto-review uses your existing LeetCode sign-in.'}
          </small>
          <button
            className="bypass"
            type="button"
            disabled={c.syncing}
            onClick={() => {
              c.back()
            }}
          >
            Back to my workspace
          </button>
          {!c.linked && (
            <div className="between wraprow">
              <button
                className="soft"
                type="button"
                disabled={c.syncing}
                onClick={() => {
                  c.back()
                  go('space')
                }}
              >
                Code Space
              </button>
              <button
                className="soft"
                type="button"
                disabled={c.syncing}
                onClick={() => {
                  c.back()
                  go('interview')
                }}
              >
                Mock interviews
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
function SyncStatus({ coach: c, profile = false }) {
  const [expanded, expand] = useState(false)
  const last = c.feed?.checkedAt
  const saved = !!c.feed?.savedOn
  const stale = !!c.issue || saved || c.feed?.countsSaved
  const label = c.syncing
    ? 'Syncing'
    : saved
      ? 'Saved ' + nice(c.feed.savedOn, { day: 'numeric', month: 'short' })
      : last
        ? (c.issue ? 'Last sync ' : 'Synced ') +
          new Date(last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : c.history
          ? 'Imported history'
          : 'Awaiting sync'
  return (
    <>
      <div className={'statusBar' + (profile ? ' profileHead' : '')}>
        {profile ? (
          <div className="identity">
            <span className="profileMark">{c.handle[0].toUpperCase()}</span>
            <div>
              <h1>{c.handle}</h1>
              <small>LeetCode {c.target ? ' · ' + c.target + ' prep' : ''}</small>
            </div>
          </div>
        ) : (
          <span className="dateStamp">
            <CalendarDays size={16} />
            {nice(c.day, { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
        )}
        <div className="syncTools">
          <button
            className={'syncInfo ' + (stale ? 'isStale' : '')}
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
            title="Sync details"
          >
            {stale ? <CloudOff /> : <i />}
            {label}
            <ChevronRight size={12} />
          </button>
          <button
            className="syncButton"
            aria-label="Refresh"
            title="Refresh profile"
            disabled={c.syncing}
            onClick={() => c.sync(true)}
          >
            <RefreshCw className={c.syncing ? 'spin' : ''} />
          </button>
          {profile && (
            <button className="soft editProfile" aria-label="Edit profile" onClick={c.settings}>
              <Pencil />
              <span>Edit profile</span>
            </button>
          )}
        </div>
      </div>
      {expanded && (
        <div className="watch">
          <History size={17} />
          <span>
            {c.issue ||
              (saved
                ? 'Showing public results saved on ' +
                  nice(c.feed.savedOn, { day: 'numeric', month: 'long', year: 'numeric' }) +
                  '.'
                : 'CodePath checks public activity when you return to the app.')}{' '}
            {stale
              ? 'Verification resumes when live activity is available.'
              : 'Public results can be delayed.'}
          </span>
        </div>
      )}
      {!c.feed && !c.history && (
        <div className="watch">
          <Clock3 size={17} />
          <span>
            Starting with the {c.target} shortlist. Your personal reviews will appear when your
            public history loads.{' '}
            <a target="_blank" rel="noreferrer" href={'https://leetcode.com/u/' + c.handle + '/'}>
              Check profile
            </a>{' '}
            or{' '}
            <button className="link" onClick={c.settings}>
              edit username
            </button>
            .
          </span>
        </div>
      )}
      {c.noStorage && (
        <p className="warn">
          Browser storage is unavailable. Keep this page open to retain your plan.
        </p>
      )}
      {c.pending.length > 0 && (
        <div className="watch">
          <Clock3 size={17} />
          <span>
            {c.pending.length} awaiting acceptance.{' '}
            {c.syncing
              ? 'Checking your submissions now.'
              : c.issue
                ? 'Live check delayed. Retrying automatically.'
                : 'CodePath checks again when you return.'}{' '}
            Only new acceptances today count.
          </span>
        </div>
      )}
    </>
  )
}
const elapsed = (s) =>
  s < 3600 ? formatTime(s) : Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm'
function Question({ q, coach: c, plan = false, pinned, onPin }) {
  const done = c.verified[q.slug],
    v = c.visits[q.slug],
    pending = v?.day === c.day && !done
  const known = c.ev.solved.has(q.slug),
    unseen = c.ev.unsolved.has(q.slug)
  const lastTry =
    pending &&
    c.ev.events.find((e) => e.slug === q.slug && !e.ok && e.at > v.started && e.at <= c.now)
  const company = c.ev.reported.some((p) => p.slug === q.slug)
  const type = plan ? q.type : known ? 'review' : unseen ? 'unsolved' : 'candidate'
  const label = done
    ? type === 'review'
      ? 'Reviewed today'
      : 'Solved today'
    : type === 'review'
      ? 'Review'
      : type === 'unsolved'
        ? 'Unsolved in import'
        : 'Not seen in history'
  const open = () => c.launch(q)
  return (
    <div className="lcRow">
      {onPin ? (
        <button
          type="button"
          aria-label={(pinned ? 'Unsave ' : 'Save ') + q.title}
          title={pinned ? 'Remove from saved' : 'Save for later'}
          aria-pressed={pinned}
          onClick={onPin}
          className="icon tw-shrink-0 aria-pressed:tw-text-highlight"
        >
          <Bookmark fill={pinned ? 'currentColor' : 'none'} />
        </button>
      ) : (
        <span
          className={
            'qIcon ' + (done ? 'green' : pending ? 'amber' : type === 'review' ? 'again' : 'newQ')
          }
        >
          {done ? <Check /> : pending ? <Clock3 /> : type === 'review' ? <RotateCcw /> : <Plus />}
        </span>
      )}
      <div className="copy">
        <a
          href={URLof(q)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={open}
          onAuxClick={(e) => {
            if (e.button === 1) open()
          }}
        >
          {q.title}
        </a>
        <small>
          {c.linked ? label + ' · ' : ''}
          {q.topic}
          {q.inferred ? ' (from title)' : ''}
          {company && plan ? ' · ' + c.target : ''}
          {q.difficulty && (
            <>
              {' '}
              · <strong className={'diff ' + q.difficulty}>{q.difficulty}</strong>
            </>
          )}
        </small>
        {done ? (
          <small>Accepted at {localTime(done.at, c.feed?.zone)}</small>
        ) : lastTry ? (
          <small className="reviewHint">
            Attempt at {localTime(lastTry.at, c.feed?.zone)} was not accepted.
          </small>
        ) : null}
      </div>
      <div className="qActions">
        {done ? (
          <span className="ok row">
            <CheckCircle2 size={16} />
            Accepted · {elapsed(done.seconds)}
          </span>
        ) : pending ? (
          <span className="waiting">
            <Clock3 size={14} />
            {elapsed(Math.max(0, Math.floor((c.now - v.started) / 1000)))}
          </span>
        ) : null}
        <a
          className={'goLC ' + (done ? 'isDone' : '')}
          target="_blank"
          rel="noopener noreferrer"
          href={URLof(q)}
          aria-label={'Open ' + q.title + ' on LeetCode'}
          onClick={open}
          onAuxClick={(e) => {
            if (e.button === 1) open()
          }}
        >
          <span>{done || pending ? 'Reopen' : 'Solve'}</span>
          <ExternalLink size={15} />
        </a>
      </div>
    </div>
  )
}
function TopicsPanel({ coach: c, go, full = false }) {
  const [order, sort] = useState('Most solved')
  const visible = c.ev.rows.filter((r) => r.missed || r.companyHits || r.coverage)
  const byCount = [...visible].sort((a, b) => b.coverage - a.coverage)
  const focus = full ? (order === 'Most solved' ? byCount : visible) : visible.slice(0, 4)
  return (
    <section className={'panel skills ' + (full ? 'allTopics' : 'shortTopics')}>
      <div className="between wraprow">
        <h2>{full ? 'Practice by topic' : 'Where to focus'}</h2>
        {full ? (
          <select aria-label="Sort topics" value={order} onChange={(e) => sort(e.target.value)}>
            <option>Most solved</option>
            <option>Priority</option>
          </select>
        ) : (
          <button className="link" onClick={() => go('leetcode')}>
            See all <ChevronRight />
          </button>
        )}
      </div>
      {full && <p>Choose a topic to practise it today.</p>}
      {focus.map((r) => (
        <button
          key={r.topic}
          className="topicLine"
          onClick={() => {
            c.select(r.topic)
            go('dashboard')
          }}
          title={r.reason}
        >
          <strong>{r.topic}</strong>
          <i>
            <b style={{ width: 100 * r.share + '%' }} />
          </i>
          <span>{r.coverage}</span>
          {(!full || order === 'Priority') && <small>{r.reason}</small>}
        </button>
      ))}
      {full && (
        <small className="help">
          Bars compare known solves with your most practised topic. Skill tags can overlap.
        </small>
      )}
    </section>
  )
}
function MatchPanel({ coach: c, go }) {
  const count = c.ev.reported.filter((q) => c.ev.solved.has(q.slug)).length
  return (
    <section className="panel match">
      <div className="row">
        <span className="tile amber">
          <Building2 />
        </span>
        <div>
          <h2>{c.target} prep</h2>
          <small>Community interview reports</small>
        </div>
      </div>
      <progress max={c.ev.reported.length || 1} value={count} />
      <div className="between">
        <small>
          {count} of {c.ev.reported.length} known solved
        </small>
        <button className="link" onClick={() => go('companies')}>
          View questions
        </button>
      </div>
    </section>
  )
}
function CountBar({ coach: c }) {
  const counts = c.feed?.counts || c.history?.counts
  return (
    <div className="panel countGrid">
      {[
        ['Total solved', counts?.total],
        ['Easy', counts?.easy],
        ['Medium', counts?.medium],
        ['Hard', counts?.hard],
      ].map(([name, n]) => (
        <div key={name}>
          <small>
            <i className={'dot ' + name} />
            {name}
          </small>
          <strong>{n ?? '—'}</strong>
        </div>
      ))}
    </div>
  )
}
export function CoachHome({ coach: c, go, openSpace, explore }) {
  const { plan } = c,
    review = plan.tasks.filter((t) => t.type === 'review'),
    related = review.filter((q) => q.topic === plan.topic).length
  const count = plan.tasks.filter((q) => c.verified[q.slug]).length
  return (
    <div className="stack coach practicePage">
      <SyncStatus coach={c} />
      <section className="tw-flex tw-flex-wrap tw-items-center tw-justify-between tw-gap-4">
        <div className="tw-max-w-2xl">
          <div className="kicker">Today's focus</div>
          <h1>{plan.topic}</h1>
          <p>{prompts[plan.topic]}</p>
        </div>
        <div className="tw-min-w-36 tw-text-sm tw-font-semibold">
          {count} of {plan.tasks.length} verified
          <progress
            className="tw-mt-2 tw-block tw-w-full"
            max={plan.tasks.length || 1}
            value={count}
          />
        </div>
      </section>
      <CountBar coach={c} />
      <div className="coachGrid">
        <div className="stack">
          <section className="panel todayList">
            <div className="between wraprow">
              <h2>Today's set</h2>
              <select
                aria-label="Choose practice topic"
                value={c.focus}
                onChange={(e) => c.select(e.target.value)}
              >
                <option value="">Recommended topic</option>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <p>
              {review.length === 3 && related === 3
                ? plan.tasks.length === 4
                  ? '3 reviews and 1 related challenge.'
                  : '3 reviews for today.'
                : c.focus
                  ? 'You chose ' + plan.topic + '.'
                  : plan.reason}{' '}
              {review.length < 3
                ? 'Only ' +
                  review.length +
                  ' previous solves found. Extra challenges fill the open slots.'
                : related < 3
                  ? 'Includes earlier solves from other topics to complete your review.'
                  : ''}
            </p>
            {plan.tasks.map((q) => (
              <Question key={q.slug} q={q} coach={c} plan />
            ))}
            {!plan.tasks.some((q) => q.type !== 'review') && (
              <small>
                All catalogued problems for this topic are already in your history. Pick another
                topic to try a new one.
              </small>
            )}
            <div className="note">
              <Clock3 size={17} />
              <small>
                {count === plan.tasks.length
                  ? 'All questions verified for today. Try a company question or return tomorrow for a fresh set.'
                  : 'Submit on LeetCode, then return here for automatic verification.'}
              </small>
            </div>
          </section>
          <SearchLab explore={explore} />
          <SubmissionReview coach={c} openSpace={openSpace} />
          <section className="panel more">
            <h2>History coverage</h2>
            <p>
              {c.ev.solved.size} distinct solved problems identified.{' '}
              {c.history
                ? 'Your imported problem statuses are included.'
                : 'Recent activity may omit older solves. Add your history to distinguish unsolved problems from missing records.'}
            </p>
            <Importer coach={c} onLoad={c.importFile} user={c.handle} />
          </section>
        </div>
        <div className="stack">
          <MatchPanel coach={c} go={go} />
          <TopicsPanel coach={c} go={go} />
        </div>
      </div>
    </div>
  )
}
export function Company({ coach: c, go, data, notify }) {
  const pinKey = 'cp.company.saved.' + (data.user.id || 'personal')
  const [pins, setPins] = useState(() => {
    try {
      const values = JSON.parse(localStorage.getItem(pinKey) || '[]')
      return new Set(Array.isArray(values) ? values : [])
    } catch {
      return new Set()
    }
  })
  const [topic, setTopic] = useState('')
  const [savedOnly, showSaved] = useState(false)
  const [sort, order] = useState('recommended')
  const [pick, selectPick] = useState('')
  function pin(slug) {
    const next = new Set(pins)
    if (next.has(slug)) next.delete(slug)
    else next.add(slug)
    setPins(next)
    try {
      localStorage.setItem(pinKey, JSON.stringify([...next]))
    } catch {
      notify('Saved questions will last until you leave this page.')
    }
  }
  function reset() {
    choose('')
    find('')
    setTopic('')
    setFilter('All')
    showSaved(false)
    order('recommended')
    selectPick('')
  }
  const [filter, setFilter] = useState('All'),
    [search, find] = useState(''),
    [level, choose] = useState('')
  const [choice, change] = useState(c.target || 'Zoho'),
    [saving, wait] = useState(false)
  const name = choice,
    base = companySet(name)
  const complete = base.filter((q) => c.ev.solved.has(q.slug)).length
  const hit = (q) => c.ev.solved.has(q.slug)
  const row = (q) => c.ev.rows.find((r) => r.topic === q.topic)
  const topicNames = [...new Set(base.map((q) => q.topic))].sort()
  const rank = { Easy: 1, Medium: 2, Hard: 3 }
  const filtered = base
    .filter((q) => (!topic || q.topic === topic) && (!savedOnly || pins.has(q.slug)))
    .filter(
      (q) =>
        filter === 'All' ||
        (filter === 'Review'
          ? hit(q)
          : filter === 'Unsolved in import'
            ? c.ev.unsolved.has(q.slug)
            : !hit(q)),
    )
    .filter((q) =>
      (q.title + ' ' + q.topic + ' ' + q.id).toLowerCase().includes(search.trim().toLowerCase()),
    )
  const matched = filtered
    .filter((q) => !level || q.difficulty === level)
    .sort((a, b) => {
      if (sort === 'difficulty') return (rank[a.difficulty] || 4) - (rank[b.difficulty] || 4)
      if (sort === 'title') return a.title.localeCompare(b.title)
      return (
        Number(hit(a)) - Number(hit(b)) ||
        Number(row(b)?.missed > 0) - Number(row(a)?.missed > 0) ||
        (row(a)?.coverage || 0) - (row(b)?.coverage || 0)
      )
    })
  const picked = matched.find((q) => q.slug === pick)
  function shuffle() {
    const pool = matched.length > 1 ? matched.filter((q) => q.slug !== pick) : matched
    selectPick(pool[Math.floor(Math.random() * pool.length)]?.slug || '')
  }
  const renderQuestion = (q) => (
    <Question key={q.slug} q={q} coach={c} pinned={pins.has(q.slug)} onPin={() => pin(q.slug)} />
  )
  async function update(value) {
    wait(true)
    try {
      await c.setCompany(value)
      change(value)
      reset()
      c.warning('')
    } catch (e) {
      c.warning(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack coach">
      <div className="between wraprow">
        <div>
          <h1>Company practice</h1>
          <p className="tw-mt-1 tw-text-sm">
            Questions from community interview reports. Save any you want to revisit.
          </p>
        </div>
        <div className="row">
          <Building2 size={18} />
          <CompanyPicker
            value={name}
            onChange={(v) => {
              if (!saving) update(v)
            }}
          />
        </div>
      </div>
      {!c.linked && c.issue && <p className="warn">{c.issue}</p>}
      {c.linked && <SyncStatus coach={c} />}
      <section className="panel todayList companyList">
        <div className="between wraprow tw-mb-5">
          <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-3">
            <h2 className="!tw-text-xl">{name} shortlist</h2>
            <small aria-live="polite">
              {matched.length} of {base.length} questions
              {c.linked ? ' · ' + complete + ' solved' : ''}
            </small>
          </div>
          <button className="primary" onClick={shuffle} disabled={!matched.length}>
            <Shuffle />
            Pick a question
          </button>
        </div>
        <div
          className="companyFilters tw-mb-4 tw-flex tw-flex-wrap tw-items-center tw-gap-2"
          aria-label="Difficulty filters"
          role="group"
        >
          {['', 'Easy', 'Medium', 'Hard'].map((d) => (
            <button
              key={d}
              aria-pressed={level === d}
              onClick={() => choose(d)}
              className="tw-min-h-9 tw-rounded-lg tw-border tw-border-solid tw-border-edge tw-px-3 tw-text-[13px] tw-text-muted hover:tw-bg-raised aria-pressed:tw-border-transparent aria-pressed:tw-bg-text aria-pressed:tw-text-ground"
            >
              {d && (
                <span
                  style={{ background: 'var(--' + d.toLowerCase() + ')' }}
                  className="tw-h-1.5 tw-w-1.5 tw-rounded-full"
                />
              )}
              {d || 'All'}{' '}
              <span className="tw-tabular-nums tw-opacity-80">
                {filtered.filter((q) => !d || q.difficulty === d).length}
              </span>
            </button>
          ))}
          <button
            className="soft !tw-min-h-9 !tw-px-3 !tw-py-1 !tw-text-[13px] sm:tw-ml-auto aria-pressed:!tw-bg-tint aria-pressed:tw-text-highlight"
            aria-pressed={savedOnly}
            onClick={() => showSaved(!savedOnly)}
          >
            <Bookmark fill={savedOnly ? 'currentColor' : 'none'} /> Saved{' '}
            {base.filter((q) => pins.has(q.slug)).length}
          </button>
        </div>
        <div className="row lcFilters">
          <div className="tw-relative tw-min-w-0 tw-flex-[1_1_220px]">
            <Search
              size={16}
              className="tw-absolute tw-left-3 tw-top-1/2 -tw-translate-y-1/2 tw-text-muted"
            />
            <input
              type="search"
              className="!tw-pl-9"
              aria-label="Search company questions"
              placeholder="Search by title, topic or number"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">All topics</option>
            {topicNames.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select aria-label="Sort questions" value={sort} onChange={(e) => order(e.target.value)}>
            <option value="recommended">Recommended</option>
            <option value="difficulty">Easy first</option>
            <option value="title">Title A–Z</option>
          </select>
          {c.linked && (
            <select
              aria-label="Progress"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>All</option>
              <option>Review</option>
              <option>Not known solved</option>
              {c.history && <option>Unsolved in import</option>}
            </select>
          )}
        </div>
        {picked && (
          <div
            className="tw-mb-4 tw-rounded-xl tw-bg-tint tw-px-4 tw-pt-3 motion-safe:tw-animate-enter"
            key={picked.slug}
          >
            <div className="between">
              <span className="kicker">Your pick</span>
              <button className="link" onClick={() => selectPick('')}>
                Dismiss
              </button>
            </div>
            {renderQuestion(picked)}
          </div>
        )}
        {matched.filter((q) => q !== picked).map(renderQuestion)}
        {!matched.length && (
          <div className="tw-py-10 tw-text-center">
            <h3>{savedOnly ? 'No saved questions match' : 'No matching questions'}</h3>
            <p className="tw-mb-4 tw-text-sm">
              {savedOnly
                ? 'Use the bookmark beside any question to save it.'
                : 'Try a different topic, title or difficulty.'}
            </p>
            <button className="soft" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
        <div className="sources">
          <a href={directory[name].url} target="_blank" rel="noreferrer">
            CrackedPrep · {name} <ExternalLink size={13} />
          </a>
          {name === 'Zoho' && (
            <a href="https://www.grindlens.dev/companies/zoho" target="_blank" rel="noreferrer">
              GrindLens · Zoho <ExternalLink size={13} />
            </a>
          )}
          <small>
            Checked {nice(sourceDate, { day: 'numeric', month: 'short', year: 'numeric' })} ·
            Curated selection
          </small>
        </div>
      </section>
      <button className="soft" onClick={() => go('roadmap')}>
        Interview date and milestones
      </button>
    </div>
  )
}
function Breakdown({ coach: c }) {
  const counts = c.feed?.counts || c.history?.counts
  const items = [
    ['Easy', counts?.easy, 'var(--easy)'],
    ['Medium', counts?.medium, 'var(--medium)'],
    ['Hard', counts?.hard, 'var(--hard)'],
  ]
  const total = counts?.total
  let offset = 0
  return (
    <section className="panel breakdown">
      <h2>Problems solved</h2>
      <div className="distribution">
        <div className="donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="53" fill="none" stroke="var(--track)" strokeWidth="9" />
            {items.map(([label, n, color]) => {
              const part = total ? (100 * n) / total : 0,
                start = offset
              offset += part
              return part > 0 ? (
                <circle
                  key={label}
                  cx="60"
                  cy="60"
                  r="53"
                  pathLength="100"
                  strokeWidth="9"
                  fill="none"
                  stroke={color}
                  strokeDasharray={Math.max(part * 0.65, part - 0.8) + ' 100'}
                  strokeDashoffset={-start}
                  transform="rotate(-90 60 60)"
                />
              ) : null
            })}
          </svg>
          <strong>{total ?? '—'}</strong>
          <small>Total solved</small>
        </div>
        <div className="legend">
          {items.map(([title, n, color]) => (
            <div key={title}>
              <i style={{ background: color }} />
              {title}
              <b>{n ?? '—'}</b>
              <small>{total ? Math.round((100 * n) / total) + '%' : '—'}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
export function ProfileReview({ coach: c, go, openSpace }) {
  const [limit, show] = useState(6)
  if (!c.linked)
    return (
      <div className="panel stack narrow">
        <h1>LeetCode profile</h1>
        <p>Connect your profile for a daily set and topic breakdown.</p>
        <button className="primary" onClick={c.settings}>
          Connect LeetCode
        </button>
      </div>
    )
  const priority = c.ev.rows.find((r) => r.missed || r.companyHits) || c.ev.rows[0]
  const all = c.ev.events.length
    ? c.ev.events.map((e) => ({ ...e, day: dateKey(e.at, c.feed?.zone) }))
    : (c.feed?.archived || []).map((e) => ({ ...e, ok: true }))
  const recent = all
  return (
    <div className="stack coach profilePage">
      <SyncStatus coach={c} profile />
      <div className="profileStats">
        <Breakdown coach={c} />
        <section className="panel nextPractice">
          <Ridge />
          <div className="eyebrow">
            <Target size={15} />
            Recommended
          </div>
          <h2>{priority.topic}</h2>
          <p>
            {priority.missed
              ? priority.reason
              : priority.companyHits
                ? priority.companyHits +
                  ' of ' +
                  c.ev.reported.length +
                  ' questions in your ' +
                  c.target +
                  ' shortlist use this topic.'
                : priority.reason}
          </p>
          <button
            className="primary"
            onClick={() => {
              c.select(priority.topic)
              go('dashboard')
            }}
          >
            Practise now <ArrowRight />
          </button>
        </section>
      </div>
      <div className="profileStats lowerStats">
        <TopicsPanel coach={c} go={go} full />
        <div className="stack">
          <SubmissionReview coach={c} openSpace={openSpace} />
          <section className="panel activityList">
            <div className="between">
              <h2>Recent submissions</h2>
              <History size={18} />
            </div>
            {recent.slice(0, limit).map((e) => (
              <a
                key={e.key || e.slug + e.day + e.ok}
                href={URLof(e)}
                target="_blank"
                rel="noreferrer"
                onClick={() => c.launch(e)}
                onAuxClick={(ev) => {
                  if (ev.button === 1) c.launch(e)
                }}
                className="activityItem"
              >
                {e.ok ? (
                  <CheckCircle2 className="acMark" aria-label="Accepted" />
                ) : (
                  <Clock3 className="notAc" aria-label="Not accepted" />
                )}
                <span>{e.title}</span>
                <small>
                  {e.at && e.day === c.day ? localTime(e.at, c.feed?.zone) : nice(e.day)}
                </small>
              </a>
            ))}
            {!recent.length && <p>No recent submissions available.</p>}
            {recent.length > 6 && (
              <button
                className="link moreActivity"
                onClick={() => show(limit === 6 ? Math.min(recent.length, 30) : 6)}
              >
                {limit === 6 ? 'Show more' : 'Show less'}
                <ChevronRight />
              </button>
            )}
          </section>
          <section className="panel more">
            <h2>History coverage</h2>
            <p>
              {c.ev.solved.size} distinct problems identified. Older solves may be missing from
              public results.
            </p>
            <Importer coach={c} user={c.handle} onLoad={c.importFile} />
          </section>
        </div>
      </div>
    </div>
  )
}
