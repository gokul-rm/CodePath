import React, { useState, useRef, useEffect } from 'react'
import {
  BookOpen,
  Bookmark,
  ExternalLink,
  History,
  Upload,
  Download,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Clock3,
} from 'lucide-react'
import { PageTitle, Row } from './Workspace'
import {
  nice,
  blank,
  topics,
  parseImport,
  outcomes,
  formatTime,
  safeUrl,
  schedule,
} from '../utils/study'

export function Library({ data, open, save, fail, busy }) {
  const [search, q] = useState(''),
    [topic, filter] = useState(''),
    [status, set] = useState(''),
    [diff, level] = useState('')
  const [order, sort] = useState('recent')
  const file = useRef()
  function clearFilters() {
    q('')
    filter('')
    level('')
    set('')
    sort('recent')
  }
  const matches = data.problems.filter(
    (p) =>
      [p.title, p.pattern, p.topic, p.language]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!topic || p.topic === topic) &&
      (!diff || p.difficulty === diff) &&
      (!status ||
        (status === 'Saved'
          ? p.bookmarked
          : status === 'Due'
            ? p.nextReview <= data.day
            : p.nextReview > data.day)),
  )
  if (order === 'due') matches.sort((a, b) => a.nextReview.localeCompare(b.nextReview))
  if (order === 'name') matches.sort((a, b) => a.title.localeCompare(b.title))
  if (order === 'recent')
    matches.sort((a, b) => String(b.solvedOn || '').localeCompare(String(a.solvedOn || '')))
  function download() {
    const file = new Blob([JSON.stringify(data.problems, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'CodePath-problems.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }
  async function upload(e) {
    const f = e.target.files[0]
    if (!f) return
    e.target.value = ''
    try {
      if (f.size > 4000000) throw Error('Choose a JSON file smaller than 4 MB.')
      const entries = parseImport(await f.text(), data.day)
      if (
        confirm('Add ' + entries.length + ' problems? Existing entries will stay in the library.')
      )
        save('POST', '/problems/import', { entries }, 'Problems imported')
    } catch (err) {
      fail(err.message)
    }
  }
  return (
    <div className="stack">
      <div className="between wraprow">
        <PageTitle title="Problem library">
          {data.problems.length} solved problems saved here
        </PageTitle>
        <div className="row">
          <input hidden ref={file} type="file" accept=".json" onChange={upload} />
          <button className="soft" disabled={busy} onClick={() => file.current.click()}>
            <Upload />
            Import JSON
          </button>
          {data.problems.length > 0 && (
            <button className="soft" onClick={download}>
              <Download />
              Export
            </button>
          )}
        </div>
      </div>
      <section className="panel stack">
        {data.problems.length > 0 && (
          <>
            <div
              className="tw-flex tw-flex-wrap tw-items-center tw-gap-2"
              role="group"
              aria-label="Quick filters"
            >
              {[
                ['', 'All'],
                ['Due', 'Due now'],
                ['Scheduled', 'Scheduled'],
                ['Saved', 'Bookmarks'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={status === value}
                  onClick={() => set(value)}
                  className="tw-rounded-full tw-border tw-border-solid tw-border-edge tw-px-3 tw-py-2 tw-text-xs tw-text-muted tw-transition-colors hover:tw-bg-raised aria-pressed:tw-border-highlight aria-pressed:tw-bg-tint aria-pressed:tw-text-highlight"
                >
                  {label}
                </button>
              ))}
              <small className="tw-ml-auto">
                {matches.length} of {data.problems.length}
              </small>
            </div>
            <div className="filters !tw-grid-cols-1 sm:!tw-grid-cols-2 xl:!tw-grid-cols-[2fr_1fr_1fr_1fr]">
              <input
                aria-label="Search problems"
                type="search"
                placeholder="Search title, pattern or topic"
                value={search}
                onChange={(e) => q(e.target.value)}
              />
              {[
                [topic, filter, 'All topics', [...new Set(data.problems.map((p) => p.topic))]],
                [diff, level, 'Difficulty', ['Easy', 'Medium', 'Hard']],
              ].map(([v, on, label, items]) => (
                <select
                  key={label}
                  aria-label={label}
                  value={v}
                  onChange={(e) => on(e.target.value)}
                >
                  <option value="">{label}</option>
                  {items.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              ))}
              <select
                aria-label="Sort saved problems"
                value={order}
                onChange={(e) => sort(e.target.value)}
              >
                <option value="recent">Recently solved</option>
                <option value="due">Next review</option>
                <option value="name">Title A–Z</option>
              </select>
            </div>
            {!!matches.length && (topic || diff || status || search || order !== 'recent') && (
              <button className="link tw-self-start" onClick={clearFilters}>
                Reset filters
              </button>
            )}
          </>
        )}
        {!matches.length ? (
          <div className="empty">
            <BookOpen />
            <h2>
              {data.problems.length ? 'No matching problems' : 'Keep the problems worth revisiting'}
            </h2>
            <p>
              {data.problems.length
                ? 'Try a different topic or search term.'
                : 'Save a solution, hide your notes and test your recall tomorrow.'}
            </p>
            {data.problems.length ? (
              <button className="soft" onClick={clearFilters}>
                Reset filters
              </button>
            ) : (
              <button className="primary" onClick={() => open({ type: 'entry' })}>
                <Plus />
                Add problem
              </button>
            )}
          </div>
        ) : (
          matches.map((p) => (
            <div className="problem" key={p.id}>
              <button
                className="icon"
                aria-label={p.bookmarked ? 'Remove bookmark' : 'Bookmark problem'}
                onClick={() =>
                  save(
                    'PUT',
                    '/problems/' + p.id,
                    { ...p, bookmarked: !p.bookmarked },
                    p.bookmarked ? 'Bookmark removed' : 'Bookmarked',
                  )
                }
              >
                <Bookmark fill={p.bookmarked ? 'var(--accent)' : 'none'} />
              </button>
              <div className="copy">
                <strong>{p.title}</strong>
                <small>
                  {p.topic} · {p.language} ·{' '}
                  {p.nextReview <= data.day ? 'Review due' : 'Review ' + nice(p.nextReview)}
                </small>
              </div>
              <small className={'badge ' + p.difficulty}>{p.difficulty}</small>
              <button
                className="icon"
                aria-label="Edit problem"
                onClick={() => open({ type: 'entry', item: p })}
              >
                <Pencil />
              </button>
              <button className="soft" onClick={() => open({ type: 'review', item: p })}>
                Review
              </button>
            </div>
          ))
        )}
        <details>
          <summary>Import format</summary>
          <p>
            Choose a JSON array of 1–200 problems. Import adds new entries and starts a new review
            schedule. Use the export to transfer problem notes.
          </p>
          <pre>
            {JSON.stringify(
              [{ title: 'Pair sum', topic: 'Arrays', difficulty: 'Easy', solvedOn: data.day }],
              null,
              2,
            )}
          </pre>
        </details>
      </section>
    </div>
  )
}
export function EntryForm({ item, data, save, busy, open }) {
  const p = item || { ...blank, solvedOn: data.day }
  function submit(e) {
    e.preventDefault()
    const form = Object.fromEntries(new FormData(e.currentTarget))
    form.bookmarked = !!form.bookmarked
    form.title = form.title.trim()
    save(
      item ? 'PUT' : 'POST',
      item ? '/problems/' + p.id : '/problems',
      form,
      item ? 'Changes saved' : 'Problem added',
    )
  }
  function remove() {
    if (confirm('Delete this problem and all its reviews?'))
      save('DELETE', '/problems/' + p.id, null, 'Problem deleted')
  }
  const field = (name, label, extra = {}) => (
    <label>
      {label}
      <input name={name} defaultValue={p[name] || ''} maxLength="100" {...extra} />
    </label>
  )
  return (
    <form className="stack" onSubmit={submit}>
      <h2>{item ? 'Edit problem' : 'Add a solved problem'}</h2>
      {field('title', 'Problem title', {
        required: true,
        maxLength: 140,
        placeholder: 'e.g. Two Sum',
        pattern: '.*\\S.*',
        autoFocus: true,
      })}
      {field('url', 'Problem link', {
        type: 'url',
        maxLength: 1000,
        placeholder: 'https://…',
        pattern: 'https?://.+',
      })}
      <div className="fields">
        <label>
          Difficulty
          <select name="difficulty" defaultValue={p.difficulty}>
            {['Easy', 'Medium', 'Hard'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Topic
          <select name="topic" defaultValue={p.topic}>
            {[...new Set([...topics, p.topic])].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {field('solvedOn', 'Date solved', { type: 'date', max: data.day, required: true })}
        {field('language', 'Language', { maxLength: 60 })}
      </div>
      <details open={!!item}>
        <summary>Approach, notes and complexity</summary>
        <div className="stack pad">
          {field('pattern', 'Pattern', { placeholder: 'e.g. Prefix sums' })}
          <label>
            Approach
            <textarea rows="3" name="approach" maxLength="8000" defaultValue={p.approach} />
          </label>
          <label>
            Notes or solution
            <textarea rows="4" name="notes" maxLength="8000" defaultValue={p.notes} />
          </label>
          <div className="fields">
            {field('timeComplexity', 'Time complexity', { placeholder: 'O(n)' })}
            {field('spaceComplexity', 'Space complexity', { placeholder: 'O(1)' })}
          </div>
        </div>
      </details>
      <label className="choice">
        <input name="bookmarked" type="checkbox" defaultChecked={p.bookmarked} />
        Bookmark for later
      </label>
      <div className="between">
        {item ? (
          <button type="button" className="danger" onClick={remove}>
            <Trash2 />
            Delete
          </button>
        ) : (
          <button type="button" onClick={() => open(null)}>
            Cancel
          </button>
        )}
        <button className="primary" disabled={busy}>
          {item ? 'Save changes' : 'Save problem'}
        </button>
      </div>
    </form>
  )
}
export function Revisions({ data, stats, open }) {
  const [all, set] = useState(false)
  const list = all ? data.problems : stats.due
  return (
    <div className="stack">
      <PageTitle title="Revision queue">
        Recall the solution first. Check your notes only after you’ve tried.
      </PageTitle>
      <div className="grid2 top">
        <section className="panel list">
          <div className="between">
            <h2>
              {all ? 'All problems' : 'Due today'} · {list.length}
            </h2>
            <button className="link" onClick={() => set(!all)}>
              {all ? 'Show due' : 'Show all'}
            </button>
          </div>
          {list.map((p) => (
            <Row
              key={p.id}
              title={p.title}
              icon={History}
              detail={p.topic + ' · ' + nice(p.nextReview)}
              onClick={() => open({ type: 'review', item: p })}
            />
          ))}
          {!list.length && (
            <div className="empty">
              <History />
              <h2>{data.problems.length ? 'You’re up to date' : 'No reviews yet'}</h2>
              <p>
                {data.problems.length
                  ? 'You can practise early from the full list.'
                  : 'Save a problem to schedule a review.'}
              </p>
              <button
                className="soft"
                onClick={() => (data.problems.length ? set(true) : open({ type: 'entry' }))}
              >
                {data.problems.length ? 'Review early' : 'Add problem'}
              </button>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Review history</h2>
          {!data.reviews.length && <p>Your first recall attempt will appear here.</p>}
          {data.reviews.map((r) => (
            <div key={r.id} className="line">
              <strong>{data.problems.find((p) => p.id === r.problemId)?.title}</strong>
              <small>
                {r.outcome} · {nice(r.day)} · {formatTime(r.seconds)} · {r.hints} hints ·{' '}
                {r.confidence}/5 confidence
              </small>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
export function Review({ item: p, save, busy }) {
  const began = useRef(Date.now()),
    [time, tick] = useState(0),
    [reveal, show] = useState(false),
    [outcome, rate] = useState(''),
    [hints, hint] = useState(0),
    [confidence, feel] = useState(3)
  useEffect(() => {
    const id = setInterval(
      () => tick(Math.min(86400, Math.floor((Date.now() - began.current) / 1000))),
      1000,
    )
    return () => clearInterval(id)
  }, [])
  const result = hints > 0 && outcome === 'Remembered' ? 'Hinted' : outcome
  const days = schedule(p.stage, result, hints).days
  return (
    <div className="stack">
      <span className="row">
        <Clock3 size={17} />
        {formatTime(time)} · {p.difficulty}
      </span>
      <h2>{p.title}</h2>
      {safeUrl(p.url) && (
        <a target="_blank" rel="noreferrer" href={p.url}>
          Open problem <ExternalLink size={14} />
        </a>
      )}
      <label>
        Your solution or reasoning
        <textarea
          className="code"
          rows="6"
          placeholder="Work from memory. This scratchpad is private and temporary."
        />
      </label>
      <button className="soft" onClick={() => show(!reveal)}>
        <Eye />
        {reveal ? 'Hide saved notes' : 'Compare with saved notes'}
      </button>
      {reveal && (
        <pre>
          {[
            p.pattern,
            p.approach,
            p.notes,
            p.timeComplexity && 'Time ' + p.timeComplexity,
            p.spaceComplexity && 'Space ' + p.spaceComplexity,
          ]
            .filter(Boolean)
            .join('\n') || 'No notes saved for this problem.'}
        </pre>
      )}
      <div className="fields">
        <label>
          Hints used
          <input
            type="number"
            min="0"
            max="99"
            value={hints}
            onChange={(e) => hint(Math.max(0, Math.min(99, Math.floor(+e.target.value))))}
          />
        </label>
        <label>
          Confidence
          <select value={confidence} onChange={(e) => feel(+e.target.value)}>
            {[1, 2, 3, 4, 5].map((x) => (
              <option key={x} value={x}>
                {x} / 5
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="fields">
        {outcomes.map((x) => (
          <button key={x} className={x === outcome ? 'primary' : 'soft'} onClick={() => rate(x)}>
            {x}
          </button>
        ))}
      </div>
      <small>
        {outcome
          ? result + ' · Next review in ' + days + (days === 1 ? ' day' : ' days')
          : 'Rate your own recall. This does not run your code.'}
      </small>
      <button
        className="darkBtn"
        disabled={!outcome || busy}
        onClick={() =>
          save(
            'POST',
            '/revisions/' + p.id + '/submit',
            { seconds: time, outcome: result, confidence, hints },
            'Review recorded',
          )
        }
      >
        Finish review
      </button>
    </div>
  )
}
