import { Gavel, MousePointerClick, Mail, Move, Spline, UserRound } from 'lucide-react'
import { resolveDifficulty } from '../../engine/difficulty'
import { useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import { DifficultyMeter } from '../shared/DifficultyMeter'
import { Modal } from '../shared/Modal'

const HOW_TO = [
  {
    icon: MousePointerClick,
    text: 'Read the documents on the desk. Nothing is marked: click any paragraph, dialogue line or table row to pin it as a card. Deciding what matters is your job.',
  },
  { icon: Move, text: 'Drag cards around the board. Drag the background to pan; scroll or pinch to zoom.' },
  { icon: Spline, text: "Click a card, then another card, to tie them with red string (click the first card again or press Esc to cancel). Click a string to cut it." },
  { icon: Mail, text: 'Tie the right two facts together and a sealed envelope will open with new evidence.' },
  { icon: Gavel, text: 'When you have a theory, press Solve Case and fill in the closing report.' },
]

export function BriefingModal() {
  const scenario = useScenario()
  const { briefingSeen } = useProgress()
  const briefingOpen = useGameStore((s) => s.briefingOpen)
  const markBriefingSeen = useGameStore((s) => s.markBriefingSeen)

  return (
    <Modal open={briefingOpen || !briefingSeen} onClose={markBriefingSeen} label="Case briefing" width="max-w-3xl">
      <div className="paper paper-cream rounded-sm px-5 py-7 sm:py-9 sm:px-12">
        <p className="text-[11px] tracking-[0.25em] text-ink-soft uppercase">
          Episode {scenario.episode} · {scenario.setting}
        </p>
        <h1 className="mt-2 font-typewriter text-4xl text-ink">{scenario.title}</h1>
        <p className="mt-2 font-serif text-ink-soft italic">{scenario.tagline}</p>
        <DifficultyMeter level={resolveDifficulty(scenario)} inferred={scenario.difficulty === undefined} className="mt-3" />

        <div className="mt-6 space-y-3 font-typewriter leading-relaxed text-ink">
          {scenario.briefing.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <div className="rounded-sm border-2 border-red-800/50 bg-red-900/5 p-3 sm:col-span-2">
            <div className="text-[10px] font-semibold tracking-[0.2em] text-red-800 uppercase">Victim</div>
            <div className="font-typewriter text-lg text-ink">{scenario.victim.name}</div>
            <div className="text-sm text-ink-soft">{scenario.victim.description}</div>
          </div>
          {scenario.suspects.map((s) => (
            <div key={s.id} className="flex gap-3 rounded-sm border border-ink/20 bg-white/30 p-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/10 text-ink-soft">
                <UserRound className="size-5" />
              </div>
              <div>
                <div className="font-typewriter text-ink">{s.name}</div>
                <div className="text-[10px] font-semibold tracking-[0.18em] text-ink-soft uppercase">{s.role}</div>
                <div className="mt-1 text-sm leading-snug text-ink-soft">{s.description}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 border-t border-ink/20 pt-5">
          <div className="text-[10px] font-semibold tracking-[0.2em] text-ink-soft uppercase">How to investigate</div>
          <ul className="mt-3 space-y-2">
            {HOW_TO.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-ink">
                <Icon className="mt-0.5 size-4 shrink-0 text-red-800" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={markBriefingSeen}
            className="rounded bg-red-800 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-700"
          >
            Open the case file
          </button>
        </div>
      </div>
    </Modal>
  )
}
