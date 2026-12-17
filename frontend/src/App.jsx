import React, { useEffect, useLayoutEffect, useState } from 'react'
import {
  LayoutDashboard,
  PanelsTopLeft,
  CalendarCheck,
  BookOpen,
  History,
  CodeXml,
  Mic,
  Layers,
  Building2,
  ChartNoAxesColumn,
  Settings,
  Route,
  Sun,
  Moon,
  Plus,
  PanelLeft,
  ChevronsUpDown,
  X,
  LoaderCircle,
  LogOut,
} from 'lucide-react'
import QuickFind from './components/QuickFind'
import { Brand } from './components/Desk'
import { Home, Plan, Analytics, Goals, Profile } from './pages/Workspace'
import { Library, EntryForm, Review, Revisions } from './pages/Library'
import { Practice, Session } from './pages/Practice'
import { summarize } from './utils/study'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import './style.css'

import { useCoach } from './hooks/useCoach'
import { Onboard, CoachHome, Company, ProfileReview } from './pages/Coach'
import './coach.css'
import './theme.css'
import Space from './pages/Space'
import './space.css'
import './tailwind.css'

const groups = [
  [
    'Workspace',
    ['dashboard', 'Daily practice', LayoutDashboard],
    ['space', 'Code Space', PanelsTopLeft],
    ['leetcode', 'Profile analysis', ChartNoAxesColumn],
    ['companies', 'Company prep', Building2],
  ],
  [
    'Practice',
    ['plan', 'Study checklist', CalendarCheck],
    ['library', 'My problems', BookOpen],
    ['revision', 'Recall practice', History],
    ['daily', 'Timed editor', CodeXml],
    ['interview', 'Mock interviews', Mic],
    ['quiz', 'SQL & OOP', Layers],
  ],
  ['Progress', ['roadmap', 'Roadmap', Route], ['analytics', 'Study analytics', ChartNoAxesColumn]],
]
const pages = Object.fromEntries([...groups.flatMap((g) => g.slice(1)), ['settings', 'Settings']])
function themePref() {
  try {
    return localStorage.getItem('cp.view.v2') !== 'light'
  } catch {
    return true
  }
}
export default function App({ api, offline = false, page, go }) {
  const [data, set] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const [dark, toggle] = useState(themePref),
    [menu, show] = useState(false),
    [compact, fold] = useState(false)
  const [modal, open] = useState(null),
    [toast, notify] = useState(''),
    [test, session] = useState(null)
  const [signed, sign] = useState(() => offline || !!sessionStorage.getItem('codepath.token'))
  async function fetchData() {
    set(await api('GET', '/workspace'))
  }
  function handle(e) {
    if (e.status === 401 && !offline) {
      sign(false)
      set(null)
      open(null)
      session(null)
    }
    fail(e.message)
  }
  async function execute(action) {
    if (busy) return
    wait(true)
    fail('')
    try {
      return await action()
    } catch (e) {
      handle(e)
    } finally {
      wait(false)
    }
  }
  async function save(method, path, body, message, after) {
    await execute(async () => {
      await api(method, path, body)
      await fetchData()
      open(null)
      notify(message)
      after?.()
    })
  }
  function start(kind) {
    execute(async () => {
      const q = await api('POST', '/tests/start', { kind })
      session({ ...q, until: Date.now() + q.seconds * 1000 })
      open(null)
    })
  }
  function navigate(path) {
    show(false)
    go(path)
    window.scrollTo(0, 0)
    fail('')
  }
  useEffect(() => {
    if (signed) execute(fetchData)
  }, [signed])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => notify(''), 3000)
    return () => clearTimeout(t)
  }, [toast])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('cp.view.v2', dark ? 'dark' : 'light')
    } catch {}
  }, [dark])
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape' && !busy) {
        open(null)
        show(false)
        fail('')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [busy])
  useEffect(() => {
    if (!signed) return
    const refresh = () => {
      if (!document.hidden && !test && !modal && !busy) fetchData().catch(handle)
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [signed, test, modal, busy])
  if (!signed) return <Auth {...{ api, execute, error, busy, sign, fail }} />
  if (!data)
    return (
      <div className="splash">
        <Brand />
        {error ? (
          <>
            <p>{error}</p>
            <button onClick={() => execute(fetchData)}>Retry</button>
          </>
        ) : (
          <LoaderCircle className="spin" />
        )}
      </div>
    )
  const logout = () =>
    execute(async () => {
      await api('POST', '/users/logout')
      sign(false)
      set(null)
      navigate('dashboard')
    })

  const props = {
    data,
    api,
    offline,
    page,
    dark,
    toggle,
    menu,
    show,
    compact,
    fold,
    open,
    save,
    start,
    navigate,
    busy,
    notify,
    execute,
    fail,
    fetchData,
    error,
    modal,
    test,
    session,
    toast,
    logout,
    handle,
  }
  return <StudyArea key={data.user.id || 'local'} {...props} />
}
function StudyArea({
  data,
  api,
  offline,
  page,
  dark,
  toggle,
  menu,
  show,
  compact,
  fold,
  open,
  save,
  start,
  navigate,
  busy,
  notify,
  execute,
  fail,
  fetchData,
  error,
  modal,
  test,
  session,
  toast,
  logout,
  handle,
}) {
  const [snippet, setSnippet] = useState(null)
  const [searchTarget, setSearchTarget] = useState(null)
  useEffect(() => {
    if (page !== 'space') setSearchTarget(null)
  }, [page])
  useEffect(() => {
    document.title = (pages[page] || 'Daily practice') + ' · CodePath'
  }, [page])
  const coach = useCoach({
    api,
    data,
    offline,
    go: navigate,
    fetchData,
    notify,
    handleError: handle,
  })
  if (coach.setup)
    return (
      <Onboard
        coach={coach}
        dark={dark}
        toggle={toggle}
        offline={offline}
        logout={logout}
        go={navigate}
      />
    )
  const stats = summarize(data),
    { user, day } = data
  const ctx = {
    coach,
    data,
    stats,
    snippet,
    searchTarget,
    explore(target) {
      setSearchTarget(target)
      navigate('space')
    },
    openSpace(code) {
      setSnippet(code)
      navigate('space')
    },
    clearSnippet() {
      setSnippet(null)
    },
    offline,
    open,
    save,
    start,
    go: navigate,
    busy,
    notify,
    execute,
    api,
    fail,
    fetchData,
    error,
  }
  const p = Object.hasOwn(pages, page) ? page : 'dashboard'
  if (p === 'space') return <Space {...ctx} />
  const Content =
    {
      dashboard: coach.linked ? CoachHome : Home,
      plan: Plan,
      library: Library,
      revision: Revisions,
      analytics: Analytics,
      companies: Company,
      roadmap: Goals,
      settings: Profile,
      leetcode: ProfileReview,
    }[p] || Practice
  return (
    <div className={'layout ' + (compact ? 'compact ' : '') + (menu ? 'open' : '')}>
      {menu && <button className="shade" aria-label="Close menu" onClick={() => show(false)} />}
      <aside>
        <button className="logo" onClick={() => navigate('dashboard')}>
          <Brand />
        </button>
        <nav aria-label="Study sections">
          {groups.map(([name, ...links]) => (
            <section key={name}>
              <h4>{name}</h4>
              {links.map(([id, title, Icon]) => (
                <button
                  key={id}
                  className={p === id ? 'selected' : ''}
                  onClick={() => navigate(id)}
                  aria-current={p === id ? 'page' : undefined}
                >
                  <Icon />
                  {title}
                  {id === 'revision' && stats.due.length > 0 && <small>{stats.due.length}</small>}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <div className="bottom">
          <button
            className={p === 'settings' ? 'selected' : ''}
            onClick={() => navigate('settings')}
          >
            <Settings />
            Settings
          </button>
          <button className="account" onClick={() => navigate('settings')}>
            <b className="avatar">{user.fullName[0].toUpperCase()}</b>
            <span>
              {user.fullName}
              <small>{offline ? 'Local workspace' : user.email}</small>
            </span>
            <ChevronsUpDown />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div className="row">
            <button
              className="icon"
              aria-label="Toggle navigation"
              onClick={() =>
                matchMedia('(max-width: 900px)').matches ? show(!menu) : fold(!compact)
              }
            >
              <PanelLeft />
            </button>
            <i className="rule" />
            <strong>{pages[p]}</strong>
          </div>
          <div className="row actions">
            <QuickFind
              groups={groups}
              go={navigate}
              data={data}
              open={open}
              disabled={!!(modal || test || menu)}
            />
            <button className="date" onClick={() => navigate('companies')}>
              <Building2 /> {coach.target || 'Choose company'}
            </button>
            <i className="rule" />
            <button
              className="icon"
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              onClick={() => toggle(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {['library', 'revision'].includes(p) ? (
              <button
                className="primary"
                aria-label="Add problem"
                onClick={() => open({ type: 'entry' })}
              >
                <Plus />
                <span>Add problem</span>
              </button>
            ) : (
              <button
                className={coach.linked ? 'soft connectBtn' : 'primary connectBtn'}
                aria-label={coach.linked ? 'Edit LeetCode profile' : 'Connect LeetCode'}
                onClick={() => {
                  show(false)
                  coach.settings()
                }}
              >
                <CodeXml />
                <span>{coach.linked ? '@' + coach.handle : 'Connect LeetCode'}</span>
              </button>
            )}
          </div>
        </header>
        <div key={p} className="wrap motion-safe:tw-animate-enter">
          {data.memoryOnly && (
            <p className="warn">Storage is unavailable. Changes last until you close this page.</p>
          )}
          {error && !modal && !test && <ErrorBox {...{ error, fail }} />}
          <Content key={p} {...ctx} page={p} logout={logout} />
        </div>
      </main>
      <div
        aria-label="Quick navigation"
        role="navigation"
        className="tw-fixed tw-inset-x-0 tw-bottom-0 tw-z-10 tw-grid tw-grid-cols-4 tw-border-t tw-border-edge tw-bg-white/95 tw-px-2 tw-pb-[env(safe-area-inset-bottom)] tw-backdrop-blur-xl min-[901px]:tw-hidden dark:tw-bg-[#101b2d]/95"
      >
        {[
          ['dashboard', 'Today', LayoutDashboard],
          ['space', 'Space', PanelsTopLeft],
          ['interview', 'Mock', Mic],
          ['library', 'Library', BookOpen],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => navigate(id)}
            aria-current={p === id ? 'page' : undefined}
            className="tw-flex tw-h-[62px] tw-flex-col tw-gap-1 tw-text-[11px] tw-font-medium tw-text-muted aria-[current=page]:tw-text-highlight"
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {modal && (
        <div className="overlay">
          <div role="dialog" aria-modal="true" aria-label="Problem" className="modal">
            <button
              className="icon close"
              aria-label="Close"
              onClick={() => {
                open(null)
                fail('')
              }}
            >
              <X />
            </button>
            {modal.type === 'review' ? (
              <Review {...ctx} item={modal.item} />
            ) : (
              <EntryForm {...ctx} item={modal.item} />
            )}
            {error && <ErrorBox {...{ error, fail }} />}
          </div>
        </div>
      )}
      {test && (
        <Session
          {...ctx}
          test={test}
          leave={() => {
            session(null)
            fail('')
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {busy && <div className="loading" />}
    </div>
  )
}
export function ErrorBox({ error, fail }) {
  return (
    <p className="warn" role="alert">
      {error}
      <button className="icon" onClick={() => fail('')} aria-label="Dismiss error">
        <X />
      </button>
    </p>
  )
}
function Auth({ api, execute, error, busy, sign, fail }) {
  const [reg, register] = useState(false)
  function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    execute(async () => {
      await api('POST', '/users/' + (reg ? 'register' : 'login'), body)
      sign(true)
    })
  }
  return (
    <div className="tw-mx-auto tw-grid tw-min-h-dvh tw-max-w-[1200px] tw-items-center tw-gap-8 tw-p-5 md:tw-grid-cols-[1.18fr_1fr] md:tw-p-10">
      <div className="nightPanel tw-flex tw-min-h-52 tw-flex-col tw-justify-end tw-p-7 md:tw-min-h-[580px] md:tw-p-12">
        <div className="tw-mb-auto">
          <Brand />
        </div>
        <h2 className="tw-mt-12 tw-max-w-sm tw-text-4xl tw-font-bold tw-tracking-tight md:tw-text-5xl">
          Follow your code, step by step.
        </h2>
        <p className="tw-mt-4 tw-max-w-sm">
          Trace a function, revisit a problem or rehearse an interview in your personal workspace.
        </p>
      </div>
      <form className="panel auth stack tw-mx-auto motion-safe:tw-animate-enter" onSubmit={submit}>
        <span className="kicker">CodePath account</span>
        <h1>{reg ? 'Create your account' : 'Welcome back'}</h1>
        {reg && (
          <label>
            Full name
            <input required name="fullName" maxLength="70" autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input required name="email" type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            name="password"
            minLength={8}
            maxLength={72}
            autoComplete={reg ? 'new-password' : 'current-password'}
          />
        </label>
        {error && <ErrorBox {...{ error, fail }} />}
        <button className="primary" disabled={busy}>
          {reg ? 'Create account' : 'Sign in'}
        </button>
        <button
          type="button"
          onClick={() => {
            register(!reg)
            fail('')
          }}
        >
          {reg ? 'Already registered? Sign in' : 'New here? Create an account'}
        </button>
      </form>
    </div>
  )
}
