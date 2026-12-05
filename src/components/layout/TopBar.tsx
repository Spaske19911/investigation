import {
  BookOpen,
  Columns2,
  EllipsisVertical,
  FileText,
  FolderOpen,
  Gavel,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Spline,
  Stamp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { resolveDifficulty } from '../../engine/difficulty'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useAudioStore } from '../../store/audioStore'
import { useAuthStore } from '../../store/authStore'
import { HAS_SERVER } from '../../db/serverApi'
import { useGameStore } from '../../store/gameStore'
import { onlinePlayers } from '../../sync/roomSync'
import { useProgress, useScenario } from '../../store/hooks'
import type { WorkspaceView } from '../../types/game'
import { DifficultyMeter } from '../shared/DifficultyMeter'
import { CaseClock } from './CaseClock'

const VIEWS: { id: WorkspaceView; label: string; icon: typeof FileText }[] = [
  { id: 'desk', label: 'Desk', icon: FileText },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'board', label: 'Board', icon: LayoutDashboard },
]

export function TopBar() {
  const scenario = useScenario()
  const progress = useProgress()
  const savedView = useGameStore((s) => s.view)
  const setView = useGameStore((s) => s.setView)
  const setDeductionOpen = useGameStore((s) => s.setDeductionOpen)
  const setBriefingOpen = useGameStore((s) => s.setBriefingOpen)
  const setLibraryOpen = useGameStore((s) => s.setLibraryOpen)
  const resetCase = useGameStore((s) => s.resetCase)
  const setCoopOpen = useGameStore((s) => s.setCoopOpen)
  const room = useGameStore((s) => s.room)
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const isMobile = useIsMobile()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  // Same rule as App: no split view on a phone.
  const view = isMobile && savedView === 'split' ? 'desk' : savedView
  const views = isMobile ? VIEWS.filter((v) => v.id !== 'split') : VIEWS

  const found = progress.extractionOrder.length
  const confirmReset = () =>
    window.confirm('Reset this case? All pinned clues, strings and unlocks will be lost.') && resetCase()

  const actions: MenuAction[] = [
    { label: muted ? 'Unmute music' : 'Mute music', icon: muted ? VolumeX : Volume2, onClick: toggleMuted, pressed: muted },
    { label: 'Case library', icon: FolderOpen, onClick: () => setLibraryOpen(true) },
    { label: 'Case briefing', icon: BookOpen, onClick: () => setBriefingOpen(true) },
  ]
  if (HAS_SERVER) actions.splice(1, 0, { label: room ? `Room ${room.code}` : 'Play together', icon: Users, onClick: () => setCoopOpen(true) })
  // A shared board is never wiped by one player.
  if (!room?.scenario) actions.push({ label: 'Reset case', icon: RotateCcw, onClick: confirmReset })
  if (user)
    actions.push({
      label: 'Log out',
      detail: user.email,
      icon: LogOut,
      onClick: () => window.confirm(`Log out of ${user.email}?`) && void logout(),
    })

  return (
    <header className="relative z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-white/5 bg-noir-900 px-2 pt-[env(safe-area-inset-top)] shadow-[0_6px_20px_rgb(0_0_0/0.5)] sm:gap-4 sm:px-4">
      {/* Case title */}
      <button
        type="button"
        onClick={() => setLibraryOpen(true)}
        title="Case library"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-1.5 py-1 text-left transition hover:bg-white/5 md:flex-none"
      >
        <div className="hidden size-8 shrink-0 items-center justify-center rounded bg-pin/15 text-pin ring-1 ring-pin/40 sm:flex">
          <Spline className="size-4" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.25em] whitespace-nowrap text-stone-500 uppercase">
            <span className="hidden sm:inline">Noir Casefiles ·</span> Ep. {scenario.episode}
            <DifficultyMeter level={resolveDifficulty(scenario)} inferred={scenario.difficulty === undefined} variant="compact" />
            <CaseClock />
          </div>
          <div className="truncate font-typewriter text-[15px] text-stone-100 sm:text-[17px]">{scenario.title}</div>
        </div>
      </button>

      {room && (
        <button
          type="button"
          onClick={() => setCoopOpen(true)}
          title="Co-op room"
          className="hidden shrink-0 items-center gap-2 rounded-md bg-emerald-950/60 px-2.5 py-1.5 text-xs text-emerald-200 ring-1 ring-emerald-500/30 transition hover:bg-emerald-900/60 sm:flex"
        >
          <Users className="size-3.5" />
          <span className="font-mono tracking-wider">{room.code}</span>
          <span className="text-emerald-300/80">
            {room.state.status === 'lobby' ? 'lobby' : `${onlinePlayers(room).length}/${room.state.players.length} online`}
          </span>
        </button>
      )}

      {/* View switch */}
      <nav className="flex shrink-0 rounded-lg bg-black/40 p-1 ring-1 ring-white/5 md:mx-auto" aria-label="Workspace view">
        {views.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            aria-pressed={view === id}
            aria-label={label}
            className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition sm:px-3 ${
              view === id ? 'bg-noir-700 text-white shadow' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Icon className="size-4 sm:size-3.5" />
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
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <div className="mr-2 hidden items-center gap-4 font-mono text-xs text-stone-400 lg:flex">
          <span>
            Cards <span className="text-stone-100">{found}</span>
          </span>
          <span>
            Strings <span className="text-stone-100">{progress.connections.length}</span>
          </span>
        </div>
        <div className="hidden items-center gap-1.5 md:flex">
          {actions.map(({ label, detail, icon: Icon, onClick, pressed }) => (
            <IconButton key={label} label={detail ? `${label} (${detail})` : label} onClick={onClick} pressed={pressed}>
              <Icon className="size-4" />
            </IconButton>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setDeductionOpen(true)}
          aria-label={progress.solved ? 'Case Closed' : 'Solve Case'}
          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold shadow transition sm:ml-1 sm:px-4 ${
            progress.solved
              ? 'bg-emerald-900/60 text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-900'
              : 'bg-brass text-noir-950 hover:bg-brass-bright'
          }`}
        >
          {progress.solved ? <Stamp className="size-4" /> : <Gavel className="size-4" />}
          <span className="hidden sm:inline">{progress.solved ? 'Case Closed' : 'Solve Case'}</span>
        </button>
        <MoreMenu actions={actions} />
      </div>
    </header>
  )
}

interface MenuAction {
  label: string
  icon: typeof FileText
  onClick: () => void
  pressed?: boolean
  /** Second line in the menu, e.g. the account's email. */
  detail?: string
}

/** Phones: the secondary actions live behind a ⋮ button. */
function MoreMenu({ actions }: { actions: MenuAction[] }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="relative md:hidden">
      <IconButton label="Menu" onClick={() => setOpen((o) => !o)} pressed={open}>
        <EllipsisVertical className="size-5" />
      </IconButton>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onPointerDown={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute top-11 right-0 z-40 w-52 overflow-hidden rounded-lg border border-white/10 bg-noir-850 py-1 shadow-2xl animate-pop-in"
          >
            {actions.map(({ label, detail, icon: Icon, onClick }) => (
              <button
                key={label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  onClick()
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-stone-200 hover:bg-white/5"
              >
                <Icon className="size-4 shrink-0 text-stone-400" />
                <span className="min-w-0">
                  {label}
                  {detail && <span className="block truncate text-xs text-stone-500">{detail}</span>}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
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
