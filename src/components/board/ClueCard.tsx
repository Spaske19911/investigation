import { StickyNote, X } from 'lucide-react'
import { memo, useRef, useState, type PointerEvent } from 'react'
import { CARD_WIDTH, PIN_OFFSET_Y } from '../../engine/layout'
import { selectProgress, useGameStore } from '../../store/gameStore'
import type { BoardCard } from '../../types/game'
import type { ClueNode } from '../../types/scenario'
import { CATEGORY_STYLES } from '../shared/meta'
import { gesture } from './gesture'

interface Props {
  card: BoardCard
  clue: ClueNode
  sourceTitle: string
  suspectNames: string[]
  connectionCount: number
  /** Stamps from fired rules, e.g. "CONSPIRACY". */
  badges: string[]
  /** Player's own sticky note. */
  note?: string
  /** Outside the current board filter. */
  dimmed: boolean
  /** Matches the current search. */
  highlighted: boolean
  isConnectSource: boolean
  connectMode: boolean
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  cardX: number
  cardY: number
  moved: boolean
}

export const ClueCard = memo(function ClueCard({
  card,
  clue,
  sourceTitle,
  suspectNames,
  connectionCount,
  badges,
  note,
  dimmed,
  highlighted,
  isConnectSource,
  connectMode,
}: Props) {
  const drag = useRef<DragState | null>(null)
  const [dragging, setDragging] = useState(false)
  const moveCard = useGameStore((s) => s.moveCard)
  const bringToFront = useGameStore((s) => s.bringToFront)
  const startConnection = useGameStore((s) => s.startConnection)
  const cancelConnection = useGameStore((s) => s.cancelConnection)
  const connectClues = useGameStore((s) => s.connectClues)
  const removeCard = useGameStore((s) => s.removeCard)
  const setCardNote = useGameStore((s) => s.setCardNote)
  const [editingNote, setEditingNote] = useState(false)
  const [draft, setDraft] = useState('')

  const openNote = () => {
    setDraft(note ?? '')
    setEditingNote(true)
  }
  const saveNote = () => {
    setCardNote(card.clueId, draft)
    setEditingNote(false)
  }

  const style = CATEGORY_STYLES[clue.category]
  const CategoryIcon = style.icon

  /** Pin or card clicked while a string is being pulled. */
  const handleConnectClick = () => {
    const from = useGameStore.getState().pendingConnectionFrom
    if (!from) return false
    if (from === card.clueId) cancelConnection()
    else connectClues(from, card.clueId)
    return true
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    bringToFront(card.clueId)
    drag.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, cardX: card.x, cardY: card.y, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    if (gesture.pinching) {
      // A second finger turned this into a pinch: drop the drag.
      drag.current = null
      setDragging(false)
      return
    }
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    if (!d.moved) {
      d.moved = true
      setDragging(true)
    }
    const { zoom } = selectProgress(useGameStore.getState()).viewport
    moveCard(card.clueId, d.cardX + dx / zoom, d.cardY + dy / zoom)
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    drag.current = null
    setDragging(false)
    if (!d.moved) handleConnectClick()
  }

  return (
    <div
      className={`absolute touch-none select-none ${connectMode && !isConnectSource ? 'cursor-crosshair' : dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        left: card.x,
        top: card.y,
        width: CARD_WIDTH,
        zIndex: card.z,
        transform: `rotate(${dragging ? 0 : card.rotation}deg) scale(${dragging ? 1.04 : 1})`,
        transformOrigin: `${CARD_WIDTH / 2}px ${PIN_OFFSET_Y}px`,
        transition: dragging ? 'transform 120ms' : 'transform 200ms, opacity 200ms',
        opacity: dimmed && !dragging ? 0.2 : 1,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      data-clue-card={card.clueId}
    >
      <div className="group animate-pop-in">
        {/* Pin: start / finish a string */}
        <button
          type="button"
          aria-label={isConnectSource ? 'Cancel string' : connectMode ? 'Tie string here' : 'Pull a red string from this clue'}
          title={isConnectSource ? 'Cancel (Esc)' : connectMode ? 'Tie string here' : 'Connect: pull a red string'}
          className="pin-head absolute left-1/2 z-10 size-[22px] -translate-x-1/2 cursor-pointer rounded-full transition hover:scale-125"
          style={{ top: PIN_OFFSET_Y - 11 }}
          data-active={isConnectSource}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            if (!handleConnectClick()) startConnection(card.clueId)
          }}
        />

        <div
          className={`paper relative overflow-hidden rounded-[3px] pt-5 transition-shadow ${
            dragging ? 'shadow-[0_30px_50px_-10px_rgb(0_0_0/0.85)]' : ''
          } ${
            isConnectSource
              ? 'ring-2 ring-red-500'
              : highlighted
                ? 'ring-2 ring-amber-400'
                : connectMode
                  ? 'hover:ring-2 hover:ring-red-400/70'
                  : ''
          }`}
        >
          <div className={`absolute inset-x-0 top-0 h-1.5 ${style.band}`} />

          {badges.length > 0 && (
            <div className="pointer-events-none absolute right-2 bottom-9 z-10 flex flex-col items-end gap-1">
              {badges.map((badge) => (
                <span
                  key={badge}
                  className="animate-stamp rounded-sm border-[3px] border-red-700 bg-paper/40 px-1.5 font-typewriter text-sm tracking-[0.18em] text-red-700 uppercase mix-blend-multiply"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            aria-label={note ? 'Edit your note' : 'Add a note'}
            title={note ? 'Edit your note' : 'Add a sticky note'}
            className="absolute top-2.5 right-6 rounded p-0.5 text-ink-soft opacity-0 transition group-hover:opacity-100 hover:bg-black/10 hover:text-ink [@media(hover:none)]:top-1.5 [@media(hover:none)]:right-8 [@media(hover:none)]:p-1.5 [@media(hover:none)]:opacity-60"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              openNote()
            }}
          >
            <StickyNote className="size-3.5" />
          </button>

          <button
            type="button"
            aria-label="Return clue to the desk"
            title="Unpin (removes its strings)"
            className="absolute top-2.5 right-1.5 rounded p-0.5 text-ink-soft opacity-0 transition group-hover:opacity-100 hover:bg-black/10 hover:text-red-800 [@media(hover:none)]:top-1.5 [@media(hover:none)]:right-1 [@media(hover:none)]:p-1.5 [@media(hover:none)]:opacity-60"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              removeCard(card.clueId)
            }}
          >
            <X className="size-3.5" />
          </button>

          <div className="px-3.5 pb-3">
            <div className={`flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase ${style.text}`}>
              <CategoryIcon className="size-3" />
              {style.label}
              {connectionCount > 0 && (
                <span className="ml-auto mr-4 font-sans text-[10px] tracking-normal text-red-800 normal-case">
                  {connectionCount} string{connectionCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 font-typewriter text-[15px] leading-snug text-ink">{clue.label}</h3>
            <p className="mt-1 text-[12px] leading-snug text-ink-soft">{clue.detail}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-dashed border-ink/20 pt-2">
              {suspectNames.map((n) => (
                <span key={n} className="rounded-sm bg-ink/10 px-1.5 py-px text-[10px] font-medium text-ink">
                  {n}
                </span>
              ))}
              <span className="ml-auto truncate font-mono text-[10px] text-ink-soft/80">{sourceTitle}</span>
            </div>
          </div>
        </div>

        {/* Player's sticky note */}
        {editingNote ? (
          <div
            className="relative z-20 -mt-2 ml-auto w-[85%] rotate-1 bg-amber-200 p-2 shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <textarea
              autoFocus
              value={draft}
              maxLength={80}
              rows={2}
              placeholder="Your note…"
              aria-label="Note for this card"
              onChange={(e) => setDraft(e.target.value)}
              onBlur={saveNote}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  saveNote()
                } else if (e.key === 'Escape') setEditingNote(false)
              }}
              className="w-full resize-none bg-transparent font-hand text-lg leading-tight text-ink placeholder:text-ink/40 focus:outline-none"
            />
            <div className="text-right font-sans text-[9px] text-ink/50">{draft.length}/80 · Enter to save</div>
          </div>
        ) : (
          note && (
            <button
              type="button"
              title="Edit your note"
              className="relative z-20 -mt-2 ml-auto block w-[85%] rotate-2 bg-amber-200/95 px-2.5 py-1.5 text-left font-hand text-lg leading-tight text-ink shadow-md transition hover:rotate-0"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation()
                openNote()
              }}
            >
              {note}
            </button>
          )
        )}
      </div>
    </div>
  )
})
