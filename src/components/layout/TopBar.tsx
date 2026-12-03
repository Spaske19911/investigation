import { BookOpen, Columns2, FileText, FolderOpen, Gavel, LayoutDashboard, RotateCcw, Spline, Stamp, Volume2, VolumeX } from 'lucide-react'
import type { ReactNode } from 'react'
import { resolveDifficulty } from '../../engine/difficulty'
import { useAudioStore } from '../../store/audioStore'
import { useGameStore } from '../../store/gameStore'
import { useProgress, useScenario } from '../../store/hooks'
import type { WorkspaceView } from '../../types/game'
import { DifficultyMeter } from '../shared/DifficultyMeter'

const VIEWS: { id: WorkspaceView; label: string; icon: typeof FileText }[] = [
  { id: 'desk', label: 'Desk', icon: FileText },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'board', label: 'Board', icon: LayoutDashboard },
]

export function TopBar() {
  const scenario = useScenario()
  const progress = useProgress()
  const view = useGameStore((s) => s.view)
  const setView = useGameStore((s) => s.setView)
  const setDeductionOpen = useGameStore((s) => s.setDeductionOpen)
  const setBriefingOpen = useGameStore((s) => s.setBriefingOpen)
  const setLibraryOpen = useGameStore((s) => s.setLibraryOpen)
  const resetCase = useGameStore((s) => s.resetCase)
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)

  const found = progress.extractionOrder.length

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-4 border-b border-white/5 bg-noir-900 px-4 shadow-[0_6px_20px_rgb(0_0_0/0.5)]">
      {/* Case title */}
      <button
        type="button"
        onClick={() => setLibraryOpen(true)}
        title="Case library"
        className="-ml-1.5 flex min-w-0 items-center gap-3 rounded-md px-1.5 py-1 text-left transition hover:bg-white/5"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded bg-pin/15 text-pin ring-1 ring-pin/40">
          <Spline className="size-4" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.25em] text-stone-500 uppercase">
            Noir Casefiles · Ep. {scenario.episode}
            <DifficultyMeter level={resolveDifficulty(scenario)} inferred={scenario.difficulty === undefined} variant="compact" />
          </div>
          <div className="truncate font-typewriter text-[17px] text-stone-100">{scenario.title}</div>
        </div>
      </button>

      {/* View switch */}
      <nav className="mx-auto flex rounded-lg bg-black/40 p-1 ring-1 ring-white/5" aria-label="Workspace view">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            aria-pressed={view === id}
            className={`relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              view === id ? 'bg-noir-700 text-white shadow' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Icon className="size-3.5" />
            <span className="hidden sm:inline">{label}</span>
            {id === 'board' && found > 0 && (
              <span key={found} className="rounded-full bg-pin px-1.5 text-[10px] font-bold text-white tabular-nums animate-pop-in">
                {found}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Stats & actions */}
      <div className="flex items-center gap-1.5">
        <div className="mr-2 hidden items-center gap-4 font-mono text-xs text-stone-400 lg:flex">
          <span>
            Clues <span className="text-stone-100">{found}</span>/{scenario.clues.length}
          </span>
          <span>
            Strings <span className="text-stone-100">{progress.connections.length}</span>
          </span>
        </div>
        <IconButton label={muted ? 'Unmute music' : 'Mute music'} onClick={toggleMuted} pressed={muted}>
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </IconButton>
        <IconButton label="Case library" onClick={() => setLibraryOpen(true)}>
          <FolderOpen className="size-4" />
        </IconButton>
        <IconButton label="Case briefing" onClick={() => setBriefingOpen(true)}>
          <BookOpen className="size-4" />
        </IconButton>
        <IconButton
          label="Reset case"
          onClick={() => window.confirm('Reset this case? All pinned clues, strings and unlocks will be lost.') && resetCase()}
        >
          <RotateCcw className="size-4" />
        </IconButton>
        <button
          type="button"
          onClick={() => setDeductionOpen(true)}
          className={`ml-1 flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold shadow transition ${
            progress.solved
              ? 'bg-emerald-900/60 text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-900'
              : 'bg-brass text-noir-950 hover:bg-brass-bright'
          }`}
        >
          {progress.solved ? <Stamp className="size-4" /> : <Gavel className="size-4" />}
          {progress.solved ? 'Case Closed' : 'Solve Case'}
        </button>
      </div>
    </header>
  )
}

function IconButton({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: ReactNode; pressed?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-md text-stone-400 transition hover:bg-white/5 hover:text-stone-100"
    >
      {children}
    </button>
  )
}
