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
  return (
    <div className="stack">
      <PageTitle title={page === 'quiz' ? 'SQL & OOP practice' : 'Mock interviews'}>
        Solve five real-world scenarios. After each round, review the reasoning and practise a follow-up aloud.
      </PageTitle>
      <div className="grid2 top">
        <section className="panel list">
          <h2>Choose a round</h2>
          {list.map((k) => {
            const [title, icon, tone, detail] = kinds[k]
            return (
              <Row
                key={k}
                {...{ title, icon, tone }}
                detail={detail + ' · ' + (k === 'Mock' ? '10' : '5') + ' min'}
                onClick={() => start(k)}
              />
            )
          })}
        </section>
        <section className="panel">
          <h2>Recent results</h2>
          {data.attempts.filter((a) => list.includes(a.kind)).length === 0 && (
            <p>Complete a round to record your first result.</p>
          )}
          {data.attempts
            .filter((a) => list.includes(a.kind))
            .slice(0, 8)
            .map((a) => (
              <div key={a.id} className="between line">
                <span>
                  {a.kind} · {nice(a.day)}
                </span>
                <b>
                  {a.score}/{a.total}
                </b>
              </div>
            ))}
          {page === 'interview' && (
            <>
              <h3>Rehearse aloud</h3>
              <p>
                Explain your approach before choosing an answer. Discuss an edge case, the cost and
                one alternative. Only selected answers are graded.
              </p>
            </>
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
    <div className="session" ref={container} role="dialog" aria-modal="true" aria-label="Practice session">
      <div className="exam stack">
        <div className="between">
          <strong>{exercise?.title || kinds[kind][0]}</strong>
          <div className="row">
            <span className="row clock">
              <Clock3 size={18} />
              {formatTime(time)}
            </span>
            <button className="icon" aria-label="End session" onClick={close}>
              <X />
            </button>
          </div>
        </div>
        {error && <p role="alert" className="warn">{error}</p>}
        {error && !time && !grade && !exercise && (
          <button className="soft" disabled={busy} onClick={finish}>Retry submission</button>
        )}
        {grade ? (
          <section className="panel stack">
            <small>Session complete</small>
            <h1>
              {grade.score} / {grade.total} correct
            </h1>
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
              questions.map((item, i) => (
                <div className="line reviewAnswer" key={i}>
                  <small>{item.topic} · {answers[i] === -1 ? 'Skipped' : answers[i] === grade.feedback[i].answer ? 'Correct' : 'Review'}</small>
                  <strong>
                    {i + 1}. {item.prompt}
                  </strong>
                  <p className={answers[i] === grade.feedback[i].answer ? 'ok' : 'danger'}>
                    Your answer — {item.options[answers[i]] || 'Skipped'}
                  </p>
                  <p>Correct answer — {item.options[grade.feedback[i].answer]}</p>
                  <p>{grade.feedback[i].explanation}</p>
                  <p className="followUp"><b>Follow-up</b> {grade.feedback[i].followUp}</p>
                </div>
              ))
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
                  onClick={() => focus(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div><small>{q.topic} · Question {index + 1} of {questions.length}</small>
            <h2 style={{marginTop:8}}>{q.prompt}</h2></div>
            {q.options.map((text, i) => (
              <label className="choice option" key={i}>
                <input
                  type="radio"
                  name="choice" value={i}
                  checked={answers[index] === i}
                  disabled={!time || busy}
                  onChange={() => choose(answers.map((a, j) => (j === index ? i : a)))}
                />
                {text}
              </label>
            ))}
            <div className="between">
              <button className="soft" disabled={busy || index === 0} onClick={() => focus(index - 1)}>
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
            <small>
              {answers.filter((x) => x >= 0).length} of {questions.length} answered · Skipped
              questions count as incorrect.
            </small>
          </section>
        )}
      </div>
    </div>
  )
}
