import { Check, Copy, Crown, DoorOpen, LogIn, Play, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { HAS_SERVER } from '../../db/serverApi'
import { inviteUrl } from '../../db/roomApi'
import { MAX_PLAYERS, MIN_PLAYERS, ROLE_INFO, roleSplit } from '../../engine/coop'
import { useAuthStore } from '../../store/authStore'
import { selectScenario, useGameStore, type RoomSession } from '../../store/gameStore'
import { createRoom, joinRoom, leaveRoom, onlinePlayers, startRoom } from '../../sync/roomSync'
import type { CoopRoleId } from '../../types/scenario'
import { Modal } from '../shared/Modal'

/** A room code from an invite link (…?room=GH-4821), read once when the page opens. */
const INVITE = new URLSearchParams(window.location.search).get('room')?.trim() ?? ''
const NAME_KEY = 'noir-player-name'

/** Create or join a co-op room, wait in its lobby, or see who holds which files. */
export function CoopModal() {
  const open = useGameStore((s) => s.coopOpen)
  const setOpen = useGameStore((s) => s.setCoopOpen)
  const room = useGameStore((s) => s.room)

  // An invite link opens the join form; the code is then dropped from the address bar.
  useEffect(() => {
    if (!INVITE) return
    if (useGameStore.getState().room?.code !== INVITE.toUpperCase()) setOpen(true)
    const url = new URL(window.location.href)
    url.searchParams.delete('room')
    window.history.replaceState(null, '', url)
  }, [setOpen])

  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Play together" width="max-w-2xl">
      <div className="paper paper-cream rounded-sm px-5 py-7 sm:px-10 sm:py-9">
        <header className="border-b-2 border-ink/60 pb-4">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-ink-soft uppercase">
            <Users className="size-3.5" /> Co-op investigation · {MIN_PLAYERS}–{MAX_PLAYERS} detectives
          </div>
          <h2 className="mt-2 font-typewriter text-3xl text-ink">Play together</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Each detective reads only the files of their own role. Pin what you find to the shared board, tie the strings together, and sign the
            closing report as a team.
          </p>
        </header>
        {!HAS_SERVER ? (
          <p className="mt-6 text-sm text-ink">Co-op needs the case server. Set VITE_API_URL to play together.</p>
        ) : !room ? (
          <StartOrJoin />
        ) : room.state.status === 'lobby' ? (
          <Lobby room={room} />
        ) : (
          <RoomPanel room={room} />
        )}
      </div>
    </Modal>
  )
}

function usePlayerName() {
  const email = useAuthStore((s) => s.user?.email ?? '')
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? email.split('@')[0] ?? '')
  const save = (value: string) => {
    setName(value)
    localStorage.setItem(NAME_KEY, value)
  }
  return [name, save] as const
}

function StartOrJoin() {
  const caseTitle = useGameStore((s) => selectScenario(s).title)
  const [name, setName] = usePlayerName()
  const [code, setCode] = useState(INVITE)
  const [busy, setBusy] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState('')

  const run = async (kind: 'create' | 'join', task: () => Promise<unknown>) => {
    setBusy(kind)
    setError('')
    try {
      await task()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }
  const join = (e: FormEvent) => {
    e.preventDefault()
    void run('join', () => joinRoom(code, name))
  }

  return (
    <div className="mt-6 space-y-6">
      <label className="block">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-ink-soft uppercase">Your name in the room</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 24))}
          className="mt-1 w-full rounded-sm border-2 border-ink/30 bg-white/50 px-3 py-2 font-typewriter text-ink focus:border-ink focus:outline-none"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-sm border border-ink/20 bg-white/30 p-4">
          <h3 className="font-typewriter text-lg text-ink">Open a room</h3>
          <p className="mt-1 text-sm text-ink-soft">
            For the case on your desk: <span className="text-ink">{caseTitle}</span>. Pick another one in the case library first if you like.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run('create', () => createRoom(name))}
            className="mt-3 flex items-center gap-2 rounded bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            <Users className="size-4" /> {busy === 'create' ? 'Opening…' : 'Create room'}
          </button>
        </section>

        <form onSubmit={join} className="rounded-sm border border-ink/20 bg-white/30 p-4">
          <h3 className="font-typewriter text-lg text-ink">Join a room</h3>
          <p className="mt-1 text-sm text-ink-soft">Enter the code the host shared with you.</p>
          <div className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 8))}
              placeholder="GH-4821"
              aria-label="Room code"
              autoCapitalize="characters"
              spellCheck={false}
              className="w-32 min-w-0 rounded-sm border-2 border-ink/30 bg-white/50 px-2 py-1.5 text-center font-mono tracking-widest text-ink uppercase focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy !== null || code.trim().length < 6}
              className="flex items-center gap-1.5 rounded bg-ink px-3 py-1.5 text-sm font-semibold text-paper hover:bg-black disabled:opacity-50"
            >
              <LogIn className="size-4" /> {busy === 'join' ? 'Joining…' : 'Join'}
            </button>
          </div>
        </form>
      </div>
      {error && <p className="text-sm text-red-800">{error}</p>}
    </div>
  )
}

