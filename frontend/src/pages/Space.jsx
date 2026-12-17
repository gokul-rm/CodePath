import { ThemeSwitch, useAppearance } from '../components/Appearance'
import React, { useEffect, useRef, useState, useMemo } from 'react'
import {
  Play,
  Pause,
  StepBack,
  StepForward,
  RotateCcw,
  Pencil,
  CodeXml,
  X,
  PanelRight,
  Maximize,
  Minimize,
  ChevronDown,
  ChevronLeft,
  GitFork,
  Layers,
  CircleHelp,
  Check,
  Target,
  ArrowLeftRight,
  ChartColumn,
  Sigma,
  SkipForward,
} from 'lucide-react'
import { trace, suggestInputs } from '../utils/trace.js'
import { examples } from '../utils/examples.js'
import { explain, findSearch } from '../utils/explain.js'
import Theater, { NightSky } from '../components/Theater.jsx'
import '../theater.css'

function Timeline({ frames, pos, search, onSelect }) {
  const ref = useRef(null)
  const events = useMemo(
    () =>
      frames.map((frame, i) => ({
        line: frame.at,
        title: explain(frames, i, search)[0],
      })),
    [frames, search],
  )
  useEffect(() => {
    const list = ref.current,
      active = list.children[pos]
    if (active) list.scrollTop = active.offsetTop - list.clientHeight / 3
  }, [pos])
  return (
    <div
      ref={ref}
      className="tw-relative tw-flex-1 tw-overflow-auto tw-pr-1"
      aria-label="Execution history"
    >
      {events.map(({ title, line }, i) => (
        <button
          key={i}
          aria-current={pos === i ? 'step' : undefined}
          className="tw-mb-1 tw-flex tw-w-full tw-justify-start tw-rounded-xl tw-p-3 tw-text-left aria-[current=step]:tw-bg-tint aria-[current=step]:!tw-text-highlight"
          onClick={() => onSelect(i)}
        >
          <span className="tw-w-7 tw-shrink-0 tw-font-mono tw-text-xs tw-text-muted">{i + 1}</span>
          <span className="tw-min-w-0 tw-flex-1 tw-whitespace-normal tw-break-words">{title}</span>
          <span className="tw-font-mono tw-text-xs tw-text-muted">L{line}</span>
        </button>
      ))}
    </div>
  )
}

function Listing({ code, line, frames, pos, onSelect }) {
  const visits = useMemo(() => {
    const map = new Map()
    frames.forEach((f, i) => {
      if (!map.has(f.at)) map.set(f.at, [])
      map.get(f.at).push(i)
    })
    return map
  }, [frames])
  const viewport = useRef(null)
  useEffect(() => {
    const box = viewport.current,
      active = box.children[line - 1]
    if (
      active &&
      (active.offsetTop < box.scrollTop ||
        active.offsetTop + active.offsetHeight > box.scrollTop + box.clientHeight)
    )
      box.scrollTop = active.offsetTop - box.clientHeight / 3
  }, [line])
  return (
    <div
      className="spaceListing"
      ref={viewport}
      tabIndex={0}
      aria-label="Code with current line highlighted"
    >
      {code.split('\n').map((text, i) => (
        <div key={i} className={i + 1 === line ? 'current' : ''}>
          <span aria-hidden="true">{i + 1}</span>
          {visits.has(i + 1) ? (
            <button
              className="!tw-font-mono !tw-text-inherit hover:tw-underline"
              title="Jump to the next execution of this line"
              onClick={() => {
                const steps = visits.get(i + 1)
                onSelect(steps.find((step) => step > pos) ?? steps[0])
              }}
            >
              <code>{text || ' '}</code>
            </button>
          ) : (
            <code>{text || ' '}</code>
          )}
        </div>
      ))}
    </div>
  )
}

