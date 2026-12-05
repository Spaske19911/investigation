import { ONLINE_MS } from '../engine/coop'
import { RoomError, normalizeRoomCode, roomApi, type RoomPreview } from '../db/roomApi'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import { createEmptyProgress, roomProgress, selectScenario, setRoomTransport, useGameStore, type RoomSession } from '../store/gameStore'
import type { ActionResult, ChatMessage, RoomAction, RoomEvent, RoomState } from '../types/coop'
import type { ClueId } from '../types/scenario'

/**
 * Keeps this device in step with its co-op room: polls the server about once
 * a second (less often in a background tab), applies the room's state, and
 * turns the room's activity feed into toasts and envelope reveals.
 */

const ROOM_KEY = 'noir-room'
const POLL_MS = 1000
const POLL_HIDDEN_MS = 5000
const MOVE_FLUSH_MS = 250

let active: { code: string; token: string; me: string } | null = null
let pollTimer: number | undefined
let lastSeq = -1
let caseLoading: Promise<void> | null = null
let lastAutoFile = 0
/** Newest chat message this device has (0: none yet, so the first poll fetches the latest page quietly). */
let lastMessageId = 0
let chatPrimed = false
/** Card moves not yet confirmed by the server. */
const pending = new Map<ClueId, { x: number; y: number }>()
let moveTimer: number | undefined

const game = () => useGameStore.getState()
const session = () => {
  const { token, user } = useAuthStore.getState()
  if (!token || !user) throw new RoomError('Log in to play together.', 401)
  return { token, me: user.id }
}

/* ---------------- applying the room ---------------- */

function applyState(version: number, state: RoomState, extra: { presence?: Record<string, number>; serverNow?: number } = {}) {
  const room = game().room
  if (!active || !room || room.code !== state.code || version < room.version) return
  const skew = extra.serverNow !== undefined ? extra.serverNow - Date.now() : room.skew
  const previous = room.state
  const next: RoomSession = {
    ...room,
    version,
    state,
    presence: extra.presence ?? room.presence,
    skew,
    progress: roomProgress(state, room.progress, skew),
  }
  game().setRoom(next)

  const fresh = lastSeq < 0 ? [] : state.events.filter((e) => e.seq > lastSeq)
  lastSeq = state.seq
  const needsCase =
    state.status !== 'lobby' &&
    (!room.scenario ||
      previous.status !== state.status ||
      previous.unlockedEnvelopeIds.length !== state.unlockedEnvelopeIds.length ||
      previous.players.some((p, i) => p.roles.join() !== state.players[i]?.roles.join()))
  const after = needsCase ? loadCase() : Promise.resolve()
  void after.then(() => fresh.forEach(announce))
  maybeFileReport(next)
}

async function loadCase() {
  if (!active) return
  caseLoading ??= (async () => {
    const { code, token } = active!
    try {
      const { scenario, access } = await roomApi.fetchCase(token, code)
      const room = game().room
      if (room?.code === code) game().setRoom({ ...room, scenario, access, progress: roomProgress(room.state, room.progress, room.skew) })
    } catch (e) {
      console.warn('[room] Could not load the case', e)
    } finally {
      caseLoading = null
    }
  })()
  return caseLoading
}

const playerName = (id: string | null) => game().room?.state.players.find((p) => p.id === id)?.name ?? 'Someone'

function announce(e: RoomEvent) {
  const mine = e.by === active?.me
  const toast = game().pushToast
  switch (e.kind) {
    case 'pin':
      return toast({ tone: 'clue', title: mine ? 'Pinned to the board' : e.title, message: e.message })
    case 'insight':
      return toast({ tone: e.conspiracy ? 'conspiracy' : 'insight', title: e.title, message: mine ? e.message : `${playerName(e.by)} tied the string. ${e.message ?? ''}` })
    case 'envelope':
      useGameStore.setState({ envelopeReveal: { via: e.via ?? 'rule', ruleId: e.ruleId, envelopeIds: e.envelopeIds ?? [] } })
      if (!mine) toast({ tone: 'info', title: e.via === 'passcode' ? e.title : `${playerName(e.by)} broke a seal` })
      return
    case 'report':
      return toast({ tone: 'warning', title: e.title, message: e.message })
    case 'solved':
    case 'failed':
      return game().setDeductionOpen(true)
    default:
      if (!mine) toast({ tone: 'info', title: e.title })
  }
}

