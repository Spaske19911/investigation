import { Plus } from 'lucide-react'
import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useGameStore } from '../../store/gameStore'
import type { DocumentId } from '../../types/scenario'

interface Spot {
  text: string
  x: number
  y: number
  below: boolean
}

/**
 * Floating "Add to board" button for any text the player selects inside the
 * document. On touch screens it sits under the selection, clear of the
 * system's copy menu.
 */
export function SelectionPin({ containerRef, documentId }: { containerRef: RefObject<HTMLElement | null>; documentId: DocumentId }) {
  const pinText = useGameStore((s) => s.pinText)
  const [spot, setSpot] = useState<Spot | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const update = () => {
      const selection = window.getSelection()
      const box = containerRef.current
      if (!selection || selection.isCollapsed || !selection.rangeCount || !box) return setSpot(null)
      const range = selection.getRangeAt(0)
      if (!box.contains(range.commonAncestorContainer)) return setSpot(null)
      const text = selection.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2) return setSpot(null)
      const rect = range.getBoundingClientRect()
      const below = window.matchMedia('(hover: none)').matches || rect.top < 64
      setSpot({
        text,
        x: Math.min(Math.max(rect.left + rect.width / 2, 80), window.innerWidth - 80),
        y: below ? rect.bottom + 10 : rect.top - 10,
        below,
      })
    }
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(update, 120)
    }
    document.addEventListener('selectionchange', schedule)
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('selectionchange', schedule)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
    }
  }, [containerRef])

  if (!spot) return null
  return createPortal(
    <button
      type="button"
      // Keep the selection alive while the button is pressed.
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        pinText(documentId, spot.text)
        window.getSelection()?.removeAllRanges()
        setSpot(null)
      }}
      className="fixed z-[12000] flex items-center gap-1 rounded-md bg-noir-950 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-brass-bright shadow-xl ring-1 ring-brass/50 hover:bg-noir-900 animate-fade-in"
      style={{ left: spot.x, top: spot.y, transform: spot.below ? 'translateX(-50%)' : 'translate(-50%, -100%)' }}
    >
      <Plus className="size-3.5" /> Add to board
    </button>,
    document.body,
  )
}
