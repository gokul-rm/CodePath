import React, { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Search, X, Settings } from 'lucide-react'

export default function QuickFind({ groups, go, data, open, disabled }) {
  const dialog = useRef(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  function show() {
    setQuery('')
    setIndex(0)
    dialog.current.showModal()
  }
  useEffect(() => {
    function shortcut(event) {
      if (!disabled && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (dialog.current.open) dialog.current.close()
        else show()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [disabled])
  const entries = [
    ...groups.flatMap(([group, ...items]) =>
      items.map(([id, name, icon]) => ({ id, name, icon, group, act: () => go(id) })),
    ),
    {
      id: 'settings',
      name: 'Settings',
      icon: Settings,
      group: 'Workspace',
      act: () => go('settings'),
    },
    ...data.problems.map((item) => ({
      id: 'problem-' + item.id,
      name: item.title,
      group: item.topic,
      icon: BookOpen,
      act: () => open({ type: 'review', item }),
    })),
  ]
    .filter((item) =>
      (item.name + ' ' + item.group).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .slice(0, 40)
  function choose(entry) {
    if (!entry) return
    dialog.current.close()
    entry.act()
  }
  return (
    <>
      <button
        className="tw-h-9 tw-w-9 tw-rounded-xl tw-text-muted hover:tw-bg-raised xl:tw-w-auto xl:tw-border xl:tw-border-solid xl:tw-border-edge xl:tw-bg-surface xl:tw-px-3"
        aria-label="Search workspace"
        title="Search workspace (Ctrl / ⌘ K)"
        onClick={show}
      >
        <Search />
        <span className="tw-hidden tw-text-sm xl:tw-inline">Search</span>
        <kbd className="navKey tw-hidden xl:tw-inline">
          {/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search workspace"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
        className="tw-mx-auto tw-mt-[12dvh] tw-w-[min(560px,92vw)] tw-overflow-hidden tw-rounded-2xl tw-border tw-border-solid tw-border-edge tw-bg-surface tw-p-0 tw-text-text tw-shadow-2xl backdrop:tw-bg-slate-950/65 backdrop:tw-backdrop-blur-sm"
      >
        <div className="tw-flex tw-items-center tw-gap-3 tw-border-b tw-border-edge tw-p-4">
          <Search size={20} />
          <input
            autoFocus
            aria-label="Find pages or problems"
            placeholder="Find a page or saved problem"
            value={query}
            className="!tw-min-w-0 !tw-flex-1 !tw-border-0 !tw-bg-transparent !tw-p-0 !tw-shadow-none !tw-outline-none"
            onChange={(e) => {
              setQuery(e.target.value)
              setIndex(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') choose(entries[index])
              if (!entries.length || !['ArrowUp', 'ArrowDown'].includes(e.key)) return
              e.preventDefault()
              const next =
                (index + (e.key === 'ArrowUp' ? -1 : 1) + entries.length) % entries.length
              setIndex(next)
              dialog.current
                .querySelectorAll('[data-result]')
                [next]?.scrollIntoView({ block: 'nearest' })
            }}
          />
          <button className="icon" aria-label="Close search" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        <div className="tw-max-h-[55dvh] tw-overflow-auto tw-p-2">
          {!entries.length && (
            <p className="tw-p-5 tw-text-center">No results. Try a page title or topic.</p>
          )}
          {entries.map(({ id, name, group, icon: Icon }, i) => (
            <button
              data-result
              key={id}
              aria-current={index === i}
              onClick={() => choose(entries[i])}
              className="tw-flex tw-w-full tw-justify-start tw-gap-3 tw-rounded-xl tw-px-3 tw-py-3 tw-text-left hover:tw-bg-raised aria-[current=true]:tw-bg-tint aria-[current=true]:tw-text-highlight"
            >
              <Icon />
              <span className="tw-truncate">{name}</span>
              <span className="tw-ml-auto tw-text-xs tw-text-muted">{group}</span>
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </dialog>
    </>
  )
}
