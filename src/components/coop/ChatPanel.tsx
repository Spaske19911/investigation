import { MessageSquare, SendHorizontal, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { CHAT_MAX_LENGTH, ROLE_INFO } from '../../engine/coop'
import { useChatStore } from '../../store/chatStore'
import { useGameStore } from '../../store/gameStore'
import { usePartnerStore } from '../../store/partnerStore'
import { sendChat } from '../../sync/roomSync'
import type { ChatMessage, RoomPlayer } from '../../types/coop'

/** Name colours for teammates, in join order. */
const COLORS = ['text-sky-300', 'text-emerald-300', 'text-rose-300', 'text-violet-300']

const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/** The co-op room's chat: a button in the corner with an unread count, and a panel above it. */
export function ChatPanel() {
  const room = useGameStore((s) => s.room)
  const open = useChatStore((s) => s.open)
  const unread = useChatStore((s) => s.unread)
  const setOpen = useChatStore((s) => s.setOpen)
  if (!room) return null

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-[55] flex flex-col items-start gap-2 sm:left-4">
      {open && <ChatWindow players={room.state.players} me={room.me} code={room.code} onClose={() => setOpen(false)} />}
      <button
        type="button"
        onClick={() => {
          if (!open) usePartnerStore.getState().setOpen(false)
          setOpen(!open)
        }}
        aria-label={open ? 'Close the room chat' : `Room chat${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className={`relative flex size-11 items-center justify-center rounded-full border shadow-xl backdrop-blur transition ${
          open ? 'border-brass/60 bg-noir-800 text-brass-bright' : 'border-white/10 bg-noir-900/90 text-stone-200 hover:border-brass/50 hover:text-brass-bright'
        }`}
      >
        <MessageSquare className="size-5" />
        {unread > 0 && !open && (
          <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white ring-2 ring-noir-950">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  )
}

function ChatWindow({ players, me, code, onClose }: { players: RoomPlayer[]; me: string; code: string; onClose: () => void }) {
  const messages = useChatStore((s) => s.messages)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const nearBottom = useRef(true)

  useEffect(() => input.current?.focus(), [])

  // Follow new messages unless the player scrolled up to read older ones.
  useLayoutEffect(() => {
    const el = list.current
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight
  }, [messages.length])

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const value = text.trim()
    if (!value || sending) return
    // Clear at once, so typing on while it sends starts the next message.
    setSending(true)
    setError(null)
    setText('')
    nearBottom.current = true
    try {
      await sendChat(value)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The message was not sent.')
      setText((current) => (current ? current : value))
    } finally {
      setSending(false)
      input.current?.focus()
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void submit()
    } else if (e.key === 'Escape') {
      // Close the chat only, not a dialog open behind it.
      e.stopPropagation()
      onClose()
    }
  }

  const color = (id: string) => COLORS[Math.max(0, players.findIndex((p) => p.id === id)) % COLORS.length]
  const roleOf = (id: string) => {
    const roles = players.find((p) => p.id === id)?.roles ?? []
    return roles.map((r) => ROLE_INFO[r].name).join(' & ')
  }

  return (
    <section
      aria-label="Room chat"
      className="flex h-[min(26rem,calc(100dvh-8rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-lg border border-white/10 bg-noir-900/95 shadow-2xl backdrop-blur animate-pop-in sm:w-80"
    >
      <header className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="text-sm font-semibold text-stone-100">
          Room chat <span className="ml-1 font-typewriter text-xs text-stone-400">{code}</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close the room chat" className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-stone-100">
          <X className="size-4" />
        </button>
      </header>

      <div
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-2 scrollbar-thin"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <p className="mt-6 text-center text-xs leading-relaxed text-stone-500">
            Only you can read your files.
            <br />
            Tell the team what you find.
          </p>
        )}
        {messages.map((m, i) => (
          <Line key={m.id} message={m} mine={m.by === me} first={messages[i - 1]?.by !== m.by} color={color(m.by)} role={roleOf(m.by)} />
        ))}
      </div>

      <form onSubmit={submit} className="border-t border-white/10 p-2">
        {error && <p className="mb-1 px-1 text-xs text-red-300">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, CHAT_MAX_LENGTH))}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Message the team…"
            aria-label="Message"
            className="max-h-28 min-h-9 flex-1 resize-none rounded-md border border-white/10 bg-noir-950 px-2.5 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-brass/60 focus:outline-none field-sizing-content"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            aria-label="Send"
            className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brass text-noir-950 transition hover:bg-brass-bright disabled:opacity-40"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
        {text.length > CHAT_MAX_LENGTH - 80 && (
          <p className="mt-1 px-1 text-right text-[11px] text-stone-500">
            {text.length}/{CHAT_MAX_LENGTH}
          </p>
        )}
      </form>
    </section>
  )
}

function Line({ message, mine, first, color, role }: { message: ChatMessage; mine: boolean; first: boolean; color: string; role: string }) {
  return (
    <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'} ${first ? 'pt-1.5' : ''}`}>
      {first && (
        <div className="mb-0.5 flex items-baseline gap-1.5 px-1 text-[11px]">
          <span className={`font-semibold ${mine ? 'text-brass-bright' : color}`} title={role || undefined}>
            {mine ? 'You' : message.name}
          </span>
          <span className="text-stone-500">{time(message.at)}</span>
        </div>
      )}
      <p
        className={`max-w-[85%] rounded-lg px-2.5 py-1.5 text-sm leading-snug break-words whitespace-pre-wrap ${
          mine ? 'bg-brass/20 text-stone-100' : 'bg-noir-700 text-stone-100'
        }`}
      >
        {message.text}
      </p>
    </div>
  )
}
