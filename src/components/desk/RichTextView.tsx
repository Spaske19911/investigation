import { useMemo } from 'react'
import { parseRichText } from '../../engine/richText'
import type { RichText } from '../../types/scenario'
import { ClueMark } from './ClueMark'

export function RichTextView({ text }: { text: RichText }) {
  const segments = useMemo(() => parseRichText(text), [text])
  return (
    <>
      {segments.map((seg, i) =>
        seg.kind === 'clue' ? <ClueMark key={i} clueId={seg.clueId} text={seg.text} /> : <span key={i}>{seg.text}</span>,
      )}
    </>
  )
}
