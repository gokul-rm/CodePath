import React, { useState, useEffect, useRef } from 'react'
import {
  Mic,
  Database,
  Layers,
  CodeXml,
  Timer,
  Check,
  Play,
  BookOpen,
  Clock3,
  X,
  Save,
  Download,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import { Row, PageTitle } from './Workspace'
import { formatTime, nice } from '../utils/study'

const kinds = {
  SQL: ['SQL practice', Database, 'green', 'Joins, aggregation and filters'],
  OOP: ['OOP quiz', Layers, 'blue', 'Interfaces, polymorphism and design'],
  Mock: ['Mixed technical interview', Mic, 'amber', 'One scenario from each topic'],
  Java: ['Java & Spring Boot', BookOpen, 'rose', 'Collections, services and persistence'],
  Systems: [
    'Computer science fundamentals',
    Layers,
    'green',
    'DBMS, OS, networks and system design',
  ],
  DSA: ['Data structures & algorithms', CodeXml, 'blue', 'Search, graphs and complexity'],
}
export function Practice({ data, page, start }) {
  const { daily, runner } = data
  if (page === 'daily')
    return (
      <div className="narrow stack">
        <PageTitle title="Daily coding test">
          Your next challenge is selected from due topics, recent mistakes and your study focus.
        </PageTitle>
        <section className="panel stack">
          <div className="between">
            <small className="badge Medium">{daily.topic}</small>
            <span className="row">
              <Timer size={18} />
              20 min
            </span>
          </div>
          <h2>{daily.title}</h2>
          <p>{daily.reason}</p>
          <p>
            {runner
              ? 'Submit your solution to the configured external judge. Your code is sent to that service for testing.'
              : 'No isolated code runner is connected. You can use the timed editor and save your work. Code will stay ungraded.'}
          </p>
          <button className="darkBtn" onClick={() => start('Daily')}>
            <CodeXml />
            {runner ? 'Start coding test' : 'Open timed editor'}
          </button>
        </section>
        <section className="panel">
          <Row
            icon={Check}
            title="Take a graded DSA quiz"
            detail="5 questions · 5 min"
            onClick={() => start('DSA')}
          />
        </section>
      </div>
    )
  const list = page === 'quiz' ? ['SQL', 'OOP'] : ['Mock', 'DSA', 'Java', 'Systems', 'SQL', 'OOP']
  return <RoundPicker {...{ list, data, start, page }} />
}

function RoundPicker({ list, data, start, page }) {
  const [kind, setKind] = useState(list[0])
  const preview = useRef(null)
  const [title, Icon, , detail] = kinds[kind]
  const attempts = data.attempts.filter((a) => a.kind === kind)
  const last = attempts[0]
  const best = Math.max(0, ...attempts.map((a) => a.score))
  return (
    <div className="stack">
      <PageTitle title={page === 'quiz' ? 'SQL & OOP practice' : 'Mock interviews'}>
        Choose a round. After each session, review your answers and try a follow-up aloud.
      </PageTitle>
      <div className="tw-grid tw-items-start tw-gap-5 lg:tw-grid-cols-[1.3fr_1fr] lg:tw-grid-rows-[auto_1fr]">
        <section className="panel lg:tw-row-span-2">
          <div className="between tw-mb-4">
            <h2>Choose a round</h2>
            <small>{list.length} topics</small>
          </div>
          <div className="tw-grid tw-gap-2 sm:tw-grid-cols-2" role="group" aria-label="Round type">
            {list.map((k) => {
              const [label, Symbol, tone, summary] = kinds[k]
              return (
                <button
                  key={k}
                  aria-pressed={k === kind}
                  onClick={() => {
                    setKind(k)
                    if (preview.current.getBoundingClientRect().top < 0)
                      preview.current.scrollIntoView({
                        block: 'center',
                        behavior:
                          document.documentElement.dataset.motion === 'reduced'
                            ? 'instant'
                            : 'smooth',
                      })
                  }}
                  className="tw-relative tw-flex tw-min-w-0 tw-justify-start tw-gap-3 tw-rounded-xl tw-border tw-border-solid tw-border-edge tw-p-3 tw-text-left tw-transition-all hover:tw-bg-raised aria-pressed:tw-border-brand aria-pressed:tw-bg-tint sm:tw-flex-col sm:tw-items-start sm:tw-p-4"
                >
                  <span className={'tile ' + tone}>
                    <Symbol />
                  </span>
                  <span className="tw-min-w-0 tw-pr-4 sm:tw-pr-0">
                    <strong className="tw-block tw-leading-snug">{label}</strong>
                    <small className="tw-mt-1 !tw-text-xs">{summary}</small>
                  </span>
                  {kind === k && (
                    <CheckCircle2 className="tw-absolute tw-right-3 tw-top-3 tw-text-highlight" />
                  )}
                </button>
              )
            })}
          </div>
        </section>
        <div className="tw-grid tw-min-w-0 tw-gap-5 max-lg:tw-row-start-1">
          <section ref={preview} className="nightPanel tw-p-5 sm:tw-p-7">
            <div className="tw-flex tw-items-center tw-gap-2 tw-text-xs tw-font-semibold tw-uppercase tw-tracking-widest tw-text-highlight">
              <Icon size={17} /> {kind === 'Mock' ? '10' : '5'} min · 5 questions
            </div>
            <div key={kind} className="motion-safe:tw-animate-enter">
              <h2 className="tw-mt-4 tw-text-2xl tw-font-bold">{title}</h2>
              <p className="tw-mb-5 tw-text-sm">
                {detail}. Explain your reasoning before choosing an answer.
              </p>
            </div>
            <button className="primary tw-w-full" onClick={() => start(kind)}>
              Start round <ArrowRight />
            </button>
          </section>
        </div>
        <section className="panel lg:tw-col-start-2 lg:tw-row-start-2">
          <h2>Round history</h2>
          {last ? (
            <>
              <div className="tw-my-4 tw-grid tw-grid-cols-3 tw-gap-2">
                {[
                  ['Attempts', attempts.length],
                  ['Latest', last.score + '/' + last.total],
                  ['Best', best + '/5'],
                ].map(([label, value]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <b className="tw-text-xl">{value}</b>
                  </div>
                ))}
              </div>
              {attempts.slice(0, 4).map((a) => (
                <div className="between line" key={a.id}>
                  <small>{nice(a.day)}</small>
                  <strong>
                    {a.score}/{a.total}
                  </strong>
                </div>
              ))}
            </>
          ) : (
            <p className="tw-text-sm">Finish this round to see your scores here.</p>
          )}
        </section>
      </div>
    </div>
  )
}
function readDraft(key) {
  try {
    return localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}
export function Session({ data, test, leave, api, execute, fetchData, busy, error, notify }) {
  const { kind, questions, exercise, until } = test
  const [answers, choose] = useState(questions.map(() => -1)),
    [index, focus] = useState(0),
    [grade, report] = useState(null),
    [time, tick] = useState(test.seconds)
  const [language, select] = useState('Java'),
    [code, write] = useState(''),
    sent = useRef(false),
    container = useRef(null)
  const [mistakesOnly, showMistakes] = useState(false)
  const nextSkipped = answers.findIndex((value, i) => value === -1 && i !== index)
  const q = questions[index],
    key = 'cp.draft.' + (data.user.id || 'local') + '.' + exercise?.title + '.' + language
  useEffect(() => {
    if (exercise) write(readDraft(key))
  }, [key])
  function edit(v) {
    write(v)
    try {
      localStorage.setItem(key, v)
    } catch {}
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }))
    a.download = 'Main.' + { Java: 'java', Python: 'py', 'C++': 'cpp', JavaScript: 'js' }[language]
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  async function finish() {
    if (busy || sent.current || grade) return
    sent.current = true
    await execute(async () => {
      const result = await api(
        'POST',
        '/tests/' + test.id + '/submit',
        exercise ? { language, code } : { answers },
      )
      report(result)
      await fetchData()
    })
    sent.current = false
  }
  useEffect(() => {
    if (grade) return
    const t = setInterval(() => tick(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 300)
    return () => clearInterval(t)
  }, [until, grade])
  useEffect(() => {
    if (!time && !grade && !exercise && !busy && !error) finish()
  }, [time, busy, error, grade])
  useEffect(() => {
    if (container.current) container.current.scrollTop = 0
  }, [grade, index])
  function close() {
    if (grade || !time || confirm('End this session without a score?')) leave()
  }
  return (
    <div
      className="session"
      ref={container}
      role="dialog"
      aria-modal="true"
      aria-label="Practice session"
    >
      <div className="exam stack">
        {!grade && (
          <div className="tw-mb-5 tw-h-1 tw-overflow-hidden tw-rounded-full tw-bg-raised">
            <div
              className="tw-h-full tw-bg-brand tw-transition-[width] tw-duration-300"
              style={{ width: (time / test.seconds) * 100 + '%' }}
            />
          </div>
        )}
        <div className="between">
          <strong>{exercise?.title || kinds[kind][0]}</strong>
          <div className="row">
            <span className="row clock">
              <Clock3 size={18} />
              <span className={time < 60 ? 'danger' : ''}>{formatTime(time)}</span>
            </span>
            <button className="icon" aria-label="End session" onClick={close}>
              <X />
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        {error && !time && !grade && !exercise && (
          <button className="soft" disabled={busy} onClick={finish}>
            Retry submission
          </button>
        )}
        {grade ? (
          <section className="panel stack">
            <small>Session complete</small>
            <h1>
              {grade.score} / {grade.total} correct
            </h1>
            {!exercise && grade.score < grade.total && (
              <div
                className="tw-flex tw-flex-wrap tw-items-center tw-gap-2"
                role="group"
                aria-label="Result filters"
              >
                {[false, true].map((missed) => (
                  <button
                    key={String(missed)}
                    className="soft aria-pressed:!tw-bg-tint aria-pressed:!tw-text-highlight"
                    aria-pressed={mistakesOnly === missed}
                    onClick={() => showMistakes(missed)}
                  >
                    {missed ? 'Missed · ' + (grade.total - grade.score) : 'All answers'}
                  </button>
                ))}
              </div>
            )}
            {exercise ? (
              <>
                {grade.checks.map((r) => (
                  <div className="between line" key={r.number}>
                    Test {r.number}
                    <b>{r.detail}</b>
                  </div>
                ))}
                <p>Reference approach · {grade.tip}</p>
              </>
            ) : (
              questions.map((item, i) =>
                mistakesOnly && answers[i] === grade.feedback[i].answer ? null : (
                  <div className="line reviewAnswer" key={i}>
                    <small>
                      {item.topic} ·{' '}
                      {answers[i] === -1
                        ? 'Skipped'
                        : answers[i] === grade.feedback[i].answer
                          ? 'Correct'
                          : 'Review'}
                    </small>
                    <strong>
                      {i + 1}. {item.prompt}
                    </strong>
                    <p className={answers[i] === grade.feedback[i].answer ? 'ok' : 'danger'}>
                      Your answer — {item.options[answers[i]] || 'Skipped'}
                    </p>
                    <p>Correct answer — {item.options[grade.feedback[i].answer]}</p>
                    <p>{grade.feedback[i].explanation}</p>
                    <p className="followUp">
                      <b>Follow-up</b> {grade.feedback[i].followUp}
                    </p>
                  </div>
                ),
              )
            )}
            <button className="darkBtn" onClick={leave}>
              Done
            </button>
          </section>
        ) : exercise ? (
          <section className="panel stack">
            <h2>{exercise.topic}</h2>
            <p>{exercise.prompt}</p>
            <pre>
              Example input{'\n'}
              {exercise.example[0]}
              {'\n\n'}Expected output{'\n'}
              {exercise.example[1]}
            </pre>
            <label>
              Language
              <select value={language} onChange={(e) => select(e.target.value)}>
                {['Java', 'Python', 'C++', 'JavaScript'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Solution
              <textarea
                className="code"
                value={code}
                spellCheck={false}
                rows={13}
                readOnly={!time}
                placeholder="Read standard input and write standard output. In Java, use class Main."
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            <small>
              {time
                ? 'Drafts are kept in this browser when storage is available.'
                : 'Time is up. Save your work before closing.'}{' '}
              {data.runner
                ? 'Submitting sends code to the configured judge.'
                : 'Runner disconnected. No grade will be assigned.'}
            </small>
            <div className="between">
              <button className="soft" onClick={download} disabled={!code}>
                <Download />
                Save code
              </button>
              {data.runner && time > 0 ? (
                <button className="primary" disabled={busy || !code.trim()} onClick={finish}>
                  Submit code
                </button>
              ) : (
                <button className="darkBtn" onClick={leave}>
                  Finish practice
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="panel stack">
            <div className="row">
              {questions.map((_, i) => (
                <button
                  className={i === index ? 'primary' : answers[i] === -1 ? 'soft' : 'answered'}
                  key={i}
                  aria-current={index === i ? 'step' : undefined}
                  aria-label={
                    'Question ' + (i + 1) + (answers[i] === -1 ? ', unanswered' : ', answered')
                  }
                  onClick={() => focus(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div key={index} className="motion-safe:tw-animate-enter">
              <small>
                {q.topic} · Question {index + 1} of {questions.length}
              </small>
              <h2 className="tw-mt-2 tw-text-xl tw-leading-snug">{q.prompt}</h2>
            </div>
            {q.options.map((text, i) => (
              <label
                className="choice option motion-safe:tw-animate-enter"
                key={index + '-' + i}
                style={{ animationDelay: i * 35 + 'ms' }}
              >
                <input
                  type="radio"
                  name="choice"
                  value={i}
                  checked={answers[index] === i}
                  disabled={!time || busy}
                  onChange={() => choose(answers.map((a, j) => (j === index ? i : a)))}
                />
                {text}
              </label>
            ))}
            <div className="between">
              <button
                className="soft"
                disabled={busy || index === 0}
                onClick={() => focus(index - 1)}
              >
                Previous
              </button>
              {index === questions.length - 1 ? (
                <button disabled={busy || !time} className="darkBtn" onClick={finish}>
                  Submit answers
                </button>
              ) : (
                <button className="primary" onClick={() => focus(index + 1)}>
                  Next
                </button>
              )}
            </div>
            <div className="between wraprow">
              <small>
                {answers.filter((x) => x >= 0).length} of {questions.length} answered
              </small>
              {nextSkipped >= 0 && (index === questions.length - 1 || nextSkipped < index) && (
                <button className="link" onClick={() => focus(nextSkipped)}>
                  Go to unanswered #{nextSkipped + 1}
                </button>
              )}
            </div>
            {index === questions.length - 1 && answers.includes(-1) && (
              <small role="status">Skipped questions count as incorrect.</small>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
