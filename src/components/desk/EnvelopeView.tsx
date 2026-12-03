import { FileText, KeyRound, Lock } from 'lucide-react'
import { useState } from 'react'
import { documentsInEnvelope } from '../../engine/scenario'
import { useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import type { SealedEnvelope } from '../../types/scenario'
import { PasscodeModal } from './PasscodeModal'

/** The envelope itself, shown in the desk: sealed with a hint, or opened with its contents. */
export function EnvelopeView({ envelope }: { envelope: SealedEnvelope }) {
  const scenario = useScenario()
  const unlocked = useProgress().unlockedEnvelopeIds.includes(envelope.id)
  const selectDeskItem = useGameStore((s) => s.selectDeskItem)
  const docs = documentsInEnvelope(scenario, envelope.id)
  const [codeOpen, setCodeOpen] = useState(false)
  const hasRule = scenario.rules.some((r) => r.effects.unlockEnvelopeIds?.includes(envelope.id))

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
            <p className="font-hand text-2xl leading-snug text-stone-300">{envelope.hint}</p>
            {envelope.passcode && (
              <>
                <button
                  type="button"
                  onClick={() => setCodeOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded border border-brass/50 bg-brass/10 px-5 py-2 text-sm font-medium text-brass-bright transition hover:bg-brass/20"
                >
                  <KeyRound className="size-4" /> {hasRule ? 'Or enter the code' : 'Enter the code'}
                </button>
                <PasscodeModal envelope={envelope} open={codeOpen} onClose={() => setCodeOpen(false)} />
              </>
            )}
            <p className="mt-4 text-xs tracking-widest text-stone-500 uppercase">
              Contains {docs.length} sealed document{docs.length === 1 ? '' : 's'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
