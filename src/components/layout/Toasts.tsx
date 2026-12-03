import { Handshake, Info, Pin, Sparkles, TriangleAlert, X } from 'lucide-react'
import { useEffect } from 'react'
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
  const toasts = useGameStore((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed right-4 bottom-16 z-[60] flex w-80 flex-col items-stretch gap-2" aria-live="polite">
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
      className={`pointer-events-auto flex items-start gap-3 rounded-lg bg-noir-850/95 px-3.5 py-3 shadow-2xl ring-1 backdrop-blur animate-toast-in ${tone.ring}`}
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
