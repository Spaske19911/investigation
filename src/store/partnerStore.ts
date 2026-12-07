import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface PartnerMessage {
  id: string
  role: 'player' | 'partner'
  text: string
  /** Strings the partner drew with this answer, as shown on the cards. */
  strings?: { from: string; to: string; reason: string }[]
  /** An error shown in place of an answer (not sent back to the partner). */
  error?: boolean
}

const KEEP = 60

/** The AI partner's conversation, one thread per case, kept on this device. */
interface PartnerState {
  open: boolean
  threads: Record<string, PartnerMessage[]>
  setOpen: (open: boolean) => void
  add: (caseId: string, message: Omit<PartnerMessage, 'id'>) => void
  clear: (caseId: string) => void
}

let seq = 0
const id = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`

export const usePartnerStore = create<PartnerState>()(
  persist(
    (set) => ({
      open: false,
      threads: {},
      setOpen: (open) => set({ open }),
      add: (caseId, message) =>
        set((s) => ({ threads: { ...s.threads, [caseId]: [...(s.threads[caseId] ?? []), { ...message, id: id() }].slice(-KEEP) } })),
      clear: (caseId) =>
        set((s) => {
          const threads = { ...s.threads }
          delete threads[caseId]
          return { threads }
        }),
    }),
    { name: 'noir-partner', partialize: (s) => ({ threads: s.threads }) },
  ),
)