/** Everyone still here has signed but the report wasn't filed (a teammate dropped out): file it now. */
function maybeFileReport(room: RoomSession) {
  const { state } = room
  if (state.status !== 'playing' || !active || !state.signedOff.includes(active.me)) return
  if (!onlinePlayers(room).every((id) => state.signedOff.includes(id))) return
  if (Date.now() - lastAutoFile < 5000) return
  lastAutoFile = Date.now()
  void send({ type: 'SIGN_OFF_DEDUCTION', signed: true })
}

/** New chat lines: a toast for a teammate's message while the chat is closed (not for history on joining). */
function receiveMessages(messages: ChatMessage[], fromPoll = true) {
  if (!active) return
  const fresh = useChatStore.getState().receive(messages, active.me)
  // Only a poll moves the cursor: a teammate's message saved just before one's own must still be fetched.
  if (fromPoll) lastMessageId = Math.max(lastMessageId, ...messages.map((m) => m.id))
  if (chatPrimed && !useChatStore.getState().open) {
    const theirs = fresh.filter((m) => m.by !== active!.me)
    const latest = theirs.at(-1)
    if (latest) game().pushToast({ tone: 'info', title: `${latest.name} wrote`, message: latest.text.length > 120 ? `${latest.text.slice(0, 117)}…` : latest.text })
  }
  chatPrimed = true
}

/** Sends a chat message; throws with a reason the panel can show. */
export async function sendChat(text: string): Promise<void> {
  if (!active) throw new RoomError('You are not in a room.', 0)
  const { message } = await roomApi.say(active.token, active.code, text)
  receiveMessages([message], false)
}

/** Ids of players heard from recently. */
export function onlinePlayers(room: Pick<RoomSession, 'presence' | 'skew' | 'state' | 'me'>): string[] {
  const serverNow = Date.now() + room.skew
  return room.state.players.filter((p) => p.id === room.me || serverNow - (room.presence[p.id] ?? 0) < ONLINE_MS).map((p) => p.id)
}

/* ---------------- talking to the server ---------------- */

async function send(action: RoomAction): Promise<ActionResult | null> {
  if (!active) return null
  const { code, token } = active
  try {
    const res = await roomApi.act(token, code, action)
    applyState(res.version, res.state)
    return res.result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'The room could not be updated.' }
  }
}

function queueMove(id: ClueId, x: number, y: number) {
  pending.set(id, { x, y })
  if (moveTimer !== undefined) return
  moveTimer = window.setTimeout(async () => {
    moveTimer = undefined
    const batch = new Map(pending)
    if (batch.size === 0) return
    await send({ type: 'MOVE_CARDS', moves: [...batch].map(([cid, p]) => ({ id: cid, ...p })) })
    // Forget moves the server now has (a card dragged again meanwhile keeps its newer spot).
    for (const [cid, p] of batch) if (pending.get(cid) === p) pending.delete(cid)
  }, MOVE_FLUSH_MS)
}

setRoomTransport({ send, queueMove, pendingMoves: () => pending })

async function poll() {
  pollTimer = undefined
  if (!active) return
  const { code, token } = active
  try {
    const res = await roomApi.poll(token, code, game().room?.version ?? 0, lastMessageId)
    if (!active || active.code !== code) return
    if (!res.member) return exit(`You are no longer in room ${code}.`)
    if (res.messages) receiveMessages(res.messages)
    const room = game().room
    if (res.state) applyState(res.version, res.state, { presence: res.presence, serverNow: res.now })
    else if (room) {
      game().setRoom({ ...room, presence: res.presence, skew: res.now - Date.now() })
      maybeFileReport(game().room!)
    }
  } catch (e) {
    if (e instanceof RoomError && (e.status === 404 || e.status === 403)) return exit(e.message)
    if (e instanceof RoomError && e.status === 401) return exit()
    // Offline for a moment: keep trying.
  }
  schedule()
}

