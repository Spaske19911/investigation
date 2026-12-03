import { Search, X } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { ClueCategory } from '../../types/scenario'
import { CATEGORY_STYLES } from '../shared/meta'

const ORDER: ClueCategory[] = ['time', 'location', 'evidence', 'alibi', 'statement', 'motive', 'person']

/** Search + category chips. Non-matching cards are dimmed, not hidden, so strings stay readable. */
export function BoardFilterBar({ counts, matches }: { counts: Partial<Record<ClueCategory, number>>; matches: number | null }) {
  const filter = useGameStore((s) => s.boardFilter)
  const setFilter = useGameStore((s) => s.setBoardFilter)
  const active = filter.query.trim() !== '' || filter.categories.length > 0

  const toggle = (c: ClueCategory) =>
    setFilter({ categories: filter.categories.includes(c) ? filter.categories.filter((x) => x !== c) : [...filter.categories, c] })

  return (
    <div
      className="absolute top-9 right-0 left-0 z-[9500] flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3 pb-1 scrollbar-thin sm:right-auto sm:left-4 sm:max-w-[calc(100%-2rem)] sm:flex-wrap sm:overflow-visible sm:px-0"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <label className="flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 bg-noir-900/90 px-2.5 py-1.5 shadow-lg backdrop-blur focus-within:border-brass/60">
        <Search className="size-3.5 text-stone-500" />
        <input
          value={filter.query}
          onChange={(e) => setFilter({ query: e.target.value })}
          onKeyDown={(e) => e.key === 'Escape' && setFilter({ query: '' })}
          placeholder="Search cards & notes…"
          aria-label="Search the board"
          className="w-32 bg-transparent text-xs sm:w-44 text-stone-100 placeholder:text-stone-500 focus:outline-none"
        />
      </label>
      {ORDER.filter((c) => counts[c]).map((c) => {
        const style = CATEGORY_STYLES[c]
        const on = filter.categories.includes(c)
        const Icon = style.icon
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(c)}
            className={`flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-medium shadow-lg backdrop-blur transition ${
              on ? 'border-white/40 bg-stone-100 text-noir-950' : 'border-white/10 bg-noir-900/90 text-stone-300 hover:text-white'
            }`}
          >
            <span className={`size-2 rounded-full ${style.band}`} />
            <Icon className="size-3" />
            {style.label}
            <span className="tabular-nums opacity-60">{counts[c]}</span>
          </button>
        )
      })}
      {active && (
        <button
          type="button"
          onClick={() => setFilter({ query: '', categories: [] })}
          className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-[11px] whitespace-nowrap text-stone-400 hover:text-white"
        >
          <X className="size-3" /> Clear{matches !== null ? ` · ${matches} match${matches === 1 ? '' : 'es'}` : ''}
        </button>
      )}
    </div>
  )
}
