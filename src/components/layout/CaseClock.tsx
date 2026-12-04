import { Pause, Stamp, Timer } from 'lucide-react'
import { formatDuration } from '../../engine/time'
import { useCaseElapsed } from '../../hooks/useCaseTimer'

/** Stopwatch for the open case, shown in the top bar. */
export function CaseClock() {
  const { ms, running, solved } = useCaseElapsed()
  const Icon = solved ? Stamp : running ? Timer : Pause
  const title = solved
    ? `Solved in ${formatDuration(ms)}`
    : running
      ? 'Time on this case. Counts only while you play.'
      : 'Clock paused: the tab is hidden or you have been inactive for a while.'
  return (
    <span
      title={title}
      aria-label={title}
      className={`flex items-center gap-1 font-mono tracking-normal tabular-nums normal-case ${
        solved ? 'text-emerald-400' : running ? 'text-stone-300' : 'text-stone-600'
      }`}
    >
      <Icon className="size-3" />
      {formatDuration(ms)}
    </span>
  )
}
