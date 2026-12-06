import { Check } from 'lucide-react'
import { useContext, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { matchingClues, plainText, rowExcerpt, splitSentences } from '../../engine/richText'
import { selectProgress, selectScenario, useGameStore } from '../../store/gameStore'
import type { ClueId, RichText } from '../../types/scenario'
import { PinDocumentContext } from './pinContext'

/**
 * Leads: the only things a player can pin. A lead is a whole sentence (of a
 * paragraph or note), a whole dialogue line, a whole table row, a form field
 * or a heading that holds one of this file's clues. Everything else is plain,
 * unclickable text, and nothing can be selected and pinned by hand.
 */

const EMPTY: ClueId[] = []

/** The clues a unit of text holds, whether they are all on the board, and how to pin the next one. */
function useLead(text: string) {
  const docId = useContext(PinDocumentContext)
  const clues = useGameStore((s) => selectScenario(s).clues)
  const ids = useMemo(() => (text.trim() ? matchingClues(clues, docId, text) : EMPTY), [clues, docId, text])
  const pinned = useGameStore((s) => {
    const cards = selectProgress(s).cards
    return ids.length > 0 && ids.every((id) => cards[id])
  })
  const pinLead = useGameStore((s) => s.pinLead)
  const [feedback, setFeedback] = useState<{ kind: 'added' | 'duplicate'; key: number } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const t = window.setTimeout(() => setFeedback(null), 820)
    return () => window.clearTimeout(t)
  }, [feedback])

  if (ids.length === 0) return null
  const pin = (excerpt: string) => {
    const cards = selectProgress(useGameStore.getState()).cards
    // A unit holding two clues pins the one not yet on the board.
    const id = ids.find((c) => !cards[c]) ?? ids[0]
    const result = pinLead(docId, id, excerpt)
    if (result !== 'unknown') setFeedback({ kind: result, key: Date.now() })
  }
  return { pinned, pin, feedback }
}

type Lead = NonNullable<ReturnType<typeof useLead>>

/** Click and keyboard props that make an element pin `excerpt`. */
function leadProps(lead: Lead, excerpt: string, label: string) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': lead.pinned ? `${label} (on the board)` : `Pin to the board: ${label}`,
    'data-pinned': lead.pinned || undefined,
    onClick: () => lead.pin(excerpt),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        lead.pin(excerpt)
      }
    },
  }
}

function Feedback({ lead }: { lead: Lead }) {
  return (
    <>
      {lead.pinned && <Check aria-hidden className="lead-check" />}
      {lead.feedback?.kind === 'added' && (
        <span
          key={lead.feedback.key}
          className="clue-fly rounded bg-pin px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-white uppercase shadow"
        >
          + Pinned
        </span>
      )}
    </>
  )
}

const shake = (lead: Lead) => (lead.feedback?.kind === 'duplicate' ? 'animate-shake' : '')

/** Paragraphs and notes: each sentence that holds a clue is a lead; the rest is plain text. */
export function LeadSentences({ text }: { text: RichText }) {
  const pieces = useMemo(() => splitSentences(plainText(text)), [text])
  return (
    <>
      {pieces.map((piece, i) => (
        <Sentence key={i} text={piece} />
      ))}
    </>
  )
}

function Sentence({ text }: { text: string }) {
  const body = text.trimEnd()
  const trailing = text.slice(body.length)
  const lead = useLead(body)
  if (!lead) return <>{text}</>
  return (
    <>
      <span className={`doc-lead ${shake(lead)}`} {...leadProps(lead, body, body)}>
        {body}
        <Feedback lead={lead} />
      </span>
      {trailing}
    </>
  )
}

/** A unit read as a whole (a heading or a form value); `excerpt` is what the card shows. */
export function LeadText({ text, excerpt }: { text: RichText; excerpt?: string }) {
  const plain = plainText(text)
  const lead = useLead(plain)
  if (!lead) return <>{plain}</>
  return (
    <span className={`doc-lead ${shake(lead)}`} {...leadProps(lead, excerpt ?? plain, plain)}>
      {plain}
      <Feedback lead={lead} />
    </span>
  )
}

/** A dialogue line: speaker and words are one lead. */
export function LeadLine({ speaker, text, className, children }: { speaker: string; text: RichText; className: string; children: ReactNode }) {
  const plain = plainText(text)
  const lead = useLead(plain)
  if (!lead) return <div className={className}>{children}</div>
  return (
    <div className={`${className} doc-lead doc-lead-block ${shake(lead)}`} {...leadProps(lead, `${speaker}: ${plain}`, `${speaker}: ${plain}`)}>
      {children}
      <Feedback lead={lead} />
    </div>
  )
}

/** A table row: the whole row is one lead; its cells are never pinned on their own. */
export function LeadRow({ cells, className, cellClassName }: { cells: RichText[]; className: string; cellClassName: string }) {
  const plain = useMemo(() => cells.map(plainText), [cells])
  const lead = useLead(plain.join(' '))
  const tds = plain.map((cell, i) => (
    <td key={i} className={`${cellClassName} ${i === plain.length - 1 ? 'relative' : ''}`}>
      {cell}
      {lead && i === plain.length - 1 && <Feedback lead={lead} />}
    </td>
  ))
  if (!lead) return <tr className={className}>{tds}</tr>
  const excerpt = rowExcerpt(cells)
  return (
    <tr className={`${className} doc-lead doc-lead-row ${shake(lead)}`} {...leadProps(lead, excerpt, excerpt)}>
      {tds}
    </tr>
  )
}
