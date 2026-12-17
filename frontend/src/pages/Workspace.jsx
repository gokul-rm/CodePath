import { AppearanceSettings } from '../components/Appearance'
import { names } from '../utils/coach.js'
import React, { useState } from 'react'
import {
  Route,
  Play,
  Flame,
  ChevronRight,
  Check,
  CheckCircle2,
  CalendarDays,
  BookOpen,
  Timer,
  History,
  Database,
  Layers,
  CodeXml,
  Mic,
  Target,
  ChartNoAxesColumn,
  Bookmark,
  LogOut,
  Plus,
  ExternalLink,
  RefreshCw,
  Sun,
  Sunrise,
  Moon,
  GraduationCap,
  Settings,
} from 'lucide-react'
import SearchLab from '../components/SearchLab'
import { dateOf, nice, topics, formatTime, pct, safeUrl, shift } from '../utils/study'

export const projectTasks = [
  'Describe the problem and who it helps',
  'Draw the data model and request flow',
  'Explain a design trade-off',
  'Demonstrate a test and a bug fix',
]
export function PageTitle({ title, children }) {
  return (
    <div className="intro tw-min-w-0 tw-max-w-3xl">
      <h1 className="tw-text-[clamp(26px,3vw,36px)] tw-tracking-[-.045em]">{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
export function Row({ icon: Icon, tone = 'amber', title, detail, onClick, done = false, right }) {
  return (
    <button className="item" onClick={onClick}>
      <span className={'tile ' + (done ? 'green' : tone)}>{done ? <Check /> : <Icon />}</span>
      <span className="copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      {right}
      {done ? <CheckCircle2 className="ok" /> : <ChevronRight className="chev" />}
    </button>
  )
}
function tasks({ stats, data, open, start, go }) {
  const { day, attempts, problems, reviews, user } = data
  const tested = (kind) => attempts.some((x) => x.day === day && x.kind === kind)
  const due = stats.due[0]
  const weak = stats.skills.find((x) => x.accuracy != null && x.accuracy < 50)
  const subject =
    ['Java', 'SQL', 'OOP', 'DSA', 'Systems'].find((k) => k === weak?.name || k === user.focus) ||
    'DSA'
  const items = [
    {
      icon: History,
      tone: 'amber',
      title: due
        ? 'Revise ' + due.title
        : problems.length
          ? 'Review a saved problem'
          : 'Save your first problem',
      detail: due
        ? due.topic + ' · ' + stats.due.length + ' due'
        : problems.length
          ? 'Revision · Recall your approach'
          : 'Problem library · 2 min',
      done:
        problems.length > 0 &&
        !due &&
        (reviews.some((x) => x.day === day) || problems.some((x) => x.solvedOn === day)),
      onClick: () =>
        due
          ? open({ type: 'review', item: due })
          : problems.length
            ? go('revision')
            : open({ type: 'entry' }),
    },
    {
      icon: CodeXml,
      tone: 'blue',
      title: subject === 'DSA' ? 'Practise data structures' : subject + ' knowledge check',
      detail: '5 questions · 5 min',
      done: tested(subject),
      onClick: () => start(subject),
    },
    subject === 'SQL'
      ? {
          icon: Layers,
          tone: 'green',
          title: 'Review object-oriented design',
          detail: 'OOP quiz · 5 min',
          done: tested('OOP'),
          onClick: () => start('OOP'),
        }
      : {
          icon: Database,
          tone: 'green',
          title: 'Practise SQL queries',
          detail: '5 questions · 5 min',
          done: tested('SQL'),
          onClick: () => start('SQL'),
        },
    {
      icon: Mic,
      tone: 'rose',
      title: 'Take a mock interview',
      detail: 'Mixed technical round · 10 min',
      done: tested('Mock'),
      onClick: () => go('interview'),
    },
  ]
  return items
}
function List({ items }) {
  return (
    <section className="panel list">
      <div className="between">
        <h2>Today’s plan</h2>
        <small className="count">
          {items.filter((x) => x.done).length} of {items.length} done
        </small>
      </div>
      {items.map((x) => (
        <Row {...x} key={x.title} />
      ))}
    </section>
  )
}
function Week({ stats, data }) {
  const [prev, set] = useState(false)
  const [selected, pickDay] = useState(null)
  const week = stats.week.map((d) => (prev ? shift(d, -7) : d))
  const total = week.reduce((s, d) => s + (stats.counts[d] || 0), 0)
  return (
    <section className="panel weekly">
      <div className="between">
        <h2>Weekly activity</h2>
        <button
          className="mini"
          onClick={() => {
            set(!prev)
            pickDay(null)
          }}
        >
          {prev ? 'Previous 7 days' : 'Last 7 days'}
          <RefreshCw />
        </button>
      </div>
      <div className="number">
        {total} <small>{total === 1 ? 'activity' : 'activities'}</small>
      </div>
      <div className="chart">
        {week.map((d) => (
          <button
            key={d}
            aria-pressed={selected === d}
            aria-label={nice(d) + ' · ' + (stats.counts[d] || 0) + ' activities'}
            onClick={() => pickDay(d === selected ? null : d)}
            title={nice(d) + ' · ' + (stats.counts[d] || 0)}
            className={d === data.day ? 'today' : ''}
          >
            <div className="rail">
              <i
                style={{
                  height:
                    (100 * (stats.counts[d] || 0)) /
                      Math.max(4, ...week.map((x) => stats.counts[x] || 0)) +
                    '%',
                }}
              />
            </div>
            <small>{nice(d, { weekday: 'short' })}</small>
          </button>
        ))}
      </div>
      {selected && (
        <div
          key={selected}
          className="tw-mb-4 tw-rounded-xl tw-bg-raised tw-p-3 tw-text-sm motion-safe:tw-animate-enter"
          role="status"
        >
          <strong>{nice(selected)}</strong>
          <small>
            {data.problems.filter((p) => p.solvedOn === selected).length} saved ·{' '}
            {data.reviews.filter((r) => r.day === selected).length} reviews ·{' '}
            {data.attempts.filter((a) => a.day === selected).length} assessments
          </small>
        </div>
      )}
      <div className="between foot">
        <span>
          <Target />
          Weekly goal
        </span>
        <strong>
          {total} / {data.user.weeklyGoal}
        </strong>
      </div>
    </section>
  )
}
function Breakdown({ stats, go }) {
  return (
    <section className="panel">
      <div className="between">
        <h2>Interview readiness</h2>
        <strong>{stats.readiness}%</strong>
      </div>
      <progress max="100" value={stats.readiness} />
      {stats.components.map(([name, n]) => (
        <button
          className="between line"
          key={name}
          onClick={() => go(name === 'Projects' ? 'roadmap' : name === 'DSA' ? 'revision' : 'quiz')}
        >
          {name}
          <span>
            {n == null ? 'No attempts' : n + '%'} <ChevronRight size={15} />
          </span>
        </button>
      ))}
      <small>
        Four equal parts. Coding uses independent recall, or the latest DSA check until your first
        review. SQL and OOP use your latest scores. Project milestones are self-reported. Missing
        results count as zero.
      </small>
    </section>
  )
}
export function Home(ctx) {
  const { data, stats, go } = ctx,
    items = tasks(ctx),
    first = items.find((t) => !t.done)
  const n = new Date().getHours(),
    greeting = n < 12 ? 'Good morning' : n < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="stack">
      <div className="tw-flex tw-flex-wrap tw-items-center tw-justify-between tw-gap-3">
        <div>
          <div className="kicker tw-mb-1">
            {nice(data.day, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <h1>
            {greeting}
            {data.user.fullName === 'Learner' ? '' : ', ' + data.user.fullName.split(' ')[0]}.
          </h1>
        </div>
        <button
          className="soft !tw-px-3 max-sm:!tw-text-xs"
          onClick={() => go(first ? 'plan' : 'analytics')}
        >
          {first ? <Play /> : <ChartNoAxesColumn />}
          {first ? 'Plan · ' + items.filter((t) => t.done).length + '/' + items.length : 'Progress'}
        </button>
      </div>
      <SearchLab explore={ctx.explore} />
      <section className="metrics">
        {[
          [BookOpen, 'Problems solved', data.problems.length, 'library', 'blue'],
          [History, 'Due for review', stats.due.length, 'revision', 'amber'],
          [Flame, 'Current streak', stats.streak, 'analytics', 'rose'],
          [Target, 'Readiness', stats.readiness + '%', 'analytics', 'green'],
        ].map(([I, label, value, path, tone]) => (
          <button key={label} onClick={() => go(path)}>
            <span className={'tile ' + tone}>
              <I />
            </span>
            <span className="copy">
              <small>{label}</small>
              <b>
                {value}
                {label === 'Current streak' && <em> {value === 1 ? 'day' : 'days'}</em>}
              </b>
            </span>
          </button>
        ))}
      </section>
      <div className="grid2">
        <List items={items} />
        <Week {...ctx} />
      </div>
      <div className="grid2">
        <section className="panel list">
          <div className="between">
            <h2>Recent problems</h2>
            <button className="link" onClick={() => go('library')}>
              View library
            </button>
          </div>
          {data.problems.length ? (
            data.problems
              .slice(0, 4)
              .map((p) => (
                <Row
                  key={p.id}
                  icon={BookOpen}
                  title={p.title}
                  detail={p.topic + ' · ' + p.difficulty}
                  onClick={() => ctx.open({ type: 'review', item: p })}
                />
              ))
          ) : (
            <p>Problems you save will appear here.</p>
          )}
        </section>
        <section className="panel list">
          <h2>Daily coding challenge</h2>
          <Row
            icon={CodeXml}
            tone="blue"
            title={data.daily.title}
            detail={data.daily.topic + ' · 20 min'}
            onClick={() => go('daily')}
          />
        </section>
      </div>
    </div>
  )
}
export function Plan(ctx) {
  return (
    <div className="stack">
      <PageTitle title="Your study session">
        Start anywhere. Completed activities update the plan automatically.
      </PageTitle>
      <div className="grid2">
        <List items={tasks(ctx)} />
        <section className="panel">
          <h2>Today’s focus</h2>
          <h3>{ctx.data.daily.topic}</h3>
          <p>{ctx.data.daily.reason}</p>
          <Row
            icon={CodeXml}
            title={ctx.data.daily.title}
            detail="Coding challenge · 20 min"
            onClick={() => ctx.go('daily')}
          />
        </section>
      </div>
      <Week {...ctx} />
    </div>
  )
}
const percent = (n) => (n == null ? '—' : n + '%')
export function Analytics(ctx) {
  const { data, stats, go } = ctx
  const rows = data.attempts,
    rev = data.reviews
  const mean = rev.length
    ? formatTime(Math.round(rev.reduce((a, r) => a + r.seconds, 0) / rev.length))
    : '—'
  return (
    <div className="stack">
      <PageTitle title="Progress analytics">
        One activity is a saved solve, a completed review or a graded assessment.
      </PageTitle>
      <div className="grid2">
        <Week {...ctx} />
        <Breakdown {...ctx} />
      </div>
      <section className="panel">
        <h2>Last 30 days</h2>
        <div className="heat tw-select-none">
          {stats.month.map((d) => (
            <span key={d} className={stats.counts[d] ? 'active' : ''} title={nice(d)}>
              {stats.counts[d] || 0}
            </span>
          ))}
        </div>
        <p>
          {stats.month.filter((d) => stats.counts[d]).length} active days ·{' '}
          {new Set(rev.filter((r) => r.day >= stats.month[0]).map((r) => r.day)).size} review days ·{' '}
          {stats.streak} day streak
        </p>
        <p>
          Independent recall {percent(stats.retention)} · Average review time {mean}
        </p>
        <div className="row tw-flex-wrap">
          {['Easy', 'Medium', 'Hard'].map((x) => (
            <small className={'badge ' + x} key={x}>
              {x} {data.problems.filter((p) => p.difficulty === x).length}
            </small>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Topic mastery</h2>
        <p>
          Weakest topics appear first. Accuracy counts independent recalls and correct test answers.
          A dash means there is no evidence yet.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Topic', 'Solved', 'Reviewed', 'Accuracy', 'Last 7 days'].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.skills.map((s) => (
                <tr key={s.name}>
                  <td>{s.name}</td>
                  <td>{s.solved}</td>
                  <td>{s.revised}</td>
                  <td>{percent(s.accuracy)}</td>
                  <td>{percent(s.recent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!stats.skills.length && (
          <button className="soft" onClick={() => go('quiz')}>
            Take a first quiz
          </button>
        )}
      </section>
      <section className="panel">
        <h2>Assessment history</h2>
        {rows.map((r) => (
          <div className="between line" key={r.id}>
            <span>
              {r.exercise || r.kind} · {nice(r.day)}
            </span>
            <strong>
              {r.score}/{r.total} · {formatTime(r.seconds)}
            </strong>
          </div>
        ))}
        {!rows.length && <p>Complete a quiz or mock interview to see your scores.</p>}
      </section>
    </div>
  )
}
export function Goals(ctx) {
  const { data, stats, page, save, go, start, busy } = ctx,
    u = data.user
  const days = u.targetDate
    ? Math.round((dateOf(u.targetDate) - dateOf(data.day)) / 86400000)
    : null
  const finish = days !== null && days >= 0 && days <= 7
  const rounds = [
    ctx.coach?.linked
      ? ['Review your LeetCode history', ctx.coach.ev.solved.size > 0, 'leetcode']
      : ['Build a problem library', data.problems.length > 0, 'library'],
    ctx.coach?.linked
      ? [
          'Verify a LeetCode submission today',
          Object.keys(ctx.coach.verified).length > 0,
          'dashboard',
        ]
      : [
          'Recall a problem without hints',
          data.reviews.some((r) => r.outcome === 'Remembered' && !r.hints),
          'revision',
        ],
    [
      'Complete SQL and OOP quizzes',
      ['SQL', 'OOP'].every((k) => data.attempts.some((a) => a.kind === k)),
      'quiz',
    ],
    ['Prepare a project walkthrough', u.projects === 15, 'roadmap'],
    ['Finish a technical mock', data.attempts.some((a) => a.kind === 'Mock'), 'interview'],
  ]
  const next = rounds.find((r) => !r[1])
  const edit = (e) => {
    e.preventDefault()
    const form = Object.fromEntries(new FormData(e.currentTarget))
    save(
      'PUT',
      '/users/profile',
      { ...u, ...form, targetDate: form.targetDate || null, weeklyGoal: Number(form.weeklyGoal) },
      'Goal saved',
    )
  }
  const goal = (
    <form className="panel stack" onSubmit={edit}>
      <h2>Interview goal</h2>
      <label>
        Target company
        <select name="company" defaultValue={u.company || ''}>
          <option disabled value="">
            Choose a company
          </option>
          {names.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Interview date
        <input type="date" name="targetDate" defaultValue={u.targetDate || ''} />
      </label>
      <label>
        Practice focus
        <select name="focus" defaultValue={u.focus || ''}>
          <option value="">Use my weak topics</option>
          {topics.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Job description or source link
        <input
          type="url"
          name="source"
          pattern="https://.*"
          defaultValue={u.source || ''}
          placeholder="https://…"
        />
      </label>
      <label>
        Weekly activity goal
        <input
          required
          name="weeklyGoal"
          type="number"
          min="1"
          max="50"
          defaultValue={u.weeklyGoal}
        />
      </label>
      <button disabled={busy} className="primary">
        Save goal
      </button>
    </form>
  )
  const checklist = (
    <section className="panel">
      <h2>Project walkthrough</h2>
      <p>Practise each step aloud, then check it off.</p>
      {projectTasks.map((t, i) => (
        <label className="choice" key={t}>
          <input
            type="checkbox"
            disabled={busy}
            checked={!!(u.projects & (1 << i))}
            onChange={() =>
              save(
                'PUT',
                '/users/profile',
                { ...u, projects: u.projects ^ (1 << i) },
                'Milestone updated',
              )
            }
          />
          {t}
        </label>
      ))}
    </section>
  )
  return (
    <div className="stack">
      <PageTitle
        title={
          page === 'companies' ? u.company || 'Choose a target company' : 'Preparation roadmap'
        }
      >
        {days == null
          ? 'Set your timeline to prioritise the work ahead.'
          : days < 0
            ? 'Your target date has passed. Update your goal.'
            : days +
              ' days to go · ' +
              (finish
                ? 'Prioritise recall and mock interviews.'
                : 'Build a foundation before the final practice round.')}
      </PageTitle>
      <div className="grid2 top items-start">
        <div className="stack">
          <section className="panel list">
            <div className="between">
              <h2>{u.company ? u.company + ' study plan' : 'Milestones'}</h2>
              <small>
                {rounds.filter((r) => r[1]).length} / {rounds.length}
              </small>
            </div>
            <p>
              {finish
                ? 'Start with a timed mock, then review missed topics.'
                : next
                  ? 'Next up — ' + next[0]
                  : 'All milestones complete. Keep your reviews current.'}
            </p>
            {(finish ? [rounds[4], ...rounds.slice(0, 4)] : rounds).map(([t, d, p], i) => (
              <Row
                key={t}
                title={t}
                done={d}
                icon={Route}
                detail={
                  d
                    ? 'Complete'
                    : i > 0 && !finish && !rounds[i - 1][1]
                      ? 'First, ' + rounds[i - 1][0][0].toLowerCase() + rounds[i - 1][0].slice(1)
                      : 'Ready to practise'
                }
                onClick={() =>
                  p === 'roadmap'
                    ? document.getElementById('checklist').scrollIntoView({ behavior: 'smooth' })
                    : go(p)
                }
              />
            ))}
          </section>
          <div id="checklist">{checklist}</div>
        </div>
        <div className="stack">
          {goal}
          <section className="panel">
            <h2>{u.focus || 'Technical'} practice</h2>
            <p>
              This plan follows your goal and practice history. It makes no claims about an
              employer’s hiring process.
            </p>
            {safeUrl(u.source) && (
              <a href={u.source} target="_blank" rel="noreferrer">
                Open your source <ExternalLink size={14} />
              </a>
            )}
            <Row
              icon={Mic}
              title="Start a practice round"
              detail={
                ['SQL', 'Java', 'OOP'].includes(u.focus)
                  ? u.focus
                  : topics.slice(0, 15).includes(u.focus)
                    ? 'Data structures and algorithms'
                    : u.focus
                      ? 'Technical fundamentals'
                      : 'Mixed technical questions'
              }
              onClick={() =>
                start(
                  ['SQL', 'Java', 'OOP'].includes(u.focus)
                    ? u.focus
                    : topics.slice(0, 15).includes(u.focus)
                      ? 'DSA'
                      : u.focus
                        ? 'Systems'
                        : 'Mock',
                )
              }
            />
          </section>
        </div>
      </div>
    </div>
  )
}
export function Profile({ page, data, offline, save, logout, busy, go }) {
  const u = data.user
  function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    save('PUT', '/users/profile', { ...u, ...body, weeklyGoal: +body.weeklyGoal }, 'Settings saved')
  }
  return (
    <div className="narrow stack">
      <PageTitle title="Study settings">
        {offline ? 'Local workspace · Saved in this browser when storage is available.' : u.email}
      </PageTitle>
      <AppearanceSettings />
      <form className="panel stack" onSubmit={submit}>
        <label>
          Name
          <input
            required
            name="fullName"
            maxLength={70}
            pattern=".*\S.*"
            defaultValue={u.fullName}
          />
        </label>
        <label>
          Activities per week
          <input
            name="weeklyGoal"
            required
            type="number"
            min="1"
            max="50"
            defaultValue={u.weeklyGoal}
          />
        </label>
        <button disabled={busy} className="primary">
          Save settings
        </button>
      </form>
      <section className="panel">
        <Row
          icon={Target}
          title="Target company and date"
          detail="Manage your interview goal"
          onClick={() => go('roadmap')}
        />
        {!offline && (
          <Row
            icon={LogOut}
            title="Sign out"
            detail="End all sessions for this account"
            onClick={logout}
          />
        )}
      </section>
    </div>
  )
}
