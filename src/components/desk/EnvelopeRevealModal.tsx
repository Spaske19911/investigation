import { FileText, MailOpen, Sparkles } from 'lucide-react'
import { documentsInEnvelope } from '../../engine/scenario'
import { useGameStore } from '../../store/gameStore'
import { useScenario } from '../../store/hooks'
import { Modal } from '../shared/Modal'

/** Fires when a connection rule breaks an envelope's seal. */
export function EnvelopeRevealModal() {
  const scenario = useScenario()
  const reveal = useGameStore((s) => s.envelopeReveal)
  const dismiss = useGameStore((s) => s.dismissEnvelopeReveal)
  const selectDeskItem = useGameStore((s) => s.selectDeskItem)
  const view = useGameStore((s) => s.view)
  const setView = useGameStore((s) => s.setView)

  const rule = reveal?.ruleId ? scenario.rules.find((r) => r.id === reveal.ruleId) : undefined
  const byCode = reveal?.via === 'passcode'
  const envelopes = scenario.envelopes.filter((e) => reveal?.envelopeIds.includes(e.id))
  const docs = envelopes.flatMap((e) => documentsInEnvelope(scenario, e.id))

  const openDocs = () => {
    if (docs[0]) selectDeskItem({ kind: 'document', id: docs[0].id })
    if (view === 'board') setView('split')
    dismiss()
  }

  return (
    <Modal open={Boolean(reveal)} onClose={dismiss} label="Envelope unsealed" width="max-w-lg">
      <div className="paper paper-cream rounded-sm px-5 py-7 sm:py-9 sm:px-8 text-center font-typewriter">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#d23a3a,#7f1014_70%)] text-red-50 shadow-lg [animation:seal-break_700ms_ease-out]">
          <MailOpen className="size-9" />
        </div>
        <p className="mt-5 flex items-center justify-center gap-2 font-sans text-[11px] font-semibold tracking-[0.25em] text-red-800 uppercase">
          <Sparkles className="size-3.5" /> {byCode ? 'Code accepted' : 'Breakthrough'}
        </p>
        <h2 className="mt-2 text-2xl">{byCode ? 'The lock clicks open' : rule?.title}</h2>
        {!byCode && <p className="mt-3 leading-relaxed text-ink-soft">{rule?.message}</p>}

        <hr className="my-6 border-dashed border-ink/30" />

        {envelopes.map((e) => (
          <div key={e.id}>
            <p className="text-lg">
              {e.title} · {e.label} unsealed
            </p>
            <p className="mt-1 text-sm text-ink-soft">{e.revealText}</p>
          </div>
        ))}
        <ul className="mt-4 space-y-1 text-sm">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-center gap-2">
              <FileText className="size-4 text-red-800" /> {d.title}
            </li>
          ))}
        </ul>

        <div className="mt-7 flex justify-center gap-3 font-sans">
          <button
            type="button"
            onClick={dismiss}
            className="rounded px-4 py-2 text-sm text-ink-soft transition hover:bg-black/10"
          >
            Later
          </button>
          <button
            type="button"
            onClick={openDocs}
            className="rounded bg-red-800 px-5 py-2 text-sm font-semibold text-white shadow transition hover:bg-red-700"
          >
            Read the new evidence
          </button>
        </div>
      </div>
    </Modal>
  )
}
