import { LayoutGrid, Maximize, ZoomIn, ZoomOut } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
  onArrange: () => void
  disabled: boolean
}

function ControlButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-9 items-center justify-center text-stone-300 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

export function BoardControls({ zoom, onZoomIn, onZoomOut, onFit, onArrange, disabled }: Props) {
  return (
    <div
      className="absolute right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[9500] sm:right-4 flex items-center overflow-hidden rounded-lg border border-white/10 bg-noir-900/90 shadow-xl backdrop-blur"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <ControlButton label="Zoom out" onClick={onZoomOut}>
        <ZoomOut className="size-4" />
      </ControlButton>
      <span className="w-12 text-center font-mono text-xs text-stone-400 tabular-nums">{Math.round(zoom * 100)}%</span>
      <ControlButton label="Zoom in" onClick={onZoomIn}>
        <ZoomIn className="size-4" />
      </ControlButton>
      <div className="h-5 w-px bg-white/10" />
      <ControlButton label="Fit all cards" onClick={onFit} disabled={disabled}>
        <Maximize className="size-4" />
      </ControlButton>
      <ControlButton label="Tidy up into a grid" onClick={onArrange} disabled={disabled}>
        <LayoutGrid className="size-4" />
      </ControlButton>
    </div>
  )
}
