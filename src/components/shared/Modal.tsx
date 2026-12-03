import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** Tailwind max-width class */
  width?: string
  label: string
}

export function Modal({ open, onClose, children, width = 'max-w-2xl', label }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  // Portal to <body> so a modal opened inside a pane (e.g. the desk in Split view)
  // is never clipped or covered by a sibling's stacking context.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm animate-fade-in sm:p-4"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`relative max-h-[calc(100dvh-1rem)] w-full min-w-0 ${width} overflow-y-auto overscroll-contain scrollbar-thin animate-pop-in sm:max-h-[92vh]`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 rounded-full p-1.5 text-ink-soft transition hover:bg-black/10 hover:text-ink"
        >
          <X className="size-5" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  )
}