function CopyButton({ text, children }: { text: string; children: ReactNode }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text)
        setDone(true)
        window.setTimeout(() => setDone(false), 1500)
      }}
      className="flex items-center gap-1.5 rounded border border-ink/30 px-2.5 py-1 text-xs text-ink hover:bg-black/5"
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {children}
    </button>
  )
}

const roleNames = (roles: CoopRoleId[]) => roles.map((r) => ROLE_INFO[r].name).join(' + ')

function PlayerRow({ room, playerId, roles, extra }: { room: RoomSession; playerId: string; roles?: CoopRoleId[]; extra?: ReactNode }) {
  const player = room.state.players.find((p) => p.id === playerId)!
  const online = onlinePlayers(room).includes(playerId)
  return (
    <li className="flex items-start gap-3 rounded-sm border border-ink/15 bg-white/30 px-3 py-2">
      <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${online ? 'bg-emerald-600' : 'bg-stone-400'}`} title={online ? 'Online' : 'Away'} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-typewriter text-ink">
          {player.name}
          {playerId === room.me && <span className="text-xs text-ink-soft">(you)</span>}
          {playerId === room.state.hostId && <Crown className="size-3.5 text-amber-700" aria-label="Host" />}
        </div>
        {roles && roles.length > 0 && (
          <div className="text-xs text-ink-soft">
            {roleNames(roles)} · {roles.map((r) => ROLE_INFO[r].holds.toLowerCase()).join('; ')}
          </div>
        )}
      </div>
      {extra}
    </li>
  )
}

function Lobby({ room }: { room: RoomSession }) {
  const { state } = room
  const isHost = state.hostId === room.me
  const split = roleSplit(Math.max(MIN_PLAYERS, state.players.length))
  const host = state.players.find((p) => p.id === state.hostId)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const start = async () => {
    setBusy(true)
    setError('')
    try {
      await startRoom()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.18em] text-ink-soft uppercase">Room code</div>
          <div className="font-mono text-4xl tracking-[0.2em] text-red-900">{room.code}</div>
        </div>
        <div className="ml-auto flex gap-2">
          <CopyButton text={room.code}>Code</CopyButton>
          <CopyButton text={inviteUrl(room.code)}>Invite link</CopyButton>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        Case: <span className="text-ink">{state.caseTitle}</span> · Episode {state.episode}
      </p>

      <h3 className="mt-6 text-[11px] font-semibold tracking-[0.18em] text-ink-soft uppercase">
        Detectives ({state.players.length}/{MAX_PLAYERS}) and the files they will hold
      </h3>
      <ul className="mt-2 space-y-2">
        {state.players.map((p, i) => (
          <PlayerRow key={p.id} room={room} playerId={p.id} roles={state.players.length >= MIN_PLAYERS ? split[i] : undefined} />
        ))}
      </ul>
      {state.players.length < MIN_PLAYERS && (
        <p className="mt-3 text-sm text-ink-soft">
          Waiting for at least one more detective. With 2 players each holds two roles; with 3 the last player holds two; with 4 everyone
          has one.
        </p>
      )}

      {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
      <footer className="mt-7 flex items-center justify-between gap-3 border-t border-ink/20 pt-5">
        <button
          type="button"
          onClick={() => void leaveRoom()}
          className="flex items-center gap-1.5 rounded px-3 py-2 text-sm text-ink-soft hover:bg-black/5 hover:text-ink"
        >
          <DoorOpen className="size-4" /> Leave
        </button>
        {isHost ? (
          <button
            type="button"
            disabled={busy || state.players.length < MIN_PLAYERS}
            onClick={() => void start()}
            className="flex items-center gap-2 rounded bg-red-800 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-stone-500"
          >
            <Play className="size-4" /> Start investigation
          </button>
        ) : (
          <span className="text-sm text-ink-soft">Waiting for {host?.name ?? 'the host'} to start…</span>
        )}
      </footer>
    </div>
  )
}

function RoomPanel({ room }: { room: RoomSession }) {
  const { state } = room
  const leave = () => {
    if (window.confirm(`Step out of room ${room.code}? Your files stay with your role; rejoin any time with the code.`)) void leaveRoom()
  }
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.18em] text-ink-soft uppercase">Room</div>
          <div className="font-mono text-3xl tracking-[0.2em] text-red-900">{room.code}</div>
        </div>
        <div className="ml-auto">
          <CopyButton text={inviteUrl(room.code)}>Rejoin link</CopyButton>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {state.caseTitle} · {state.status === 'playing' ? 'investigation under way' : state.status === 'solved' ? 'case closed' : 'case gone cold'}
      </p>
      <ul className="mt-5 space-y-2">
        {state.players.map((p) => (
          <PlayerRow key={p.id} room={room} playerId={p.id} roles={p.roles} />
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-soft">
        Files held by someone else show a lock on the desk. Ask them what the file says, or have them pin it to the board.
      </p>
      <footer className="mt-6 border-t border-ink/20 pt-5">
        <button type="button" onClick={leave} className="flex items-center gap-1.5 rounded px-3 py-2 text-sm text-ink-soft hover:bg-black/5 hover:text-ink">
          <DoorOpen className="size-4" /> Step out of the room
        </button>
      </footer>
    </div>
  )
}
