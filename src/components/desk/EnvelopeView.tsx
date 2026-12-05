import { FileText, KeyRound, Lightbulb, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { documentsInEnvelope } from '../../engine/scenario'
import { useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import type { SealedEnvelope } from '../../types/scenario'

/** The envelope itself, shown in the desk: sealed (no clue hints by default), or opened with its contents. */
export function EnvelopeView({ envelope }: { envelope: SealedEnvelope }) {
  const scenario = useScenario()
  const unlocked = useProgress().unlockedEnvelopeIds.includes(envelope.id)
  const selectDeskItem = useGameStore((s) => s.selectDeskItem)
  const docs = documentsInEnvelope(scenario, envelope.id)

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-6 animate-fade-in">
      <div className="relative aspect-[1.55] w-full rounded-sm bg-[#b89462] shadow-[0_24px_50px_-12px_rgb(0_0_0/0.8)]">
        <div className="absolute inset-0 rounded-sm" style={{ backgroundImage: 'var(--fibres), var(--noise)' }} />
        {/* flap */}
        <div
          className={`absolute inset-x-0 top-0 h-[58%] origin-top bg-[#a7834f] transition-transform duration-700 ${unlocked ? '[transform:rotateX(180deg)] opacity-60' : ''}`}
          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
        />
        <div className="absolute top-[56%] left-1/2 -translate-x-1/2 -translate-y-1/2">
          {unlocked ? (
            <div className="flex size-20 items-center justify-center rounded-full border-4 border-dashed border-red-900/50 text-red-900/60">
              <span className="font-typewriter text-xs tracking-widest">OPENED</span>
            </div>
          ) : (
            <div className="flex size-20 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#d23a3a,#7f1014_70%)] text-red-100 shadow-lg">
              <Lock className="size-7" />
            </div>
          )}
        </div>
        <div className="absolute bottom-4 left-6 font-typewriter text-ink">
          <div className="text-xs tracking-[0.3em] uppercase opacity-70">{envelope.label}</div>
          <div className="text-xl">{envelope.title}</div>
        </div>
        <div className="absolute right-6 bottom-4 -rotate-3 border-2 border-red-800/70 px-2 font-typewriter text-sm tracking-widest text-red-800/80 uppercase">
          {scenario.title.split(' ').slice(-2).join(' ')}
        </div>
      </div>

      <div className="mt-8 max-w-md text-center">
        {unlocked ? (
          <>
            <p className="font-typewriter text-stone-300">{envelope.revealText}</p>
            <div className="mt-5 flex flex-col gap-2">
              {docs.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectDeskItem({ kind: 'document', id: d.id })}
                  className="flex items-center justify-center gap-2 rounded border border-brass/40 bg-brass/10 px-4 py-2 text-sm text-brass-bright transition hover:bg-brass/20"
                >
                  <FileText className="size-4" /> Read: {d.title}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="font-typewriter leading-relaxed text-stone-300">
              {envelope.sealedText ??
                (envelope.passcode
                  ? 'Locked. The code has to be worked out from the case files.'
                  : 'Sealed. It opens when your investigation proves the right point.')}
            </p>
            {envelope.passcode ? <CodeLock envelope={envelope} /> : envelope.hint && <HintReveal envelope={envelope} text={envelope.hint} />}
            <p className="mt-4 text-xs tracking-widest text-stone-500 uppercase">
              Contains {docs.length} sealed document{docs.length === 1 ? '' : 's'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}

/** Wrong tries before the lock offers its hint. */
const HINT_AFTER = 2

/** Code entry right on the envelope. Only the exact code opens it; rules can't. */
function CodeLock({ envelope }: { envelope: SealedEnvelope }) {
  const unlockWithPasscode = useGameStore((s) => s.unlockWithPasscode)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(0)
  const [shakeKey, setShakeKey] = useState(0)
  const passcode = envelope.passcode!

  const [checking, setChecking] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim() || checking) return
    // Solo: checked here. Co-op: the server checks it (the code isn't sent to players).
    setChecking(true)
    const opened = await unlockWithPasscode(envelope.id, value)
    setChecking(false)
    if (opened) return
    setWrong((n) => n + 1)
    setShakeKey((k) => k + 1)
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-5 rounded-sm border border-brass/30 bg-black/30 px-4 py-4">
      <label className="flex items-center justify-center gap-2 text-sm text-brass-bright">
        <KeyRound className="size-4" /> {passcode.prompt}
      </label>
      <div key={shakeKey} className={`mt-3 flex gap-2 ${wrong > 0 ? 'animate-shake' : ''}`}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="characters"
          enterKeyHint="go"
          aria-label={passcode.prompt}
          aria-invalid={wrong > 0}
          placeholder="• • • •"
          className={`min-w-0 flex-1 rounded-sm border-2 bg-stone-950/70 px-3 py-2 text-center font-mono text-xl tracking-[0.3em] text-stone-100 uppercase placeholder:text-stone-600 focus:outline-none ${
            wrong > 0 ? 'border-red-700/70' : 'border-stone-600 focus:border-brass'
          }`}
        />
        <button type="submit" disabled={checking} className="rounded-sm bg-brass px-4 text-sm font-semibold text-noir-950 hover:bg-brass-bright disabled:opacity-60">
          Unlock
        </button>
      </div>
      <p className="mt-2 h-5 text-sm text-red-400" aria-live="polite">
        {wrong > 0 ? `Wrong code${wrong > 1 ? ` (${wrong} tries)` : ''}` : ''}
      </p>
      {passcode.hint && wrong >= HINT_AFTER && <HintReveal envelope={envelope} text={passcode.hint} />}
    </form>
  )
}

/** Help stays hidden until the player asks; using it is counted in the case summary. */
function HintReveal({ envelope, text }: { envelope: SealedEnvelope; text: string }) {
  const used = useProgress().hintsUsed?.includes(envelope.id)
  const revealHint = useGameStore((s) => s.revealHint)
  if (used) return <p className="mt-4 font-hand text-xl leading-snug text-amber-200/90">{text}</p>
  return (
    <button
      type="button"
      onClick={() => window.confirm('Read a hint for this envelope? It will be noted in your case summary.') && revealHint(envelope.id)}
      className="mt-4 inline-flex items-center gap-1.5 text-sm text-stone-400 underline-offset-2 hover:text-stone-200 hover:underline"
    >
      <Lightbulb className="size-4" /> Need a hint?
    </button>
  )
}
