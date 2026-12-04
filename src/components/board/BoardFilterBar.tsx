import { Search, X } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
/**
 * Search over the pinned text and the player's notes. Non-matching cards are
 * dimmed, not hidden, so strings stay readable. (No category chips: categories
 * would reveal which pins are real clues.)
 */
export function BoardFilterBar({ matches }: { matches: number | null }) {
  const filter = useGameStore((s) => s.boardFilter)
  const setFilter = useGameStore((s) => s.setBoardFilter)
  const active = filter.query.trim() !== ''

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
