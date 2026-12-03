import { useEffect, useState } from 'react'
import { useIsClueExtracted } from '../../store/hooks'
import { useGameStore } from '../../store/gameStore'

/** A highlighted, clickable phrase inside a document. Clicking pins it to the board. */
export function ClueMark({ clueId, text }: { clueId: string; text: string }) {
  const extracted = useIsClueExtracted(clueId)
  const extractClue = useGameStore((s) => s.extractClue)
  const [feedback, setFeedback] = useState<{ kind: 'added' | 'duplicate'; key: number } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const t = window.setTimeout(() => setFeedback(null), 820)
    return () => window.clearTimeout(t)
  }, [feedback])

  const onClick = () => {
    const result = extractClue(clueId)
    if (result !== 'unknown') setFeedback({ kind: result, key: Date.now() })
  }

  return (
    <button
      type="button"
      className={`clue-mark ${feedback?.kind === 'duplicate' ? 'inline-block animate-shake' : ''}`}
      data-extracted={extracted}
      onClick={onClick}
      title={extracted ? 'Already pinned to the board' : 'Pin this clue to the evidence board'}
    >
      {text}
      {feedback?.kind === 'added' && (
        <span
          key={feedback.key}
          className="clue-fly rounded bg-pin px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-white uppercase shadow"
        >
          + Pinned
        </span>
      )}
    </button>
  )
}
