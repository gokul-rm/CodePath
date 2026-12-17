import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'

const Appearance = createContext(null)
const key = 'cp.appearance.1'
const themes = [
  ['light', 'White', Sun],
  ['dark', 'Black', Moon],
  ['system', 'System', Monitor],
]
const tones = [
  ['forest', 'Forest', '#44775b'],
  ['clay', 'Clay', '#b05d40'],
  ['ochre', 'Ochre', '#ae7926'],
  ['ink', 'Ink', '#7c7c7c'],
]
const defaults = { theme: 'system', tone: 'forest', dense: false, quiet: false, scenery: true }
function readPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}') || {}
    const prev = raw.theme || localStorage.getItem('cp.view.v2')
    return {
      theme: themes.some(([v]) => v === prev) ? prev : 'system',
      tone: tones.some(([v]) => v === raw.tone) ? raw.tone : defaults.tone,
      dense: raw.dense === true,
      quiet: raw.quiet === true,
      scenery: raw.scenery !== false,
    }
  } catch {
    return defaults
  }
}
function useMedia(query) {
  const [match, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const changed = () => set(media.matches)
    changed()
    media.addEventListener('change', changed)
    return () => media.removeEventListener('change', changed)
  }, [query])
  return match
}
export function AppearanceProvider({ children }) {
  const [prefs, setPrefs] = useState(readPrefs)
  const osDark = useMedia('(prefers-color-scheme: dark)')
  const osQuiet = useMedia('(prefers-reduced-motion: reduce)')
  const dark = prefs.theme === 'system' ? osDark : prefs.theme === 'dark'
  const quiet = prefs.quiet || osQuiet
  function change(patch) {
    setPrefs((old) => ({ ...old, ...patch }))
  }
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.dataset.tone = prefs.tone
    root.dataset.density = prefs.dense ? 'compact' : 'regular'
    root.dataset.motion = quiet ? 'reduced' : 'normal'
    root.dataset.scene = prefs.scenery ? 'landscape' : 'plain'
    try {
      localStorage.setItem(key, JSON.stringify(prefs))
    } catch {}
  }, [prefs, dark, quiet])
  return (
    <Appearance.Provider value={{ prefs, change, dark, quiet, osQuiet }}>
      {children}
    </Appearance.Provider>
  )
}
export const useAppearance = () => useContext(Appearance)

export function ThemeSwitch({ compact = false }) {
  const { dark, change } = useAppearance()
  return (
    <button
      type="button"
      className="themeSwitch tw-flex tw-h-9 tw-items-center tw-gap-2 tw-rounded-lg tw-border tw-border-solid tw-border-edge tw-bg-surface tw-px-2.5 tw-text-sm tw-text-text hover:tw-bg-raised"
      aria-label={dark ? 'Light mode' : 'Dark mode'}
      title={'Switch to ' + (dark ? 'white' : 'black')}
      onClick={() => change({ theme: dark ? 'light' : 'dark' })}
    >
      {dark ? <Moon /> : <Sun />}
      {!compact && <span className="tw-hidden lg:tw-inline">{dark ? 'Black' : 'White'}</span>}
    </button>
  )
}

export function AppearanceSettings() {
  const { prefs, change, quiet, osQuiet } = useAppearance()
  return (
    <section className="panel tw-grid tw-gap-5" aria-label="Appearance">
      <div className="between">
        <h2>Appearance</h2>
        <button type="button" className="link tw-text-xs" onClick={() => change(defaults)}>
          Restore defaults
        </button>
      </div>
      <div role="group" aria-label="Theme" className="tw-grid tw-grid-cols-3 tw-gap-2">
        {themes.map(([value, name, Icon]) => (
          <button
            type="button"
            key={value}
            onClick={() => change({ theme: value })}
            aria-pressed={prefs.theme === value}
            className="tw-flex tw-flex-col tw-gap-2 tw-rounded-xl tw-border tw-border-solid tw-border-edge tw-p-2 hover:tw-bg-raised aria-pressed:tw-border-highlight aria-pressed:tw-bg-tint"
          >
            <span
              className="tw-flex tw-h-14 tw-w-full tw-overflow-hidden tw-rounded-md tw-border tw-border-solid tw-border-edge"
              aria-hidden="true"
            >
              {(value === 'system' ? ['light', 'dark'] : [value]).map((color) => (
                <span
                  key={color}
                  className={
                    'tw-flex tw-flex-1 tw-items-stretch tw-gap-1 tw-p-1.5 ' +
                    (color === 'light' ? 'tw-bg-white tw-text-black' : 'tw-bg-black tw-text-white')
                  }
                >
                  <span className="tw-w-1/4 tw-rounded-sm tw-bg-current tw-opacity-15" />
                  <span className="tw-flex tw-flex-1 tw-flex-col tw-gap-1 tw-py-1">
                    <span className="tw-h-1 tw-w-2/3 tw-rounded-full tw-bg-current" />
                    <span className="tw-h-1 tw-rounded-full tw-bg-current tw-opacity-20" />
                    <span className="tw-mt-auto tw-h-2 tw-w-1/2 tw-rounded-sm tw-bg-brand" />
                  </span>
                </span>
              ))}
            </span>
            <span className="tw-flex tw-items-center tw-gap-1.5 tw-text-xs sm:tw-text-sm">
              <Icon />
              {name}
            </span>
          </button>
        ))}
      </div>
      <div>
        <strong className="tw-text-sm">Accent colour</strong>
        <div
          className="tw-mt-2 tw-grid tw-grid-cols-2 tw-gap-2 sm:tw-grid-cols-4"
          role="group"
          aria-label="Accent colour"
        >
          {tones.map(([value, label, color]) => (
            <button
              type="button"
              key={value}
              onClick={() => change({ tone: value })}
              aria-pressed={prefs.tone === value}
              className="tw-h-10 tw-rounded-lg tw-border tw-border-solid tw-border-edge tw-text-sm hover:tw-bg-raised aria-pressed:tw-border-highlight aria-pressed:tw-bg-tint"
            >
              <span
                style={{ backgroundColor: color }}
                className="tw-grid tw-h-5 tw-w-5 tw-place-items-center tw-rounded-full tw-text-white"
              >
                {prefs.tone === value && <Check />}
              </span>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="tw-grid tw-gap-3">
        {[
          ['dense', 'Compact lists', 'Fit more problems and practice tasks on screen.'],
          [
            'quiet',
            'Reduce motion',
            osQuiet
              ? 'Your device has reduced motion enabled.'
              : 'Skip transitions and start visualisations paused.',
          ],
          ['scenery', 'Code Space landscape', 'Show the mountain illustration behind the trace.'],
        ].map(([id, title, hint]) => (
          <label
            className="!tw-flex !tw-flex-row tw-items-center tw-justify-between tw-gap-3 tw-border-t tw-border-edge tw-pt-3"
            key={id}
          >
            <span>
              <strong className="tw-text-sm">{title}</strong>
              <small className="tw-mt-0.5">{hint}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="preferenceSwitch"
              aria-label={title}
              checked={id === 'quiet' ? quiet : prefs[id]}
              disabled={id === 'quiet' && osQuiet}
              onChange={(e) => change({ [id]: e.target.checked })}
            />
          </label>
        ))}
      </div>
    </section>
  )
}
