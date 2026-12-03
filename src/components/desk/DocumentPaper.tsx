import { Pin } from 'lucide-react'
import { cluesInDocument } from '../../engine/scenario'
import { useProgress, useScenario } from '../../store/hooks'
import type { DocumentItem, DocumentKind } from '../../types/scenario'
import { DOCUMENT_ICONS } from '../shared/meta'
import { DocumentBlocks } from './DocumentBlocks'

const PAPER: Record<DocumentKind, string> = {
  'police-report': 'paper paper-cream font-typewriter',
  transcript: 'paper paper-white font-typewriter',
  'phone-log': 'paper paper-greenbar font-mono',
  receipt: 'paper paper-kraft font-mono',
  letter: 'paper paper-ivory font-serif text-[15px]',
  forensic: 'paper paper-white font-mono',
}

export function DocumentPaper({ doc }: { doc: DocumentItem }) {
  const scenario = useScenario()
  const progress = useProgress()
  const clueIds = cluesInDocument(scenario, doc.id)
  const found = clueIds.filter((id) => progress.cards[id]).length
  const Icon = DOCUMENT_ICONS[doc.kind]

  return (
    <article key={doc.id} className={`${PAPER[doc.kind]} relative mx-auto w-full max-w-3xl px-8 py-9 sm:px-12 animate-fade-in`}>
      {/* Paper clip */}
      <div className="absolute -top-3 left-10 h-12 w-4 rounded-full border-[3px] border-stone-400/90 shadow" />

      <header className="mb-6 border-b-2 border-ink/60 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-ink-soft uppercase">
              <Icon className="size-3.5" />
              {doc.issuer}
            </div>
            <h2 className="mt-2 text-2xl leading-tight font-bold">{doc.title}</h2>
            <div className="mt-1.5 text-[12px] tracking-wider text-ink-soft">
              {doc.reference} · {doc.date}
            </div>
          </div>
          {doc.classification && (
            <span className="mt-1 shrink-0 rotate-6 border-2 border-red-700 px-2 py-0.5 font-typewriter text-sm tracking-[0.25em] text-red-700 uppercase opacity-75">
              {doc.classification}
            </span>
          )}
        </div>
      </header>

      <DocumentBlocks blocks={doc.blocks} kind={doc.kind} />

      {clueIds.length > 0 && (
        <footer className="mt-8 flex items-center justify-end gap-2 border-t border-ink/20 pt-3 font-sans text-[11px] tracking-wider text-ink-soft uppercase">
          <Pin className="size-3.5 text-pin" />
          Clues pinned from this document: {found}/{clueIds.length}
        </footer>
      )}
    </article>
  )
}
