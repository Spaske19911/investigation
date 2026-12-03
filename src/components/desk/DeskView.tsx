import { KeyRound, Lock, MailOpen } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { cluesInDocument, getDocument } from '../../engine/scenario'
import { useGameStore } from '../../store/gameStore'
import { useAvailableDocuments, useProgress, useScenario } from '../../store/hooks'
import type { DeskSelection } from '../../types/game'
import type { DocumentItem, SealedEnvelope } from '../../types/scenario'
import { DOCUMENT_ICONS } from '../shared/meta'
import { DocumentPaper } from './DocumentPaper'
import { EnvelopeView } from './EnvelopeView'

type DeskTab =
  | { kind: 'document'; doc: DocumentItem; fromEnvelope: boolean }
  | { kind: 'envelope'; envelope: SealedEnvelope; locked: boolean }

export function DeskView() {
  const scenario = useScenario()
  const progress = useProgress()
  const available = useAvailableDocuments()
  const selection = useGameStore((s) => s.deskSelection)
  const selectDeskItem = useGameStore((s) => s.selectDeskItem)
  const markDocumentRead = useGameStore((s) => s.markDocumentRead)

  const tabs = useMemo<DeskTab[]>(() => {
    const base: DeskTab[] = available.filter((d) => !d.envelopeId).map((doc) => ({ kind: 'document', doc, fromEnvelope: false }))
    for (const envelope of scenario.envelopes) {
      const locked = !progress.unlockedEnvelopeIds.includes(envelope.id)
      base.push({ kind: 'envelope', envelope, locked })
      if (!locked) {
        for (const doc of available.filter((d) => d.envelopeId === envelope.id))
          base.push({ kind: 'document', doc, fromEnvelope: true })
      }
    }
    return base
  }, [available, scenario.envelopes, progress.unlockedEnvelopeIds])

  // Fall back to the first document if nothing (or something now unavailable) is selected.
  const current: DeskSelection | null = useMemo(() => {
    if (selection?.kind === 'envelope') return selection
    if (selection?.kind === 'document' && available.some((d) => d.id === selection.id)) return selection
    return available[0] ? { kind: 'document', id: available[0].id } : null
  }, [selection, available])

  const currentDoc = current?.kind === 'document' ? getDocument(scenario, current.id) : undefined
  const currentEnvelope = current?.kind === 'envelope' ? scenario.envelopes.find((e) => e.id === current.id) : undefined

  useEffect(() => {
    if (currentDoc) markDocumentRead(currentDoc.id)
  }, [currentDoc, markDocumentRead])

  // Keep the active folder tab visible when the tab strip scrolls (phones).
  const navRef = useRef<HTMLElement>(null)
  const activeKey = current ? `${current.kind}:${current.id}` : ''
  useEffect(() => {
    navRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [activeKey])

  return (
    <div className="desk-surface flex h-full min-h-0 flex-col">
      {/* Folder tabs */}
      <nav ref={navRef} className="flex shrink-0 items-end gap-1 overflow-x-auto px-2 pt-3 scrollbar-thin sm:px-4" aria-label="Case documents">
        {tabs.map((tab) => {
          const isActive =
            current?.kind === tab.kind && current.id === (tab.kind === 'document' ? tab.doc.id : tab.envelope.id)

          if (tab.kind === 'envelope') {
            return (
              <button
                key={tab.envelope.id}
                type="button"
                onClick={() => selectDeskItem({ kind: 'envelope', id: tab.envelope.id })}
                data-active={isActive}
                className={`flex shrink-0 items-center gap-2 rounded-t-md px-2.5 py-2 sm:px-3.5 text-[13px] font-medium whitespace-nowrap transition ${
                  isActive ? 'bg-[#b89462] text-ink' : 'bg-[#6e5536] text-[#e8d6b4] hover:bg-[#82663f]'
                } ${tab.locked ? '' : 'ml-3'}`}
              >
                {!tab.locked ? (
                  <MailOpen className="size-3.5" />
                ) : tab.envelope.passcode ? (
                  <KeyRound className="size-3.5" />
                ) : (
                  <Lock className="size-3.5" />
                )}
                {tab.envelope.title} · {tab.envelope.label}
              </button>
            )
          }

          const { doc } = tab
          const Icon = DOCUMENT_ICONS[doc.kind]
          const unread = !progress.readDocumentIds.includes(doc.id)
          const clueIds = cluesInDocument(scenario, doc.id)
          const found = clueIds.filter((id) => progress.cards[id]).length
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => selectDeskItem({ kind: 'document', id: doc.id })}
              data-active={isActive}
              className={`relative flex shrink-0 items-center gap-2 rounded-t-md px-2.5 py-2 sm:px-3.5 text-[13px] font-medium whitespace-nowrap transition ${
                isActive ? 'bg-[#d9c49b] text-ink' : 'bg-[#8a7350] text-[#f3e6c9] hover:bg-[#9b8259]'
              } ${tab.fromEnvelope ? 'border-t-2 border-red-700' : ''}`}
            >
              <Icon className="size-3.5" />
              {doc.tabLabel}
              {clueIds.length > 0 && (
                <span className={`text-[10px] tabular-nums ${found === clueIds.length ? 'text-red-800' : 'opacity-60'}`}>
                  {found}/{clueIds.length}
                </span>
              )}
              {unread && (
                <span className="absolute -top-1.5 -right-1 rounded-sm bg-pin px-1 text-[9px] font-bold tracking-wider text-white">
                  NEW
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Folder body */}
      <div className="mb-[env(safe-area-inset-bottom)] min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-md rounded-tr-md border-t-4 border-[#d9c49b] bg-black/25 px-2 py-5 scrollbar-thin sm:mx-2 sm:mb-2 sm:px-8 sm:py-8">
        {currentDoc && <DocumentPaper key={currentDoc.id} doc={currentDoc} />}
        {currentEnvelope && <EnvelopeView envelope={currentEnvelope} />}
        {!currentDoc && !currentEnvelope && <p className="text-center text-stone-500">The folder is empty.</p>}
      </div>
    </div>
  )
}
