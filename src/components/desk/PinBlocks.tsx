import { Check } from 'lucide-react'
import { useContext, useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { plainText, rowExcerpt } from '../../engine/richText'
import { selectProgress, useGameStore } from '../../store/gameStore'
import type { BoardCard } from '../../types/game'
import type { RichText } from '../../types/scenario'
import { PinDocumentContext } from './pinContext'

/**
 * Pinnable blocks: every paragraph, note, dialogue line, table row and form
 * field is clicked as a whole. All of them look and behave the same; the game
 * decides afterwards whether a block is a clue card or a note, so the page
 * never hints which ones matter. There is no free text selection.
 */

/** Block keys already on the board (cached per cards object). */
const keysCache = new WeakMap<Record<string, BoardCard>, Set<string>>()
function pinnedBlocks(cards: Record<string, BoardCard>): Set<string> {
  let keys = keysCache.get(cards)
  if (!keys) {
    keys = new Set(Object.values(cards).flatMap((c) => (c.blockKey ? [c.blockKey] : [])))
    keysCache.set(cards, keys)
  }
  return keys
}

/** `path`: the block's place in the document (see pinSegments), so it is marked as pinned. */
function useBlock(path: string) {
  const docId = useContext(PinDocumentContext)
  const blockKey = `${docId}:${path}`
  const pinned = useGameStore((s) => pinnedBlocks(selectProgress(s).cards).has(blockKey))
  const pinBlock = useGameStore((s) => s.pinBlock)
  const [feedback, setFeedback] = useState<{ kind: 'added' | 'duplicate'; key: number } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const t = window.setTimeout(() => setFeedback(null), 820)
    return () => window.clearTimeout(t)
  }, [feedback])

  const pin = (text: string) => {
    // Already on the board: re-pinning is disabled (a shake says so).
    if (pinned) return setFeedback({ kind: 'duplicate', key: Date.now() })
    const result = pinBlock(docId, blockKey, text)
    if (result !== 'unknown') setFeedback({ kind: result, key: Date.now() })
  }
  return { pinned, pin, feedback }
}

type Block = ReturnType<typeof useBlock>

function blockProps(block: Block, text: string, extraClass = '') {
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': block.pinned ? `On the board: ${text}` : `Pin to the board: ${text}`,
    'aria-disabled': block.pinned || undefined,
    'data-pinned': block.pinned || undefined,
    className: `doc-block ${extraClass} ${block.feedback?.kind === 'duplicate' ? 'animate-shake' : ''}`,
    onClick: () => block.pin(text),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        block.pin(text)
      }
    },
  }
}

/** "Pinned" badge on a block that is on the board, and the fly-off when it was just pinned. */
function Marks({ block }: { block: Block }) {
  return (
    <>
      {block.pinned && (
        <span className="pinned-badge" aria-hidden>
          <Check className="size-3" /> Pinned
        </span>
      )}
      {block.feedback?.kind === 'added' && (
        <span
          key={block.feedback.key}
          className="clue-fly rounded bg-pin px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-white uppercase shadow"
        >
          + Pinned
        </span>
      )}
    </>
  )
}

/** A whole paragraph or note. */
export function PinParagraph({ path, text, className }: { path: string; text: RichText; className: string }) {
  const block = useBlock(path)
  const plain = plainText(text)
  return (
    <p {...blockProps(block, plain, className)}>
      {plain}
      <Marks block={block} />
    </p>
  )
}

/** A form field: label and value are pinned together. */
export function PinField({ path, label, value }: { path: string; label: string; value: RichText }) {
  const block = useBlock(path)
  const plain = plainText(value)
  return (
    <div {...blockProps(block, `${label}: ${plain}`, 'doc-block-field col-span-2 grid grid-cols-subgrid')}>
      <dt className="text-[0.8em] tracking-widest text-ink-soft uppercase">{label}</dt>
      <dd>
        {plain}
        <Marks block={block} />
      </dd>
    </div>
  )
}

/** A dialogue line: speaker and words are one block. */
export function PinLine({ path, speaker, text, className, children }: { path: string; speaker: string; text: RichText; className: string; children: ReactNode }) {
  const block = useBlock(path)
  return (
    <div {...blockProps(block, `${speaker}: ${plainText(text)}`, className)}>
      {children}
      <Marks block={block} />
    </div>
  )
}

/** A table row: the whole row is one block; its cells are never pinned on their own. */
export function PinRow({ path, cells, className, cellClassName }: { path: string; cells: RichText[]; className: string; cellClassName: string }) {
  const block = useBlock(path)
  const plain = cells.map(plainText)
  return (
    <tr {...blockProps(block, rowExcerpt(cells), `doc-block-row ${className}`)}>
      {plain.map((cell, i) => (
        <td key={i} className={`${cellClassName} ${i === plain.length - 1 ? 'relative' : ''}`}>
          {cell}
          {i === plain.length - 1 && <Marks block={block} />}
        </td>
      ))}
    </tr>
  )
}
