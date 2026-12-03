import { KeyRound, Lightbulb } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useGameStore } from '../../store/gameStore'
import type { SealedEnvelope } from '../../types/scenario'
import { Modal } from '../shared/Modal'

/** Wrong attempts before the envelope's hint is offered. */
const HINT_AFTER = 2

export function PasscodeModal({ envelope, open, onClose }: { envelope: SealedEnvelope; open: boolean; onClose: () => void }) {
  const unlockWithPasscode = useGameStore((s) => s.unlockWithPasscode)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(0)
  const [shakeKey, setShakeKey] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const passcode = envelope.passcode
  if (!passcode) return null

  const close = () => {
    setValue('')
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    if (unlockWithPasscode(envelope.id, value)) {
      setWrong(0)
      close()
    } else {
      setWrong((n) => n + 1)
      setShakeKey((k) => k + 1)
    }
  }

  return (
    <Modal open={open} onClose={close} label={`Unlock ${envelope.title}`} width="max-w-md">
      <form onSubmit={submit} className="paper paper-cream rounded-sm px-5 py-7 sm:py-9 sm:px-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-ink text-brass-bright shadow">
          <KeyRound className="size-6" />
        </div>
        <p className="mt-4 text-[11px] tracking-[0.25em] text-ink-soft uppercase">
          {envelope.title} · {envelope.label}
        </p>
        <h2 className="mt-1 font-typewriter text-xl text-ink">{passcode.prompt}</h2>

        <div key={shakeKey} className={wrong > 0 ? 'animate-shake' : ''}>
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            aria-label="Code"
            aria-invalid={wrong > 0}
            className={`mt-5 w-full rounded-sm border-2 bg-white/70 px-4 py-3 text-center font-mono text-2xl tracking-[0.3em] text-ink uppercase focus:outline-none ${
              wrong > 0 ? 'border-red-700/70' : 'border-ink/40 focus:border-ink'
            }`}
          />
        </div>
        <p className="mt-2 h-5 text-sm text-red-800" aria-live="polite">
          {wrong > 0 ? `Wrong code${wrong > 1 ? ` (${wrong} tries)` : ''}` : ''}
        </p>

        {passcode.hint && wrong >= HINT_AFTER && (
          <div className="mt-1">
            {showHint ? (
              <p className="font-hand text-xl leading-snug text-blue-800/90">{passcode.hint}</p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-sm text-ink-soft underline-offset-2 hover:text-ink hover:underline"
              >
                <Lightbulb className="size-4" /> Show a hint
              </button>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={close} className="rounded px-4 py-2 text-sm text-ink-soft hover:bg-black/10">
            Cancel
          </button>
          <button type="submit" className="rounded bg-ink px-6 py-2 text-sm font-semibold text-paper shadow hover:bg-black">
            Unlock
          </button>
        </div>
      </form>
    </Modal>
  )
}
