import { Check, Gavel, Hourglass, PenLine, RotateCcw, Snowflake, TriangleAlert } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import {
  EXCLUSIVE_SUSPECT_QUESTIONS,
  findRoleConflicts,
  parseTemplate,
  penaltySeconds,
  type DeductionResult,
} from '../../engine/deduction'
import { cardFace } from '../../engine/scenario'
import { useGameStore, type RoomSession } from '../../store/gameStore'
import { onlinePlayers } from '../../sync/roomSync'
import { useProgress, useScenario } from '../../store/hooks'
import type { DeductionQuestion } from '../../types/scenario'
import { Modal } from '../shared/Modal'
import { CaseClosed } from './CaseClosed'

export function DeductionModal() {
  const open = useGameStore((s) => s.deductionOpen)
  const setOpen = useGameStore((s) => s.setDeductionOpen)
  const progress = useProgress()
  const { deduction } = useScenario()
  const [showSheet, setShowSheet] = useState(false)
  const finished = progress.solved || progress.revealed
  const cold = !finished && deduction.maxAttempts !== undefined && progress.strikes >= deduction.maxAttempts

  const close = () => {
    setOpen(false)
    setShowSheet(false)
  }

  return (
    <Modal open={open} onClose={close} label="Solve the case" width="max-w-3xl">
      {finished && !showSheet ? (
        <CaseClosed onClose={close} onReview={() => setShowSheet(true)} />
      ) : cold ? (
        <ColdCase />
      ) : (
        <DeductionSheetView onSolved={() => setShowSheet(false)} />
      )}
    </Modal>
  )
}