function schedule() {
  if (!active || pollTimer !== undefined) return
  pollTimer = window.setTimeout(poll, document.visibilityState === 'visible' ? POLL_MS : POLL_HIDDEN_MS)
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && active && pollTimer !== undefined) {
    window.clearTimeout(pollTimer)
    pollTimer = undefined
    void poll()
  }
})

function enter(code: string, me: string, token: string, version: number, state: RoomState) {
  if (active?.code !== code) {
    useChatStore.getState().reset()
    lastMessageId = 0
    chatPrimed = false
  }
  active = { code, token, me }
  pending.clear()
  localStorage.setItem(ROOM_KEY, code)
  game().setRoom({
    code,
    me,
    version,
    state,
    presence: { [me]: Date.now() },
    skew: game().room?.skew ?? 0,
    scenario: null,
    access: {},
    progress: roomProgress(state, createEmptyProgress(), 0),
  })
  lastSeq = state.seq
  if (state.status !== 'lobby') void loadCase()
  if (pollTimer !== undefined) window.clearTimeout(pollTimer)
  pollTimer = undefined
  void poll()
}

/** Stops following the room on this device (the player stays a member and can rejoin with the code). */
function exit(reason?: string) {
  active = null
  if (pollTimer !== undefined) window.clearTimeout(pollTimer)
  pollTimer = undefined
  localStorage.removeItem(ROOM_KEY)
  useChatStore.getState().reset()
  lastMessageId = 0
  chatPrimed = false
  if (game().room) game().setRoom(null)
  if (reason) game().pushToast({ tone: 'warning', title: reason })
}

// Leaving the room from elsewhere (picking a solo case, logging out) stops the polling.
useGameStore.subscribe((s) => {
  if (!s.room && active) exit()
})

/* ---------------- what the UI calls ---------------- */

/** Opens a room for the case being played. */
export async function createRoom(name: string): Promise<string> {
  const { token, me } = session()
  const s = game()
  const scenario = selectScenario({ ...s, room: null })
  const source = s.library[scenario.id]?.origin === 'server' ? { caseId: scenario.id } : { scenario }
  const res = await roomApi.create(token, name, source)
  enter(res.code, me, token, res.version, res.state)
  return res.code
}

export async function previewRoom(input: string): Promise<RoomPreview | { member: true }> {
  const code = normalizeRoomCode(input)
  if (!code) throw new RoomError('Room codes look like GH-4821.', 400)
  const res = await roomApi.poll(session().token, code, 0)
  return res.member ? { member: true } : res.preview
}

export async function joinRoom(input: string, name: string): Promise<void> {
  const code = normalizeRoomCode(input)
  if (!code) throw new RoomError('Room codes look like GH-4821.', 400)
  const { token, me } = session()
  const res = await roomApi.join(token, code, name)
  enter(code, me, token, res.version, res.state)
}

export async function startRoom(): Promise<void> {
  if (!active) return
  const res = await roomApi.start(active.token, active.code)
  applyState(res.version, res.state)
}

/** Leaves for good in the lobby; mid-case it only stops following (the seat and files stay). */
export async function leaveRoom(): Promise<void> {
  if (!active) return
  const { code, token } = active
  exit()
  await roomApi.leave(token, code).catch(() => {})
}

/** On start-up: back into the room this device was in. */
export async function resumeRoom(): Promise<void> {
  const code = localStorage.getItem(ROOM_KEY)
  if (!code || active) return
  try {
    const { token, me } = session()
    const res = await roomApi.poll(token, code, 0)
    if (res.member && res.state) enter(code, me, token, res.version, res.state)
    else localStorage.removeItem(ROOM_KEY)
  } catch (e) {
    if (e instanceof RoomError && e.status !== 0) localStorage.removeItem(ROOM_KEY)
  }
}
