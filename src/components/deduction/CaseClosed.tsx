import { Check, Fish, Handshake, KeyRound, Minus, RotateCcw, Skull } from 'lucide-react'
import type { ClueNode } from '../../types/scenario'
import { HAS_SERVER } from '../../db/serverApi'
import { getSuspect } from '../../engine/scenario'
import { formatDuration } from '../../engine/time'
import { useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import { CaseLeaderboard } from './CaseLeaderboard'

export function CaseClosed({ onClose, onReview }: { onClose: () => void; onReview: () => void }) {
  const scenario = useScenario()
  const progress = useProgress()
  const resetCase = useGameStore((s) => s.resetCase)
  // Co-op: the team that worked the case (no solo leaderboard or replay for a shared board).
  const team = useGameStore((s) => (s.room?.scenario ? s.room.state.players : null))

  // Culprit badges appear only in cases with an accomplice; labels come from the case (so they're localised).
  const accompliceQ = scenario.deduction.questions.find((q) => q.id === 'accomplice')
  const killerQ = scenario.deduction.questions.find((q) => q.id === 'killer')
  const culprits = accompliceQ
    ? [
        { question: killerQ, tone: 'killer' as const },
        { question: accompliceQ, tone: 'accomplice' as const },
      ].flatMap(({ question, tone }) =>
        question
          ? question.correctAnswerIds.flatMap((id) => {
              const suspect = getSuspect(scenario, id)
              return suspect ? [{ key: `${question.id}-${id}`, label: question.label, suspect, tone }] : []
            })
          : [],
      )
    : []

  // Post-game breakdown: what mattered vs. which leads were traps.
  const answerClues = new Set(scenario.deduction.questions.filter((q) => q.source === 'clue').flatMap((q) => q.correctAnswerIds))
  const ruleClues = new Set(
    scenario.rules
      .filter((r) => r.effects.unlockEnvelopeIds?.length || r.effects.revealTag)
      .flatMap((r) => [...(r.when.allOf ?? []), ...(r.when.anyOf ?? [])].flat()),
  )
  const keyLeads = scenario.clues.filter((c) => !c.isRedHerring && (answerClues.has(c.id) || ruleClues.has(c.id)))
  const herrings = scenario.clues.filter((c) => c.isRedHerring)
  const chased = herrings.filter((c) => progress.cards[c.id]).length
  const solvedByPlayer = progress.solved

  const stats = [
    { label: solvedByPlayer ? 'Solved in' : 'Time spent', value: formatDuration(progress.solvedMs ?? progress.elapsedMs ?? 0) },
    { label: 'Clues found', value: `${scenario.clues.filter((c) => progress.cards[c.id]).length}/${scenario.clues.length}` },
    { label: 'Cards pinned', value: progress.extractionOrder.length },
    { label: 'Strings tied', value: progress.connections.length },
    { label: 'Envelopes opened', value: `${progress.unlockedEnvelopeIds.length}/${scenario.envelopes.length}` },
    { label: 'Wrong reports', value: progress.strikes },
    { label: 'Hints used', value: progress.hintsUsed?.length ?? 0 },
  ]
  const codeLocks = scenario.envelopes.filter((e) => e.passcode?.solution)

  return (
    <div className="paper paper-cream relative overflow-hidden rounded-sm px-5 py-8 sm:py-10 sm:px-12">
      <div
        className={`pointer-events-none absolute top-7 right-16 animate-stamp rounded-sm border-[4px] px-3 py-0.5 font-typewriter text-2xl tracking-[0.2em] uppercase opacity-85 mix-blend-multiply ${
          solvedByPlayer ? 'border-red-700 text-red-700' : 'border-sky-900 text-sky-900'
        }`}
      >
        {solvedByPlayer ? 'Case Closed' : 'Unsolved'}
      </div>

      <p className="text-[11px] tracking-[0.25em] text-ink-soft uppercase">
        Episode {scenario.episode} · {scenario.title}
      </p>
      <h2 className="mt-14 font-typewriter text-2xl leading-snug text-ink sm:text-[28px]">
        {scenario.solution.headline}
      </h2>

      {culprits.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-3">
          {culprits.map(({ key, label, suspect, tone }) => {
            const Icon = tone === 'killer' ? Skull : Handshake
            return (
              <div
                key={key}
                className={`flex items-center gap-3 rounded-sm border-2 px-3.5 py-2 ${
                  tone === 'killer' ? 'border-red-800 bg-red-800/10' : 'border-amber-800/70 bg-amber-700/10'
                }`}
              >
                <Icon className={`size-5 ${tone === 'killer' ? 'text-red-800' : 'text-amber-800'}`} />
                <div className="leading-tight">
                  <div
                    className={`text-[10px] font-bold tracking-[0.2em] uppercase ${tone === 'killer' ? 'text-red-800' : 'text-amber-800'}`}
                  >
                    {label}
                  </div>
                  <div className="font-typewriter text-lg text-ink">{suspect.name}</div>
                  <div className="text-xs text-ink-soft">{suspect.role}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="mt-6 space-y-3 font-serif text-[15px] leading-relaxed text-ink">
        {scenario.solution.summary.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {codeLocks.length > 0 && (
        <section className="mt-8 border-t border-ink/25 pt-5">
          <h3 className="text-[11px] font-bold tracking-[0.22em] text-ink-soft uppercase">How the codes worked</h3>
          <ul className="mt-3 space-y-2 font-serif text-[15px] leading-relaxed text-ink">
            {codeLocks.map((e) => (
              <li key={e.id}>
                <span className="font-typewriter font-bold">{e.passcode!.code}</span> · {e.title}: {e.passcode!.solution}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(keyLeads.length > 0 || herrings.length > 0) && (
        <section className="mt-8 border-t border-ink/25 pt-5">
          <h3 className="text-[11px] font-bold tracking-[0.22em] text-ink-soft uppercase">Case breakdown</h3>
          <div className={`mt-3 grid gap-5 ${herrings.length ? 'sm:grid-cols-2' : ''}`}>
            <ClueList title="Leads that cracked it" icon={KeyRound} clues={keyLeads} pinned={progress.cards} tone="text-red-800" />
            {herrings.length > 0 && (
              <ClueList
                title={`Red herrings · you chased ${chased} of ${herrings.length}`}
                icon={Fish}
                clues={herrings}
                pinned={progress.cards}
                tone="text-sky-900"
              />
            )}
          </div>
        </section>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-3 border-t border-ink/25 pt-5 sm:grid-cols-4 lg:grid-cols-7">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-[10px] tracking-[0.2em] text-ink-soft uppercase">{s.label}</dt>
            <dd className="font-typewriter text-2xl text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>

      {team && (
        <p className="mt-6 text-sm text-ink-soft">
          Worked by {team.map((p) => p.name).join(', ')} · {progress.attempts} report{progress.attempts === 1 ? '' : 's'} filed
        </p>
      )}
      {HAS_SERVER && !team && <CaseLeaderboard scenarioId={scenario.id} />}

      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onReview} className="rounded px-4 py-2 text-sm text-ink-soft hover:bg-black/10">
          View my report
        </button>
        {!team && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Replay from scratch? Your board will be cleared.')) resetCase()
            }}
            className="flex items-center gap-2 rounded px-4 py-2 text-sm text-ink-soft hover:bg-black/10"
          >
            <RotateCcw className="size-4" /> Replay case
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded bg-ink px-5 py-2 text-sm font-semibold text-paper shadow hover:bg-black"
        >
          Back to the board
        </button>
      </div>
    </div>
  )
}

function ClueList({
  title,
  icon: Icon,
  clues,
  pinned,
  tone,
}: {
  title: string
  icon: typeof Fish
  clues: ClueNode[]
  pinned: Record<string, unknown>
  tone: string
}) {
  return (
    <div>
      <p className={`flex items-center gap-1.5 text-xs font-semibold ${tone}`}>
        <Icon className="size-3.5" /> {title}
      </p>
      <ul className="mt-2 space-y-1">
        {clues.map((c) => {
          const found = Boolean(pinned[c.id])
          return (
            <li key={c.id} className={`flex items-start gap-2 text-sm ${found ? 'text-ink' : 'text-ink-soft/70'}`}>
              {found ? <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-800" /> : <Minus className="mt-0.5 size-3.5 shrink-0" />}
              <span className="font-typewriter">{c.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
