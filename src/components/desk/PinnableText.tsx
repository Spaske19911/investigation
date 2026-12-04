import { useContext, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { plainText, splitSentences } from '../../engine/richText'
import { selectProgress, useGameStore } from '../../store/gameStore'
import type { BoardCard } from '../../types/game'
import type { DocumentId, RichText } from '../../types/scenario'
import { PinDocumentContext } from './pinContext'


const squash = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Texts the player already pinned, per document (cached per cards object). */
const pinnedCache = new WeakMap<Record<string, BoardCard>, Map<DocumentId, Set<string>>>()
function pinnedTexts(cards: Record<string, BoardCard>, docId: DocumentId): Set<string> {
  let byDoc = pinnedCache.get(cards)
  if (!byDoc) {
    byDoc = new Map()
    for (const card of Object.values(cards)) {
      if (!card.sourceDocumentId || !card.excerpt) continue
      const set = byDoc.get(card.sourceDocumentId) ?? new Set<string>()
      set.add(card.excerpt)
      byDoc.set(card.sourceDocumentId, set)
    }
    pinnedCache.set(cards, byDoc)
  }
  return byDoc.get(docId) ?? EMPTY
}
const EMPTY = new Set<string>()

/**
 * Document text, unhighlighted. Each sentence (or the whole text, for table
 * cells and form values) can be clicked to pin it to the board. Nothing marks
 * which sentences matter.
 */
export function PinnableText({ text, whole = false }: { text: RichText; whole?: boolean }) {
  const plain = plainText(text)
  const pieces = useMemo(() => (whole ? [plain] : splitSentences(plain)), [plain, whole])
  return (
    <>
      {pieces.map((piece, i) => (
        <Sentence key={i} text={piece} />
      ))}
    </>
  )
}

function Sentence({ text }: { text: string }) {
  const docId = useContext(PinDocumentContext)
  const pinText = useGameStore((s) => s.pinText)
  const body = text.trimEnd()
  const trailing = text.slice(body.length)
  const pinned = useGameStore((s) => pinnedTexts(selectProgress(s).cards, docId).has(squash(body)))
  const [feedback, setFeedback] = useState<{ kind: 'added' | 'duplicate'; key: number } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const t = window.setTimeout(() => setFeedback(null), 820)
    return () => window.clearTimeout(t)
  }, [feedback])

  if (!body.trim()) return <>{text}</>

  const pin = () => {
    const result = pinText(docId, body)
    if (result !== 'unknown') setFeedback({ kind: result, key: Date.now() })
  }
  const onClick = () => {
    // A drag that selected text is handled by the "Add to board" button, not as a click.
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && selection.toString().trim()) return
    pin()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      pin()
    }
  }

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        className={`doc-pin ${feedback?.kind === 'duplicate' ? 'animate-shake' : ''}`}
        data-pinned={pinned || undefined}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        {body}
        {feedback?.kind === 'added' && (
          <span
            key={feedback.key}
            className="clue-fly rounded bg-pin px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-white uppercase shadow"
          >
            + Pinned
          </span>
        )}
      </span>
      {trailing}
    </>
  )
}
