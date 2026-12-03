import { Pin, Spline } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { CARD_HEIGHT, CARD_WIDTH, MAX_ZOOM, MIN_ZOOM, fitViewport, screenToWorld, zoomAt } from '../../engine/layout'
import { insightPairKeys } from '../../engine/rules'
import { getClue, getDocument, getSuspect } from '../../engine/scenario'
import { selectProgress, useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import type { Point, Viewport } from '../../types/game'
import type { ClueCategory } from '../../types/scenario'
import { BoardControls } from './BoardControls'
import { BoardFilterBar } from './BoardFilterBar'
import { ClueCard } from './ClueCard'
import { gesture } from './gesture'
import { StringLayer } from './StringLayer'

const NO_BADGES: string[] = []

/** Cards on the board the last time it was shown, per case: new ones may need framing. */
const seenCardCount: Record<string, number> = {}

/** Case- and diacritic-insensitive text for search. */
const fold = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

interface PanState {
  pointerId: number
  startX: number
  startY: number
  originX: number
  originY: number
  moved: boolean
}

export function EvidenceBoard() {
  const scenario = useScenario()
  const { cards, connections, viewport, triggeredRuleIds, cardNotes } = useProgress()
  const boardFilter = useGameStore((s) => s.boardFilter)
  const pendingFrom = useGameStore((s) => s.pendingConnectionFrom)
  const selectedConnectionId = useGameStore((s) => s.selectedConnectionId)
  const setViewport = useGameStore((s) => s.setViewport)
  const setBoardSize = useGameStore((s) => s.setBoardSize)
  const cancelConnection = useGameStore((s) => s.cancelConnection)
  const selectConnection = useGameStore((s) => s.selectConnection)
  const removeConnection = useGameStore((s) => s.removeConnection)
  const arrangeCards = useGameStore((s) => s.arrangeCards)

  const containerRef = useRef<HTMLDivElement>(null)
  const pan = useRef<PanState | null>(null)
  const [isPanning, setIsPanning] = useState(false)
  /** Live end of the string being pulled, tagged with the card it started from. */
  const [cursor, setCursor] = useState<{ from: string; point: Point } | null>(null)

  const cardList = useMemo(() => Object.values(cards), [cards])
  const insightKeys = useMemo(() => insightPairKeys(scenario.rules, triggeredRuleIds), [scenario.rules, triggeredRuleIds])
  /* Filter: dim cards outside the selected categories / search. */
  const { categoryCounts, dimmed, matchCount } = useMemo(() => {
    const counts: Partial<Record<ClueCategory, number>> = {}
    const dim = new Set<string>()
    const query = fold(boardFilter.query.trim())
    const active = query !== '' || boardFilter.categories.length > 0
    for (const card of cardList) {
      const clue = getClue(scenario, card.clueId)
      if (!clue) continue
      counts[clue.category] = (counts[clue.category] ?? 0) + 1
      const inCategory = boardFilter.categories.length === 0 || boardFilter.categories.includes(clue.category)
      const inQuery = query === '' || fold(`${clue.label} ${clue.detail} ${cardNotes[card.clueId] ?? ''}`).includes(query)
      if (!(inCategory && inQuery)) dim.add(card.clueId)
    }
    return { categoryCounts: counts, dimmed: dim, matchCount: active ? cardList.length - dim.size : null }
  }, [cardList, scenario, boardFilter, cardNotes])
  const searching = boardFilter.query.trim() !== ''

  /** Badges stamped on cards by rules that have fired (e.g. "CONSPIRACY"). */
  const badgesByClue = useMemo(() => {
    const out: Record<string, string[]> = {}
    for (const rule of scenario.rules) {
      const tag = rule.effects.revealTag
      if (tag && triggeredRuleIds.includes(rule.id)) (out[tag.clueId] ??= []).push(tag.badge)
    }
    return out
  }, [scenario.rules, triggeredRuleIds])
  const connectionCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const c of connections) {
      counts[c.from] = (counts[c.from] ?? 0) + 1
      counts[c.to] = (counts[c.to] ?? 0) + 1
    }
    return counts
  }, [connections])

  const getViewport = () => selectProgress(useGameStore.getState()).viewport
  const localPoint = (clientX: number, clientY: number): Point => {
    const rect = containerRef.current?.getBoundingClientRect()
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) }
  }

  /* Track the board's size so new cards land in view. */
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) =>
      setBoardSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [setBoardSize])

  /* Wheel: mouse wheel / pinch zooms around the cursor, trackpad two-finger scroll pans. */
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const vp = getViewport()
      const rect = el.getBoundingClientRect()
      const point = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const isTrackpadPan = !e.ctrlKey && e.deltaMode === 0 && (Math.abs(e.deltaX) > 0 || Math.abs(e.deltaY) < 40)
      if (isTrackpadPan) {
        setViewport({ ...vp, x: vp.x - e.deltaX, y: vp.y - e.deltaY })
      } else {
        const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY
        setViewport(zoomAt(vp, point, Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015))))
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [setViewport])

  /* Touch: two fingers pinch-zoom around their midpoint and pan as they move. */
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let start: { dist: number; mid: Point; vp: Viewport } | null = null
    const measure = (t: TouchList) => {
      const rect = el.getBoundingClientRect()
      const [a, b] = [t[0], t[1]]
      return {
        dist: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
        mid: { x: (a.clientX + b.clientX) / 2 - rect.left, y: (a.clientY + b.clientY) / 2 - rect.top },
      }
    }
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      e.preventDefault()
      start = { ...measure(e.touches), vp: getViewport() }
      gesture.pinching = true
      pan.current = null // the first finger stops panning
      setIsPanning(false)
    }
    const onMove = (e: TouchEvent) => {
      if (!start || e.touches.length !== 2) return
      e.preventDefault()
      const { dist, mid } = measure(e.touches)
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (start.vp.zoom * dist) / start.dist))
      // Keep the world point that was under the fingers under them.
      const wx = (start.mid.x - start.vp.x) / start.vp.zoom
      const wy = (start.mid.y - start.vp.y) / start.vp.zoom
      setViewport({ zoom, x: mid.x - wx * zoom, y: mid.y - wy * zoom })
    }
    const onEnd = (e: TouchEvent) => {
      if (start && e.touches.length < 2) {
        start = null
        gesture.pinching = false
      }
    }
    const opts = { passive: false, capture: true } as const
    el.addEventListener('touchstart', onStart, opts)
    el.addEventListener('touchmove', onMove, opts)
    el.addEventListener('touchend', onEnd, opts)
    el.addEventListener('touchcancel', onEnd, opts)
    return () => {
      el.removeEventListener('touchstart', onStart, opts)
      el.removeEventListener('touchmove', onMove, opts)
      el.removeEventListener('touchend', onEnd, opts)
      el.removeEventListener('touchcancel', onEnd, opts)
    }
  }, [setViewport])

  /*
   * Opening the board after pinning clues elsewhere (e.g. from the desk on a phone):
   * if a new card isn't fully in view, frame them all. Your own pan/zoom is left
   * alone when nothing new was pinned.
   */
  const scenarioId = scenario.id
  useEffect(() => {
    const el = containerRef.current
    const { cards: all, viewport: vp } = selectProgress(useGameStore.getState())
    const list = Object.values(all)
    const seen = seenCardCount[scenarioId]
    seenCardCount[scenarioId] = list.length
    if (!el || list.length === 0 || (seen !== undefined && list.length <= seen)) return
    const { width, height } = el.getBoundingClientRect()
    const hidden = list.some((c) => {
      const x = vp.x + c.x * vp.zoom
      const y = vp.y + c.y * vp.zoom
      return x < 0 || y < 0 || x + CARD_WIDTH * vp.zoom > width || y + CARD_HEIGHT * vp.zoom > height
    })
    if (hidden) setViewport(fitViewport(list, { width, height }, width < 500 ? 24 : 80))
  }, [setViewport, scenarioId])

  /* Keyboard: Esc cancels, Delete cuts the selected string. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return
      const s = useGameStore.getState()
      if (e.key === 'Escape') {
        s.cancelConnection()
        s.selectConnection(null)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedConnectionId) {
        e.preventDefault()
        s.removeConnection(s.selectedConnectionId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Background drag = pan; background click = cancel / deselect. */
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return
    const vp = getViewport()
    pan.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, originX: vp.x, originY: vp.y, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (gesture.pinching) return
    if (pendingFrom) setCursor({ from: pendingFrom, point: screenToWorld(localPoint(e.clientX, e.clientY), getViewport()) })
    const p = pan.current
    if (!p || p.pointerId !== e.pointerId) return
    const dx = e.clientX - p.startX
    const dy = e.clientY - p.startY
    if (!p.moved && Math.hypot(dx, dy) < 4) return
    if (!p.moved) {
      p.moved = true
      setIsPanning(true)
    }
    setViewport({ ...getViewport(), x: p.originX + dx, y: p.originY + dy })
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = pan.current
    if (!p || p.pointerId !== e.pointerId) return
    pan.current = null
    setIsPanning(false)
    if (!p.moved) {
      cancelConnection()
      selectConnection(null)
    }
  }

  const size = () => {
    const rect = containerRef.current?.getBoundingClientRect()
    return { width: rect?.width ?? 1000, height: rect?.height ?? 700 }
  }
  const zoomBy = (factor: number) => {
    const { width, height } = size()
    setViewport(zoomAt(viewport, { x: width / 2, y: height / 2 }, factor))
  }

  const pendingCard = pendingFrom ? cards[pendingFrom] : undefined
  const pendingClue = pendingFrom ? getClue(scenario, pendingFrom) : undefined
  const grid = 48 * viewport.zoom

  return (
    <div
      ref={containerRef}
      className={`board-surface relative isolate h-full w-full touch-none overflow-hidden select-none ${
        isPanning ? 'cursor-grabbing' : pendingFrom ? 'cursor-crosshair' : 'cursor-grab'
      }`}
      style={{
        backgroundPosition: `${viewport.x}px ${viewport.y}px, ${viewport.x}px ${viewport.y}px, 0 0`,
        backgroundSize: `${grid}px ${grid}px, ${grid}px ${grid}px, 220px 220px`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* World */}
      <div
        className="absolute top-0 left-0"
        style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`, transformOrigin: '0 0' }}
      >
        {cardList.map((card) => {
          const clue = getClue(scenario, card.clueId)
          if (!clue) return null
          return (
            <ClueCard
              key={card.clueId}
              card={card}
              clue={clue}
              sourceTitle={getDocument(scenario, clue.sourceDocumentId)?.tabLabel ?? ''}
              suspectNames={(clue.suspectIds ?? []).map((id) => getSuspect(scenario, id)?.name.split(' ')[0] ?? id)}
              connectionCount={connectionCounts[card.clueId] ?? 0}
              badges={badgesByClue[card.clueId] ?? NO_BADGES}
              note={cardNotes[card.clueId]}
              dimmed={dimmed.has(card.clueId)}
              highlighted={searching && !dimmed.has(card.clueId)}
              isConnectSource={pendingFrom === card.clueId}
              connectMode={Boolean(pendingFrom)}
            />
          )
        })}
        <StringLayer
          connections={connections}
          cards={cards}
          insightKeys={insightKeys}
          dimmedIds={dimmed}
          selectedId={selectedConnectionId}
          pending={pendingCard ? { from: pendingCard, cursor: cursor?.from === pendingFrom ? cursor.point : null } : null}
          onSelect={selectConnection}
          onCut={removeConnection}
        />
      </div>

      <div className="board-vignette pointer-events-none absolute inset-0" />

      {/* Header strip */}
      <div className="pointer-events-none absolute top-3 left-4 z-[9500] flex items-center gap-2 text-[11px] font-semibold tracking-[0.25em] text-stone-500 uppercase">
        <Pin className="size-3.5 text-pin" /> Evidence Board
      </div>
      {cardList.length > 0 && <BoardFilterBar counts={categoryCounts} matches={matchCount} />}

      {pendingClue && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 z-[9500] flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-red-500/40 bg-red-950/90 px-4 py-1.5 text-xs text-red-100 shadow-lg animate-toast-in sm:rounded-full">
          <Spline className="size-3.5 shrink-0" />
          <span>
            Tying string from <span className="font-typewriter">“{pendingClue.label}”</span>: tap another card.
          </span>
          <kbd className="hidden rounded bg-black/40 px-1.5 font-mono text-[10px] sm:inline">Esc</kbd>
        </div>
      )}

      {cardList.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
          <div className="max-w-sm text-center">
            <Pin className="mx-auto size-10 text-pin/70" />
            <p className="mt-4 font-typewriter text-xl text-stone-300">The board is bare.</p>
            <p className="mt-2 text-sm leading-relaxed text-stone-500">
              Tap the <span className="rounded bg-amber-300/70 px-1 text-ink">highlighted phrases</span> in the case
              documents to pin them here. Then tap a card’s red pin and another card to tie them with string.
            </p>
          </div>
        </div>
      )}

      <BoardControls
        zoom={viewport.zoom}
        onZoomIn={() => zoomBy(1.2)}
        onZoomOut={() => zoomBy(1 / 1.2)}
        onFit={() => setViewport(fitViewport(cardList, size(), size().width < 500 ? 24 : 80))}
        onArrange={arrangeCards}
        disabled={cardList.length === 0}
      />
    </div>
  )
}
