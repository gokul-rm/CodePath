import React, { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Pause, Play, RotateCcw, Orbit } from 'lucide-react'
import { examples } from '../utils/examples'
import { trace } from '../utils/trace'

const example = examples[0]
const { nums, target: initial } = JSON.parse(example.input)
// Layout by array index. Each edge connects a midpoint to the next possible midpoint.
const nodes = [
  [10, 78],
  [23.33, 47],
  [36.67, 78],
  [50, 16],
  [63.33, 78],
  [76.67, 47],
  [90, 78],
]
const edges = [
  [3, 1],
  [3, 5],
  [1, 0],
  [1, 2],
  [5, 4],
  [5, 6],
]

export default function SearchLab({ explore }) {
  const [target, choose] = useState(initial)
  const [step, move] = useState(0)
  const [playing, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const path = useMemo(
    () =>
      trace(example.code, JSON.stringify({ nums, target }))
        .filter((frame) => frame.changed === 'mid')
        .map((frame) => frame.vars.mid),
    [target],
  )
  const current = path[step],
    found = nums[current] === target
  useEffect(() => {
    if (!playing || found) return
    const timer = setTimeout(() => move(step + 1), 1650)
    return () => clearTimeout(timer)
  }, [playing, step, target, found])
  function search(value) {
    choose(value)
    move(0)
    play(true)
  }
  return (
    <section
      className="nightPanel tw-grid tw-items-center tw-gap-2 tw-p-5 sm:tw-px-8 md:tw-grid-cols-[.95fr_1.05fr] lg:tw-px-9"
      aria-label="Interactive binary search"
    >
      <div className="tw-min-w-0 tw-py-1 sm:tw-py-3">
        <div className="tw-flex tw-items-center tw-gap-2 tw-text-[11px] tw-font-bold tw-uppercase tw-tracking-[.17em] tw-text-orange-300">
          <Orbit size={17} />
          Code Space
        </div>
        <h2 className="tw-mt-3 tw-text-[clamp(26px,3vw,40px)] tw-font-bold tw-leading-tight tw-tracking-[-.05em]">
          Binary search
        </h2>
        <p className="tw-mb-5 tw-max-w-sm tw-text-sm">
          Pick a number to see how the search finds it.
        </p>
        <button className="primary" onClick={() => explore(target)}>
          Explore in Code Space <ArrowUpRight />
        </button>
      </div>
      <div className="tw-mx-auto tw-w-full tw-max-w-[470px]">
        <div className="tw-relative tw-aspect-[2.24] tw-w-full">
          <svg
            className="tw-absolute tw-inset-0 tw-h-full tw-w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {edges.map(([a, b]) => {
              const on = path.includes(b) && path.indexOf(b) <= step
              return (
                <g key={b}>
                  <line
                    x1={nodes[a][0]}
                    y1={nodes[a][1]}
                    x2={nodes[b][0]}
                    y2={nodes[b][1]}
                    vectorEffect="non-scaling-stroke"
                    stroke="#7394c5"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  {on && (
                    <line
                      x1={nodes[a][0]}
                      y1={nodes[a][1]}
                      x2={nodes[b][0]}
                      y2={nodes[b][1]}
                      stroke="#ffc170"
                      strokeWidth="1.05"
                      pathLength="1"
                      strokeDasharray="1"
                      className="motion-safe:tw-animate-draw"
                    />
                  )}
                </g>
              )
            })}
          </svg>
          {nums.map((v, i) => {
            const active = current === i,
              seen = path.slice(0, step).includes(i)
            return (
              <button
                key={v}
                onClick={() => search(v)}
                aria-label={'Find ' + v}
                aria-pressed={v === target}
                style={{
                  left: nodes[i][0] + '%',
                  top: nodes[i][1] + '%',
                  transform: 'translate(-50%,-50%)',
                }}
                className={
                  'tw-absolute tw-h-[clamp(34px,4vw,48px)] tw-w-[clamp(34px,4vw,48px)] tw-rounded-full tw-border tw-border-solid tw-font-mono tw-text-base tw-font-bold tw-transition-all tw-duration-500 hover:tw-border-white hover:tw-ring-4 hover:tw-ring-white/20 ' +
                  (active
                    ? found
                      ? 'tw-border-emerald-100 tw-bg-emerald-300 tw-text-emerald-950 tw-shadow-[0_0_28px_#58efb58c]'
                      : 'tw-border-orange-100 tw-bg-orange-300 tw-text-orange-950 tw-shadow-[0_0_28px_#ffb25785]'
                    : seen
                      ? 'tw-border-orange-300 tw-bg-[#352b26] tw-text-orange-200'
                      : 'tw-border-[#6683ae] tw-bg-[#142746] tw-text-blue-50')
                }
              >
                {v}
              </button>
            )
          })}
        </div>
        <div className="tw-flex tw-min-h-10 tw-items-center tw-justify-center tw-gap-3 tw-rounded-xl tw-border tw-border-solid tw-border-white/15 tw-bg-[#060f21]/75 tw-px-3 tw-text-sm tw-backdrop-blur-md">
          <span className="tw-text-slate-300">
            Find <b>{target}</b>
          </span>
          <span className="tw-h-4 tw-w-px tw-bg-white/25" />
          <span
            key={current}
            className="tw-font-mono tw-text-orange-200 motion-safe:tw-animate-enter"
          >
            {found
              ? 'Index ' + current + ' found'
              : nums[current] < target
                ? nums[current] + ' < ' + target + ' → right'
                : nums[current] + ' > ' + target + ' → left'}
          </span>
          <button
            className="tw-h-9 tw-w-8 tw-text-white"
            aria-label={found ? 'Replay search' : playing ? 'Pause search' : 'Resume search'}
            onClick={() => {
              if (found) {
                move(0)
                play(true)
              } else play(!playing)
            }}
          >
            {found ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
        </div>
      </div>
    </section>
  )
}
