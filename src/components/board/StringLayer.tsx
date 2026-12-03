import { Scissors } from 'lucide-react'
import { pinPosition, stringPath } from '../../engine/layout'
import { pairKey } from '../../engine/rules'
import type { BoardCard, Connection, Point } from '../../types/game'

interface Props {
  connections: Connection[]
  cards: Record<string, BoardCard>
  insightKeys: Set<string>
  /** Strings touching a dimmed card fade out with it. */
  dimmedIds: Set<string>
  selectedId: string | null
  pending: { from: BoardCard; cursor: Point | null } | null
  onSelect: (id: string) => void
  onCut: (id: string) => void
}

/** Large world-space canvas so strings anywhere on the board are hit-testable. */
const EXTENT = 20000

export function StringLayer({ connections, cards, insightKeys, dimmedIds, selectedId, pending, onSelect, onCut }: Props) {
  const drawn = connections.flatMap((c) => {
    const a = cards[c.from]
    const b = cards[c.to]
    if (!a || !b) return []
    const pa = pinPosition(a)
    const pb = pinPosition(b)
    return [{ c, pa, pb, ...stringPath(pa, pb), insight: insightKeys.has(pairKey(c.from, c.to)) }]
  })
  const selected = drawn.find((s) => s.c.id === selectedId)

  return (
    <>
      <svg
        className="pointer-events-none absolute overflow-visible"
        style={{ left: -EXTENT / 2, top: -EXTENT / 2, zIndex: 9000 }}
        width={EXTENT}
        height={EXTENT}
        viewBox={`${-EXTENT / 2} ${-EXTENT / 2} ${EXTENT} ${EXTENT}`}
      >
        <defs>
          <filter id="string-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {drawn.map(({ c, d, pa, pb, insight }) => {
          const isSelected = c.id === selectedId
          return (
            <g
              key={c.id}
              className="group/string transition-opacity"
              opacity={!isSelected && (dimmedIds.has(c.from) || dimmedIds.has(c.to)) ? 0.15 : 1}
            >
              {/* shadow */}
              <path d={d} fill="none" stroke="rgb(0 0 0 / 0.45)" strokeWidth={3} transform="translate(2 5)" />
              <path
                d={d}
                fill="none"
                pathLength={1}
                className="string-draw"
                stroke={isSelected ? '#ff5a63' : insight ? '#e0242f' : '#b3121f'}
                strokeWidth={insight ? 3.2 : 2.4}
                strokeLinecap="round"
                filter={insight || isSelected ? 'url(#string-glow)' : undefined}
              />
              {/* fat invisible hit area */}
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth={16}
                style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelect(c.id)
                }}
              >
                <title>Click to select · cut with the scissors or Delete</title>
              </path>
              <circle cx={pa.x} cy={pa.y} r={3.5} fill="#7a0c14" />
              <circle cx={pb.x} cy={pb.y} r={3.5} fill="#7a0c14" />
            </g>
          )
        })}

        {pending?.cursor && (
          <path
            d={stringPath(pinPosition(pending.from), pending.cursor).d}
            fill="none"
            stroke="#ef4444"
            strokeWidth={2.2}
            strokeDasharray="7 5"
            strokeLinecap="round"
            opacity={0.85}
          />
        )}
      </svg>

      {selected && (
        <button
          type="button"
          className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-noir-900 px-3 py-1.5 text-xs font-semibold text-red-300 shadow-lg ring-1 ring-red-500/60 transition hover:bg-red-800 hover:text-white animate-pop-in"
          style={{ left: selected.mid.x, top: selected.mid.y, zIndex: 9001 }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onCut(selected.c.id)
          }}
        >
          <Scissors className="size-3.5" /> Cut string
        </button>
      )}
    </>
  )
}
