import { Clock } from 'lucide-react'
import { getDifficultyMeta } from '../../engine/difficulty'

interface Props {
  level: number
  /** "full": label + 10 segments + play time (paper screens). "compact": small pill for the dark top bar. */
  variant?: 'full' | 'compact'
  /** Marks a level the game inferred because the case doesn't declare one. */
  inferred?: boolean
  className?: string
}

/** Segmented 1–10 difficulty meter, coloured by tier. */
export function DifficultyMeter({ level, variant = 'full', inferred = false, className = '' }: Props) {
  const meta = getDifficultyMeta(level)
  const title = `Težina ${meta.level}/10 · ${meta.tierLabel} · ~${meta.estimatedMinutes}${inferred ? ' (procena)' : ''}`

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-1.5 ${className}`} title={title} aria-label={title}>
        <Segments level={meta.level} fill={meta.classes.fill} empty="bg-white/10" size="h-2 w-[3px]" />
        <span className={`font-mono text-[10px] font-semibold tracking-normal tabular-nums ${meta.classes.textOnDark}`}>{meta.level}/10</span>
      </span>
    )
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${className}`} title={title}>
      <span className="text-[11px] text-ink-soft">
        Težina{' '}
        <b className={`tabular-nums ${meta.classes.text}`}>
          {meta.level}/10{inferred ? '*' : ''}
        </b>{' '}
        · <span className={`font-semibold ${meta.classes.text}`}>{meta.tierLabel}</span>
      </span>
      <Segments level={meta.level} fill={meta.classes.fill} empty="bg-ink/15" size="h-2.5 w-1.5" />
      <span className="flex items-center gap-1 text-[11px] text-ink-soft">
        <Clock className="size-3" /> {meta.estimatedMinutes}
      </span>
    </div>
  )
}

function Segments({ level, fill, empty, size }: { level: number; fill: string; empty: string; size: string }) {
  return (
    <span className="flex items-center gap-[2px]" role="meter" aria-valuemin={1} aria-valuemax={10} aria-valuenow={level}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={`${size} rounded-[1px] ${i < level ? fill : empty}`} />
      ))}
    </span>
  )
}