function DeductionSheetView({ onSolved }: { onSolved: () => void }) {
  const scenario = useScenario()
  const progress = useProgress()
  const setAnswer = useGameStore((s) => s.setDeductionAnswer)
  const submit = useGameStore((s) => s.submitDeduction)
  const [result, setResult] = useState<DeductionResult | null>(null)
  const remaining = useCountdown(progress.lockedUntil)
  const finished = progress.solved || progress.revealed
  const room = useGameStore((s) => (s.room?.scenario ? s.room : null))

  const { deduction } = scenario
  const parts = useMemo(() => parseTemplate(deduction.template), [deduction.template])
  const questions = useMemo(() => new Map(deduction.questions.map((q) => [q.id, q])), [deduction.questions])
  const answered = deduction.questions.filter((q) => progress.deductionAnswers[q.id]).length
  const complete = answered === deduction.questions.length
  const answers = progress.deductionAnswers

  // One suspect can't fill two roles (killer / accomplice / cleared).
  const conflicts = findRoleConflicts(deduction, answers)
  const lockedFor = (questionId: string): Map<string, string> => {
    const locked = new Map<string, string>()
    if (!EXCLUSIVE_SUSPECT_QUESTIONS.includes(questionId)) return locked
    for (const other of deduction.questions) {
      if (other.id === questionId || other.source !== 'suspect' || !EXCLUSIVE_SUSPECT_QUESTIONS.includes(other.id)) continue
      const picked = answers[other.id]
      if (picked) locked.set(picked, other.label)
    }
    return locked
  }

  const onSubmit = () => {
    const r = submit()
    if (!r) return
    setResult(r)
    if (r.solved) onSolved()
  }

  return (
    <div className="paper paper-cream rounded-sm px-5 py-7 sm:py-9 sm:px-12">
      <header className="border-b-2 border-ink/60 pb-4">
        <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-ink-soft uppercase">
          <Gavel className="size-3.5" /> Closing report · Episode {scenario.episode}
        </div>
        <h2 className="mt-2 font-typewriter text-3xl text-ink">Solve the case</h2>
        <p className="mt-2 text-sm text-ink-soft">{deduction.intro}</p>
      </header>

      <p className="mt-8 font-typewriter text-[19px] leading-[2.6] text-ink">
        {parts.map((part, i) => {
          if (part.kind === 'text') return <Fragment key={i}>{part.text}</Fragment>
          const q = questions.get(part.questionId)
          if (!q) return null
          return (
            <BlankSelect
              key={i}
              question={q}
              value={answers[q.id] ?? ''}
              locked={lockedFor(q.id)}
              onChange={(v) => {
                setAnswer(q.id, v)
                setResult(null)
              }}
            />
          )
        })}
      </p>

      <p className="mt-5 text-xs text-ink-soft">
        Evidence blanks list the cards on your board. Missing something? Pin it from the documents.
      </p>

      {conflicts.length > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded border-2 border-amber-700/60 bg-amber-600/10 px-4 py-3 text-amber-900">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            {conflicts
              .map(([a, b]) => `“${questions.get(a)?.label}” and “${questions.get(b)?.label}” name the same person.`)
              .join(' ')}{' '}
            One suspect can't fill both roles. Change one of them.
          </p>
        </div>
      )}

      {room?.state.lastReport && !room.state.lastReport.solved && (
        <div key={room.state.attempts} className="mt-6 flex items-start gap-3 rounded border-2 border-red-800/60 bg-red-800/10 px-4 py-3 text-red-900 animate-shake">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Last report: {room.state.lastReport.correct} of {room.state.lastReport.total} answers were correct.
            </p>
            <p className="text-sm opacity-80">The report doesn't say which. Talk it over before you sign again.</p>
          </div>
        </div>
      )}

      {result && !result.solved && result.unansweredIds.length === 0 && (
        <div key={progress.attempts} className="mt-6 flex items-start gap-3 rounded border-2 border-red-800/60 bg-red-800/10 px-4 py-3 text-red-900 animate-shake">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">
              {result.correctIds.length} of {result.total} answers are correct.
            </p>
            <p className="text-sm opacity-80">
              The report doesn't say which. {result.incorrectIds.length === 1 ? 'One detail is off.' : 'Go back to the board before you file again.'}
            </p>
          </div>
        </div>
      )}

      {!finished && (progress.strikes > 0 || deduction.maxAttempts) && (
        <p className="mt-4 text-xs text-ink-soft">
          {deduction.maxAttempts
            ? `Wrong reports: ${progress.strikes} of ${deduction.maxAttempts}. When they run out, the case goes cold.`
            : `Wrong reports: ${progress.strikes}.`}{' '}
          Each wrong report locks the form for longer ({penaltySeconds(1)} s, {penaltySeconds(2)} s, {penaltySeconds(3)} s, up to{' '}
          {penaltySeconds(9) / 60} min).
        </p>
      )}

      {room ? (
        <SignOffPanel room={room} ready={complete && conflicts.length === 0 && remaining === 0 && !finished} remaining={remaining} />
      ) : (
        <footer className="mt-8 flex items-center justify-between gap-4 border-t border-ink/20 pt-5">
          <span className="text-xs tracking-wider text-ink-soft uppercase">
            {answered}/{deduction.questions.length} filled · {progress.attempts} report{progress.attempts === 1 ? '' : 's'} filed
          </span>
          <button
            type="button"
            disabled={!complete || conflicts.length > 0 || remaining > 0 || finished}
            onClick={onSubmit}
            className="flex items-center gap-2 rounded bg-red-800 px-6 py-2.5 text-sm font-semibold tracking-wide text-white shadow transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-stone-500"
          >
            {remaining > 0 ? (
              <>
                <Hourglass className="size-4" /> Review your theory · {formatSeconds(remaining)}
              </>
            ) : (
              <>
                <Gavel className="size-4" /> Submit report
              </>
            )}
          </button>
        </footer>
      )}
    </div>
  )
}

/** Seconds left until `until` (epoch ms), ticking while positive. */
function useCountdown(until: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (until <= Date.now()) return
    const t = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= until) window.clearInterval(t)
    }, 250)
    return () => window.clearInterval(t)
  }, [until])
  return Math.max(0, Math.ceil((until - now) / 1000))
}

const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** All strikes used: the player can only see the answer or start over. */
function ColdCase() {
  const scenario = useScenario()
  const progress = useProgress()
  const revealSolution = useGameStore((s) => s.revealSolution)
  const resetCase = useGameStore((s) => s.resetCase)
  return (
    <div className="paper paper-cream rounded-sm px-5 py-8 sm:py-10 text-center sm:px-12">
      <Snowflake className="mx-auto size-10 text-sky-900/70" />
      <p className="mt-4 text-[11px] tracking-[0.25em] text-ink-soft uppercase">Episode {scenario.episode} · {scenario.title}</p>
      <h2 className="mt-2 font-typewriter text-3xl text-ink">The case has gone cold</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
        You filed {progress.strikes} wrong report{progress.strikes === 1 ? '' : 's'}. The department has pulled the file. You can read what really
        happened, or start the investigation over with a clean board.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => window.confirm('Start over? Your board will be cleared.') && resetCase()}
          className="flex items-center gap-2 rounded border border-ink/30 px-4 py-2 text-sm text-ink hover:bg-black/5"
        >
          <RotateCcw className="size-4" /> Start over
        </button>
        <button type="button" onClick={revealSolution} className="rounded bg-ink px-5 py-2 text-sm font-semibold text-paper hover:bg-black">
          Reveal the solution
        </button>
      </div>
    </div>
  )
}

