import { Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchLeaderboard, type Leaderboard, type LeaderboardEntry } from '../../db/serverApi'
import { formatDuration } from '../../engine/time'
import { useAuthStore } from '../../store/authStore'
import { syncNow } from '../../sync/progressSync'
import type { ScenarioId } from '../../types/scenario'

/** Fastest first solves of a case. Your own solve is sent first, so your row is included. */
export function CaseLeaderboard({ scenarioId }: { scenarioId: ScenarioId }) {
  const token = useAuthStore((s) => s.token)
  const [board, setBoard] = useState<Leaderboard | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      await syncNow().catch(() => {})
      try {
        const result = await fetchLeaderboard(scenarioId, token)
        if (!cancelled) setBoard(result)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [scenarioId, token])

  const youOutsideTop = board?.you && !board.top.some((e) => e.you)

  return (
    <section className="mt-8 border-t border-ink/25 pt-5">
      <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-ink-soft uppercase">
        <Trophy className="size-3.5" /> Fastest detectives{board ? ` · ${board.total} solved` : ''}
      </h3>
      {failed ? (
        <p className="mt-2 text-sm text-ink-soft">The leaderboard couldn't be loaded. Check your connection.</p>
      ) : !board ? (
        <p className="mt-2 text-sm text-ink-soft">Loading…</p>
      ) : board.total === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">No first solves yet. Times under 30 seconds aren't ranked.</p>
      ) : (
        <ol className="mt-3 divide-y divide-ink/10 rounded-sm border border-ink/20 bg-white/30">
          {board.top.map((e) => (
            <Row key={`${e.rank}-${e.player}`} entry={e} />
          ))}
          {youOutsideTop && board.you && (
            <>
              <li className="px-3 py-0.5 text-center text-xs text-ink-soft">⋯</li>
              <Row entry={board.you} />
            </>
          )}
        </ol>
      )}
      <p className="mt-2 text-[11px] text-ink-soft">Ranked by each detective's first solve; replays don't count.</p>
    </section>
  )
}

function Row({ entry }: { entry: LeaderboardEntry }) {
  const medal = ['🥇', '🥈', '🥉'][entry.rank - 1]
  return (
    <li className={`flex items-center gap-3 px-3 py-2 text-sm ${entry.you ? 'bg-amber-200/50 font-semibold' : ''}`}>
      <span className="w-7 text-right font-mono tabular-nums text-ink-soft">{medal ?? `${entry.rank}.`}</span>
      <span className="min-w-0 flex-1 truncate text-ink">
        {entry.player}
        {entry.you && <span className="ml-1.5 text-xs font-normal text-ink-soft">(you)</span>}
      </span>
      <span className="font-mono tabular-nums text-ink">{formatDuration(entry.elapsedMs)}</span>
    </li>
  )
}
