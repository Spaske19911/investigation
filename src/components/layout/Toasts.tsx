import { Handshake, Info, Pin, Sparkles, TriangleAlert, X } from 'lucide-react'
import { useEffect } from 'react'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useGameStore } from '../../store/gameStore'
import type { Toast, ToastTone } from '../../types/game'

const TONES: Record<ToastTone, { icon: typeof Pin; ring: string; iconColor: string; duration: number }> = {
  clue: { icon: Pin, ring: 'ring-red-500/40', iconColor: 'text-red-400', duration: 2600 },
  info: { icon: Info, ring: 'ring-white/10', iconColor: 'text-stone-300', duration: 2600 },
  warning: { icon: TriangleAlert, ring: 'ring-amber-500/40', iconColor: 'text-amber-400', duration: 2400 },
  insight: { icon: Sparkles, ring: 'ring-brass/60', iconColor: 'text-brass-bright', duration: 7000 },
  conspiracy: { icon: Handshake, ring: 'ring-red-500/70', iconColor: 'text-red-400', duration: 9000 },
}

export function Toasts() {
  const all = useGameStore((s) => s.toasts)
  // A phone has room for one notification at a time.
  const toasts = useIsMobile() ? all.slice(-1) : all
  return (
    <div className="pointer-events-none fixed inset-x-3 top-[calc(3.75rem+env(safe-area-inset-top))] z-[60] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:top-auto sm:right-4 sm:bottom-16 sm:w-80" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useGameStore((s) => s.dismissToast)
  const tone = TONES[toast.tone]
  const Icon = tone.icon

  useEffect(() => {
    const t = window.setTimeout(() => dismiss(toast.id), tone.duration)
    return () => window.clearTimeout(t)
  }, [toast.id, tone.duration, dismiss])

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-lg bg-noir-850/95 px-3 py-2 shadow-2xl ring-1 backdrop-blur animate-toast-in sm:px-3.5 sm:py-3 ${tone.ring}`}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${tone.iconColor}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-stone-100">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-xs leading-relaxed text-stone-400">{toast.message}</p>}
      </div>
      <button type="button" aria-label="Dismiss" onClick={() => dismiss(toast.id)} className="text-stone-500 hover:text-stone-200">
        <X className="size-3.5" />
      </button>
    </div>
  )
}
