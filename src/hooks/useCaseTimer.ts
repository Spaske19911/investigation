import { useEffect, useState } from 'react'
import { useGameStore } from '../store/gameStore'

/** No input for this long and the clock stops (the idle time isn't counted). */
export const IDLE_MS = 5 * 60_000
/** Running time is written into the progress this often, so it is saved and synced. */
const CHECKPOINT_MS = 30_000

/**
 * Runs the open case's stopwatch: counts while the tab is visible and the
 * player is active, stops on solve / reveal, and is mounted once in App.
 */
export function useCaseTimerController() {
  const activeId = useGameStore((s) => s.activeScenarioId)
  const finished = useGameStore((s) => Boolean(s.progress[s.activeScenarioId]?.solved || s.progress[s.activeScenarioId]?.revealed))
  const resume = useGameStore((s) => s.timerResume)
  const pause = useGameStore((s) => s.timerPause)
  // A co-op room runs on the room's own clock (from when the host started).
  const inRoom = useGameStore((s) => Boolean(s.room))

  useEffect(() => {
    if (finished || inRoom) return pause()
    let lastActivity = Date.now()
    let idle = false

    const visible = () => document.visibilityState === 'visible'
    const start = () => visible() && !idle && resume()
    const onActivity = () => {
      lastActivity = Date.now()
      if (idle) {
        idle = false
        start()
      }
    }
    const onVisibility = () => {
      if (!visible()) return pause()
      lastActivity = Date.now()
      start()
    }
    const onPageHide = () => pause()
    const tick = window.setInterval(() => {
      if (!useGameStore.getState().timer) return
      if (Date.now() - lastActivity > IDLE_MS) {
        idle = true
        pause(lastActivity + IDLE_MS) // count up to the moment the player went quiet
      }
    }, 5000)
    const checkpoint = window.setInterval(() => {
      if (!useGameStore.getState().timer) return
      pause()
      resume()
    }, CHECKPOINT_MS)

    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    for (const e of events) window.addEventListener(e, onActivity, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    start()

    return () => {
      pause()
      window.clearInterval(tick)
      window.clearInterval(checkpoint)
      for (const e of events) window.removeEventListener(e, onActivity)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [activeId, finished, inRoom, resume, pause])
}

/** Mounted once inside the game (not on the login screen). */
export function CaseTimerController() {
  useCaseTimerController()
  return null
}

/** The open case's time, re-rendering every second while the clock runs. */
export function useCaseElapsed(): { ms: number; running: boolean; solved: boolean } {
  const solo = useGameStore((s) => s.progress[s.activeScenarioId])
  const soloTimer = useGameStore((s) => (s.timer?.caseId === s.activeScenarioId ? s.timer : null))
  const room = useGameStore((s) => (s.room?.scenario ? s.room : null))
  const roomClock = room?.state.startedAt != null ? { started: room.state.startedAt - room.skew, ended: room.state.endedAt === null ? null : room.state.endedAt - room.skew } : null
  const ticking = roomClock ? roomClock.ended === null : Boolean(soloTimer)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!ticking) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [ticking])
  if (room) {
    const ms = roomClock ? Math.max(0, (roomClock.ended ?? now) - roomClock.started) : 0
    return { ms, running: ticking, solved: room.state.status === 'solved' }
  }
  const progress = solo
  const timer = soloTimer
  const base = progress?.elapsedMs ?? 0
  return {
    ms: progress?.solvedMs ?? base + (timer ? Math.max(0, now - timer.since) : 0),
    running: Boolean(timer),
    solved: Boolean(progress?.solved),
  }
}