function BlankSelect({
  question,
  value,
  locked,
  onChange,
}: {
  question: DeductionQuestion
  value: string
  /** Suspect id → label of the other role it already fills. */
  locked: Map<string, string>
  onChange: (value: string) => void
}) {
  const scenario = useScenario()
  const { extractionOrder: order, cards } = useProgress()

  const options =
    question.source === 'suspect'
      ? scenario.suspects.map((s) => ({ id: s.id, label: s.name }))
      : order.flatMap((id) => {
          const card = cards[id]
          if (!card) return []
          const text = cardFace(scenario, card).text
          return [{ id, label: text.length > 70 ? `${text.slice(0, 69)}…` : text }]
        })

  return (
    <label className="relative mx-1 inline-block align-baseline">
      <span className="sr-only">{question.label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`max-w-[min(19rem,72vw)] cursor-pointer appearance-none truncate border-b-2 bg-transparent px-1 pr-5 font-typewriter text-[17px] leading-tight transition focus:outline-none ${
          value ? 'border-ink text-red-900' : 'border-dashed border-ink/50 text-ink-soft'
        } hover:bg-black/5 focus:bg-black/5`}
      >
        <option value="" disabled>
          {question.placeholder ?? question.label}…
        </option>
        {options.length === 0 && (
          <option value="" disabled>
            (pin clues to the board first)
          </option>
        )}
        {options.map((o) => {
          const takenAs = o.id !== value ? locked.get(o.id) : undefined
          return (
            <option key={o.id} value={o.id} disabled={Boolean(takenAs)}>
              {takenAs ? `${o.label} (already ${takenAs})` : o.label}
            </option>
          )
        })}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-[10px] text-ink-soft">▼</span>
      <span className="absolute -top-3.5 left-1 font-sans text-[9px] font-semibold tracking-[0.18em] text-ink-soft/80 uppercase">
        {question.label}
      </span>
    </label>
  )
}

/** Co-op: the shared report is filed once every detective who is online has signed it. */
function SignOffPanel({ room, ready, remaining }: { room: RoomSession; ready: boolean; remaining: number }) {
  const signOff = useGameStore((s) => s.signOffReport)
  const { state } = room
  const online = onlinePlayers(room)
  const signed = state.signedOff.includes(room.me)

  return (
    <footer className="mt-8 border-t border-ink/20 pt-5">
      <p className="text-xs text-ink-soft">
        Everyone fills in the same report. It is filed when every detective online has signed; changing any answer clears the signatures.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {state.players.map((p) => {
          const isSigned = state.signedOff.includes(p.id)
          const away = !online.includes(p.id)
          return (
            <li
              key={p.id}
              className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs ${
                isSigned ? 'border-emerald-800/60 bg-emerald-700/10 text-emerald-900' : 'border-ink/25 text-ink-soft'
              }`}
            >
              {isSigned ? <Check className="size-3.5" /> : <PenLine className="size-3.5" />}
              {p.name}
              {p.id === room.me && ' (you)'}
              <span className="opacity-70">· {isSigned ? 'signed' : away ? 'away' : 'not signed'}</span>
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-4">
        <span className="text-xs tracking-wider text-ink-soft uppercase">
          {state.attempts} report{state.attempts === 1 ? '' : 's'} filed
        </span>
        {signed ? (
          <button
            type="button"
            onClick={() => signOff(false)}
            className="flex items-center gap-2 rounded border border-ink/30 px-5 py-2.5 text-sm text-ink hover:bg-black/5"
          >
            Withdraw my signature
          </button>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => signOff(true)}
            className="flex items-center gap-2 rounded bg-red-800 px-6 py-2.5 text-sm font-semibold tracking-wide text-white shadow transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-stone-500"
          >
            {remaining > 0 ? (
              <>
                <Hourglass className="size-4" /> Review your theory · {formatSeconds(remaining)}
              </>
            ) : (
              <>
                <Gavel className="size-4" /> Sign off report
              </>
            )}
          </button>
        )}
      </div>
    </footer>
  )
}
