import { LoggedOutError, deleteProgress, fetchProgress, putProgress, submitSolve } from '../db/serverApi'
import { useGameStore } from '../store/gameStore'
import type { CaseProgress } from '../types/game'
import type { ScenarioId } from '../types/scenario'

/**
 * Keeps the logged-in player's progress on the server.
 *
 * - On login (and when the tab regains focus) the account's progress is pulled;
 *   for each case the newer copy wins, this device's or the server's.
 * - Every change on this device is pushed 1.5 s after the player pauses.
 * - Offline changes stay queued and are sent on the next change, focus or reconnect.
 *
 * "Newer" uses the time of the change on the device that made it.
 */

const TIMES_KEY = 'noir-progress-times'
/** Whose progress is in this browser, so a different player never inherits it. */
const OWNER_KEY = 'noir-progress-owner'
const PUSH_DELAY = 1500
/** Cases whose first solve this browser already reported. */
const SOLVES_KEY = 'noir-solves-sent'

let session: { token: string; onLoggedOut: () => void } | null = null
let unsubscribe: (() => void) | null = null
let timer: number | undefined
let applyingRemote = false
const dirty = new Set<ScenarioId>()

function readTimes(): Record<ScenarioId, number> {
  try {
    return JSON.parse(localStorage.getItem(TIMES_KEY) ?? '{}') as Record<ScenarioId, number>
  } catch {
    return {}
  }
}
const writeTimes = (times: Record<ScenarioId, number>) => localStorage.setItem(TIMES_KEY, JSON.stringify(times))

function handleError(e: unknown) {
  if (e instanceof LoggedOutError) session?.onLoggedOut()
  else console.warn('[sync] Progress not synced yet; will retry.', e)
}

/** Pulls the account's progress and merges it with this device's. */
async function pull() {
  if (!session) return
  const { token } = session
  let remote
  try {
    remote = await fetchProgress(token)
  } catch (e) {
    return handleError(e)
  }
  if (session?.token !== token) return // logged out meanwhile

  const times = readTimes()
  const local = useGameStore.getState().progress
  const take: Record<ScenarioId, Partial<CaseProgress>> = {}
  for (const [id, entry] of Object.entries(remote)) {
    if (dirty.has(id)) continue // an unsent local change is newer by definition
    if (entry.updatedAt > (times[id] ?? -1) || !local[id]) {
      take[id] = entry.data as Partial<CaseProgress>
      times[id] = entry.updatedAt
    }
  }
  // Local cases the server lacks or has older: send them.
  for (const id of Object.keys(local)) {
    if (!remote[id] || (times[id] ?? 0) > remote[id].updatedAt) {
      times[id] ??= Date.now()
      dirty.add(id)
    }
  }
  writeTimes(times)
  if (Object.keys(take).length) {
    applyingRemote = true
    useGameStore.getState().applyRemoteProgress(take)
    applyingRemote = false
  }
  if (dirty.size) await push()
  else await submitSolves()
}

/** Reports solved cases to the leaderboard (once each; the server keeps the first time anyway). */
async function submitSolves() {
  if (!session) return
  const { token } = session
  let sent: ScenarioId[]
  try {
    sent = JSON.parse(localStorage.getItem(SOLVES_KEY) ?? '[]') as ScenarioId[]
  } catch {
    sent = []
  }
  for (const [id, p] of Object.entries(useGameStore.getState().progress)) {
    if (!p.solved || p.solvedMs == null || sent.includes(id)) continue
    try {
      await submitSolve(token, id, p.solvedMs)
      sent.push(id)
      localStorage.setItem(SOLVES_KEY, JSON.stringify(sent))
    } catch (e) {
      return handleError(e)
    }
  }
}

/** Sends every changed case. */
async function push(keepalive = false) {
  window.clearTimeout(timer)
  if (!session || !dirty.size) return
  const { token } = session
  const times = readTimes()
  const progress = useGameStore.getState().progress
  let stale = false
  for (const id of [...dirty]) {
    try {
      if (progress[id]) {
        const result = await putProgress(token, id, { data: progress[id], updatedAt: times[id] ?? Date.now() }, keepalive)
        if (result === 'stale') stale = true
      } else {
        await deleteProgress(token, id)
      }
      dirty.delete(id)
    } catch (e) {
      return handleError(e) // keep the rest queued
    }
  }
  if (stale) await pull() // another device was ahead: take its copy
  await submitSolves()
}

const onFocus = () => document.visibilityState === 'visible' && void pull()
const onHide = () => document.visibilityState === 'hidden' && void push(true)
const onOnline = () => void push()

export async function startProgressSync(token: string, userId: string, onLoggedOut: () => void) {
  await stopProgressSync({ clearLocal: false })
  session = { token, onLoggedOut }

  // Progress from another player on this browser is dropped, not merged into this account.
  const owner = localStorage.getItem(OWNER_KEY)
  if (owner && owner !== userId) {
    useGameStore.getState().clearAllProgress()
    localStorage.removeItem(TIMES_KEY)
    localStorage.removeItem(SOLVES_KEY)
  }
  localStorage.setItem(OWNER_KEY, userId)

  unsubscribe = useGameStore.subscribe((state, prev) => {
    if (applyingRemote || state.progress === prev.progress) return
    const times = readTimes()
    const now = Date.now()
    for (const id of new Set([...Object.keys(state.progress), ...Object.keys(prev.progress)])) {
      if (state.progress[id] !== prev.progress[id]) {
        dirty.add(id)
        times[id] = now
      }
    }
    writeTimes(times)
    window.clearTimeout(timer)
    timer = window.setTimeout(() => void push(), PUSH_DELAY)
  })
  document.addEventListener('visibilitychange', onFocus)
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('online', onOnline)

  await pull()
}

export async function stopProgressSync({ clearLocal }: { clearLocal: boolean }) {
  if (session) await push().catch(() => {}) // last changes before leaving
  unsubscribe?.()
  unsubscribe = null
  session = null
  window.clearTimeout(timer)
  dirty.clear()
  document.removeEventListener('visibilitychange', onFocus)
  document.removeEventListener('visibilitychange', onHide)
  window.removeEventListener('online', onOnline)
  if (clearLocal) {
    useGameStore.getState().clearAllProgress()
    localStorage.removeItem(TIMES_KEY)
    localStorage.removeItem(OWNER_KEY)
    localStorage.removeItem(SOLVES_KEY)
  }
}

/** Sends pending changes and solves right away (e.g. before showing the leaderboard). */
export async function syncNow() {
  if (dirty.size) await push()
  else await submitSolves()
}