export default function Space({ snippet, clearSnippet, go, searchTarget }) {
  const { prefs, change, quiet, osQuiet } = useAppearance()
  const first = useMemo(() => {
    const example = examples[0]
    return searchTarget == null
      ? example
      : {
          ...example,
          input: JSON.stringify({ ...JSON.parse(example.input), target: searchTarget }),
        }
  }, [searchTarget])
  const [history, showHistory] = useState(false)
  const [which, select] = useState(snippet ? 'custom' : '0')
  const [code, write] = useState(snippet || first.code)
  const [input, enter] = useState(snippet ? suggestInputs(snippet) : first.input)
  const [frames, setFrames] = useState(() => (snippet ? [] : trace(first.code, first.input)))
  const [pos, seek] = useState(snippet ? 0 : searchTarget == null ? 6 : 4)
  const [playing, play] = useState(() => !snippet && !quiet)
  const [speed, setSpeed] = useState(1)
  const [issue, warn] = useState('')
  const [editing, edit] = useState(!!snippet)
  const [source, toggleSource] = useState(false)
  const [restore, save] = useState(null)
  const frame = frames[pos],
    end = frames.length - 1
  const search = useMemo(() => findSearch(frames), [frames])
  const stage = useRef(null)
  const [diagram, setDiagram] = useState(false)
  const [expand, setExpand] = useState(false)
  const [picker, setPicker] = useState(false)
  const [help, setHelp] = useState(false)
  const [errorBar, setErrorBar] = useState('')
  useEffect(() => {
    if (quiet) play(false)
  }, [quiet])
  const passes = useMemo(
    () =>
      frames.reduce((a, f, i) => {
        if (f.action === 'Loop' && f.flow.pass && f.laps.length === 1) a.push(i)
        return a
      }, []),
    [frames],
  )
  useEffect(() => {
    const change = () => setExpand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  async function fullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    if (expand) {
      setExpand(false)
      return
    }
    try {
      await stage.current.requestFullscreen()
    } catch {
      setExpand(true)
    }
  }
  function leave() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    go('dashboard')
  }
  function retarget(target) {
    try {
      const args = JSON.parse(input)
      if (!Object.hasOwn(args, 'target')) {
        begin(false)
        return
      }
      const json = JSON.stringify({ ...args, target })
      const seq = trace(code, json)
      enter(json)
      setFrames(seq)
      seek(0)
      play(!quiet)
      setErrorBar('')
    } catch (e) {
      play(false)
      setErrorBar(e.message)
    }
  }
  function reveal() {
    play(false)
    showHistory(false)
    toggleSource(true)
  }
  function dismiss() {
    if (picker) setPicker(false)
    else if (help) setHelp(false)
    else if (editing) restore ? cancel() : leave()
    else if (source) toggleSource(false)
    else if (expand && !document.fullscreenElement) setExpand(false)
  }
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (snippet) clearSnippet()
  }, [snippet])
  useEffect(() => {
    if (!playing || editing || picker || help) return
    if (pos >= end) {
      play(false)
      return
    }
    const timer = setTimeout(
      () => seek(pos + 1),
      (frame.flow.pass !== undefined ? 3100 : 2200) / speed,
    )
    return () => clearTimeout(timer)
  }, [playing, speed, pos, end, frame, editing, picker, help])
  function jump(n) {
    play(false)
    seek(n)
  }
  function toggle() {
    if (pos === end) {
      seek(0)
      play(true)
    } else play(!playing)
  }
  useEffect(() => {
    if (editing || picker || help) return
    function keys(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
        return
      if (e.key === 'f') {
        fullscreen()
        return
      }
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return
      if (e.key === 'ArrowLeft') jump(Math.max(0, pos - 1))
      else if (e.key === 'ArrowRight') jump(Math.min(end, pos + 1))
      else if (e.key === ' ') toggle()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [editing, pos, end, playing, picker, help, expand])
  function begin(blank) {
    play(false)
    warn('')
    setPicker(false)
    if (frames.length) save({ which, code, input })
    if (blank) {
      write('')
      enter('{}')
      select('custom')
    }
    edit(true)
  }
  function cancel() {
    select(restore.which)
    write(restore.code)
    enter(restore.input)
    edit(false)
    warn('')
  }
  function load(id) {
    setPicker(false)
    setErrorBar('')
    setDiagram(false)
    if (id === 'custom') {
      begin(true)
      return
    }
    const example = examples[id]
    select(id)
    write(example.code)
    enter(example.input)
    setFrames(trace(example.code, example.input))
    seek(0)
    warn('')
    edit(false)
    play(!quiet)
  }
  function run() {
    try {
      const sequence = trace(code, input)
      setFrames(sequence)
      seek(0)
      warn('')
      edit(false)
      play(sequence.length > 1 && !quiet)
      toggleSource(false)
      setErrorBar('')
      requestAnimationFrame(() => stage.current?.scrollIntoView({ block: 'nearest' }))
    } catch (e) {
      warn(e.message)
    }
  }
  const sourceChanged = code !== examples[which]?.code
  const [title, language] = examples[which]?.title.split(' · ') || ['Your code', '']
  const onPass = passes.findLastIndex((i) => i <= pos)
  function selectStep(n) {
    jump(n)
    if (matchMedia('(max-width: 900px)').matches) toggleSource(false)
  }
  const seekTo = (n) => jump(Math.max(0, Math.min(end, n)))
  return (
    <div
      className={
        'codeSpace cinema' +
        (expand ? ' expanded' : '') +
        (quiet ? ' quiet' : '') +
        (playing ? ' streaming' : '')
      }
      ref={stage}
      style={{ '--travel': 0.69 / speed + 's', '--percent': (100 * pos) / Math.max(1, end) + '%' }}
    >
      {prefs.scenery && <NightSky />}
      <div className="filmBar">
        <div className="filmBrand">
          <button aria-label="Back to CodePath" title="Back to CodePath" onClick={leave}>
            <ChevronLeft />
          </button>
          <CodeXml />
          <strong>Code Space</strong>
        </div>
        <button
          className="chooseScene"
          aria-expanded={picker}
          aria-label="Choose example"
          onClick={() => {
            play(false)
            setPicker(!picker)
          }}
        >
          <span>{title}</span>
          {language && <small>{language}</small>}
          <ChevronDown />
        </button>
        <div className="filmTools">
          <button
            aria-label="Edit code and inputs"
            title="Edit code and inputs"
            onClick={() => begin(false)}
          >
            <Pencil />
          </button>
          <button className="newCode" onClick={() => begin(true)}>
            <CodeXml />
            Paste code
          </button>
          <button
            aria-label={expand ? 'Exit full screen' : 'Full screen'}
            title={expand ? 'Exit full screen' : 'Full screen (F)'}
            onClick={fullscreen}
          >
            {expand ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      {picker && (
        <>
          <button
            className="menuMask"
            aria-label="Close examples"
            onClick={() => setPicker(false)}
          />
          <section className="scenePicker">
            <small>Choose an example</small>
            {examples.map((item, i) => {
              const Icon = [Target, ArrowLeftRight, ChartColumn, Sigma][i]
              return (
                <button
                  key={item.title}
                  aria-current={which === String(i) ? 'true' : undefined}
                  onClick={() => load(String(i))}
                >
                  <Icon />
                  <span>
                    <b>{item.title.split(' · ')[0]}</b>
                    <small>
                      {
                        [
                          'Narrow a sorted array',
                          'Swap values from both ends',
                          'Find the largest sum of consecutive values',
                          'Add one item at a time',
                        ][i]
                      }
                    </small>
                  </span>
                  {which === String(i) && <Check />}
                </button>
              )
            })}
            <button
              className="pickerHelp"
              onClick={() => {
                setPicker(false)
                setHelp(true)
              }}
            >
              <CircleHelp />
              Help and settings
            </button>
          </section>
        </>
      )}
      {frame && (
        <div className={'filmMain ' + (source ? 'drawerOpen' : '')}>
          <div className="filmCenter">
            <Theater
              {...{ frames, pos, search, code, playing, diagram, retarget, jump, showCode: reveal }}
            />
            {errorBar && (
              <button className="filmError" onClick={() => begin(false)}>
                {errorBar} Edit inputs
              </button>
            )}
          </div>
          {source && (
            <section className="filmDrawer">
              <div className="between">
                <div className="tw-flex tw-rounded-xl tw-bg-raised tw-p-1">
                  {['Source', 'Steps'].map((label, i) => (
                    <button
                      key={label}
                      aria-pressed={history === !!i}
                      className="tw-rounded-lg tw-px-3 tw-py-2 aria-pressed:tw-bg-surface"
                      onClick={() => showHistory(!!i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  className="icon"
                  aria-label="Close source code"
                  onClick={() => toggleSource(false)}
                >
                  <X />
                </button>
              </div>
              {history ? (
                <Timeline {...{ frames, pos, search }} onSelect={selectStep} />
              ) : (
                <>
                  <small>Select a line to jump to its next execution.</small>
                  <Listing code={code} line={frame.at} {...{ frames, pos }} onSelect={selectStep} />
                  <div className="between">
                    <strong>Inputs</strong>
                    <button className="soft" onClick={() => begin(false)}>
                      <Pencil />
                      Edit
                    </button>
                  </div>
                  <code>{input}</code>
                  {!!frame.output.length && (
                    <>
                      <strong>Console</strong>
                      <code>{frame.output.join('\n')}</code>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      )}
      {frame && (
        <div className="player">
          <div className="playerLine">
            <div className="currentLine">
              <button title="Show source code" onClick={reveal}>
                L{frame.at}
              </button>
              <code key={pos}>{code.split('\n')[frame.at - 1]?.trim()}</code>
            </div>
            <div className="chapterButtons">
              {passes.length > 0 && (
                <select
                  aria-label="Jump to a loop pass"
                  value={onPass < 0 ? 'start' : String(onPass)}
                  onChange={(e) =>
                    jump(e.target.value === 'start' ? 0 : passes[Number(e.target.value)])
                  }
                >
                  <option value="start">Start</option>
                  {passes.map((p, i) => (
                    <option key={p} value={String(i)}>
                      Pass {i + 1}
                    </option>
                  ))}
                </select>
              )}
              <span>
                Step {pos + 1} of {frames.length}
              </span>
            </div>
          </div>
          <div className="filmSeek">
            <div className="filmTrack">
              <b />
              {passes.length <= 28 &&
                passes.map((p) => <i key={p} style={{ left: (100 * p) / end + '%' }} />)}
            </div>
            <input
              type="range"
              aria-label="Execution step"
              min={0}
              max={end}
              value={pos}
              onChange={(e) => jump(+e.target.value)}
            />
          </div>
          <div className="playRow">
            <div className="switchView">
              <button
                aria-label="Animation"
                title="Animation"
                aria-pressed={!diagram}
                onClick={() => setDiagram(false)}
              >
                <Layers />
                <span>Animation</span>
              </button>
              <button
                aria-label="Flowchart"
                title="Flowchart"
                aria-pressed={diagram}
                onClick={() => setDiagram(true)}
              >
                <GitFork />
                <span>Flowchart</span>
              </button>
            </div>
            <div className="playerControls">
              <button aria-label="Restart" title="Restart" onClick={() => jump(0)}>
                <RotateCcw />
              </button>
              <button
                aria-label="Previous step"
                title="Previous step"
                disabled={!pos}
                onClick={() => seekTo(pos - 1)}
              >
                <StepBack />
              </button>
              <button
                className="playOrb"
                aria-label={playing ? 'Pause' : pos === end ? 'Replay' : 'Play'}
                title={playing ? 'Pause' : pos === end ? 'Replay' : 'Play'}
                onClick={toggle}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : pos === end ? (
                  <RotateCcw />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <button
                aria-label="Next step"
                title="Next step"
                disabled={pos === end}
                onClick={() => seekTo(pos + 1)}
              >
                <StepForward />
              </button>
              <button
                aria-label="Jump to result"
                title="Jump to result"
                disabled={pos === end}
                onClick={() => jump(end)}
              >
                <SkipForward />
              </button>
            </div>
            <div className="playOptions">
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => setSpeed(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
              <button
                aria-label="Code"
                title="Show code"
                aria-pressed={source}
                onClick={() => {
                  play(false)
                  toggleSource(!source)
                }}
              >
                <PanelRight />
                <span>Code</span>
              </button>
              <button
                aria-label="Help and settings"
                title="Help and settings"
                onClick={() => {
                  play(false)
                  setHelp(true)
                }}
              >
                <CircleHelp />
              </button>
            </div>
          </div>
        </div>
      )}
      {editing && (
        <div className="cinemaOverlay" role="dialog" aria-modal="true" aria-label="Code editor">
          <section className="panel flowEditor">
            <div className="between">
              <h2>{code ? 'Edit code and inputs' : 'Paste your code'}</h2>
              <button
                className="icon"
                aria-label="Cancel editing"
                onClick={restore ? cancel : leave}
              >
                <X />
              </button>
            </div>
            <p>
              Paste a Java or JavaScript function. Check the suggested inputs, then watch how each
              value moves through your code.
            </p>
            <textarea
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  if (sourceChanged) select('custom')
                  run()
                }
              }}
              autoFocus
              className="spaceEditor"
              aria-label="Code to visualise"
              value={code}
              spellCheck={false}
              onChange={(e) => {
                const text = e.target.value
                if (!code.trim() || e.nativeEvent.inputType === 'insertFromPaste')
                  enter(suggestInputs(text))
                write(text)
                warn('')
              }}
              placeholder={
                'function total(numbers) {\n  let sum = 0;\n  for (const n of numbers) {\n    sum += n;\n  }\n  return sum;\n}'
              }
            />
            <label>
              Inputs{' '}
              <small>
                Use JSON with the same names as your parameters. For code without parameters, use{' '}
                {'{}'}.
              </small>
              <textarea
                aria-label="Function inputs"
                value={input}
                spellCheck={false}
                rows={2}
                onChange={(e) => {
                  enter(e.target.value)
                  warn('')
                }}
              />
            </label>
            {issue && (
              <p role="alert" className="warn">
                {issue}
              </p>
            )}
            <div className="between wraprow">
              <button
                className="primary"
                disabled={!code.trim()}
                onClick={() => {
                  if (sourceChanged) select('custom')
                  run()
                }}
              >
                <Play />
                Visualise code
              </button>
              <button className="soft" onClick={() => load('1')}>
                Load example
              </button>
            </div>
          </section>
        </div>
      )}
      {help && (
        <div
          className="cinemaOverlay"
          role="dialog"
          aria-modal="true"
          aria-label="Help and settings"
        >
          <section className="panel filmGuide">
            <div className="between">
              <h2>How to use Code Space</h2>
              <button className="icon" aria-label="Close help" onClick={() => setHelp(false)}>
                <X />
              </button>
            </div>
            <p>
              Choose a scene at the top, or paste your own Java or JavaScript. Switch between
              Animation and Flowchart at any point. Open Code to follow the active line or select
              Steps to jump to any operation.
            </p>
            <p>
              Click a binary search tile to change the target. For other arrays, select a tile to
              find the next step that uses it.
            </p>
            <div className="hotkeys">
              <kbd>Space</kbd> Play or pause <kbd>←</kbd>
              <kbd>→</kbd> Step <kbd>F</kbd> Full screen
            </div>
            <label className="choice">
              <input
                type="checkbox"
                checked={quiet}
                disabled={osQuiet}
                onChange={(e) => change({ quiet: e.target.checked })}
              />
              Reduce motion and start paused
            </label>
            <label className="choice">
              <input
                type="checkbox"
                checked={prefs.scenery}
                onChange={(e) => change({ scenery: e.target.checked })}
              />
              Show landscape
            </label>
            <div className="between">
              <strong>Theme</strong>
              <ThemeSwitch />
            </div>
            <details>
              <summary>Supported code and privacy</summary>
              <p>
                Runs locally in this tab. Use one function, numbers, booleans, flat arrays,
                conditions, loops, basic Math operations and console output. The simulator does not
                compile arbitrary programs. Strings, recursion, helper calls and nested arrays are
                unsupported. The limits are 100 values per array and 1,000 steps. Leaving clears the
                code.
              </p>
            </details>
          </section>
        </div>
      )}
    </div>
  )
}
