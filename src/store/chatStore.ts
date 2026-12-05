import { create } from 'zustand'
import type { ChatMessage } from '../types/coop'

/** The co-op room's chat on this device (filled by roomSync; emptied when the room changes). */
interface ChatState {
  messages: ChatMessage[]
  open: boolean
  /** Messages from teammates that arrived while the chat was closed. */
  unread: number
  setOpen: (open: boolean) => void
  /** Adds the messages not seen yet (by id) and returns them; teammates' count as unread while closed. */
  receive: (messages: ChatMessage[], me: string) => ChatMessage[]
  reset: () => void
}

const KEEP = 300

export const useChatStore = create<ChatState>()((set, get) => ({
  messages: [],
  open: false,
  unread: 0,
  setOpen: (open) => set(open ? { open, unread: 0 } : { open }),
  receive: (incoming, me) => {
    const { messages, open, unread } = get()
    const seen = new Set(messages.map((m) => m.id))
    const fresh = incoming.filter((m) => !seen.has(m.id))
    if (fresh.length === 0) return []
    const merged = [...messages, ...fresh].sort((a, b) => a.id - b.id).slice(-KEEP)
    const fromOthers = fresh.filter((m) => m.by !== me).length
    set({ messages: merged, unread: open ? 0 : unread + fromOthers })
    return fresh
  },
  reset: () => set({ messages: [], open: false, unread: 0 }),
}))
