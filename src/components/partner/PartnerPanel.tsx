import { Cigarette, Eraser, LoaderCircle, SendHorizontal, Spline, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { askPartner, PARTNER_AVAILABLE } from '../../db/partnerApi'
import { buildPartnerContext } from '../../engine/partnerContext'
import { cardFace } from '../../engine/scenario'
import { useChatStore } from '../../store/chatStore'
import { selectProgress, selectScenario, useGameStore } from '../../store/gameStore'
import { usePartnerStore, type PartnerMessage } from '../../store/partnerStore'

const MAX_LENGTH = 2000
const EMPTY: PartnerMessage[] = []

/** The AI detective partner: a button in the corner and a chat that can tie strings on the board. */
export function PartnerPanel() {
  const inRoom = useGameStore((s) => s.room !== null)
  const open = usePartnerStore((s) => s.open)
  const setOpen = usePartnerStore((s) => s.setOpen)
  if (!PARTNER_AVAILABLE) return null

  return (
    // In a co-op room the room chat's button sits in the corner; this one goes beside it.
    <div
      className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[55] flex flex-col items-start gap-2 ${
        inRoom ? 'left-16 sm:left-[4.25rem]' : 'left-3 sm:left-4'
      }`}
    >
      {open && <PartnerWindow onClose={() => setOpen(false)} />}
      <button
        type="button"
        onClick={() => {
          if (!open) useChatStore.getState().setOpen(false)
          setOpen(!open)
        }}
        aria-label={open ? 'Close the partner chat' : 'Talk the case over with your partner'}
        title="Your partner"
        aria-expanded={open}
        className={`flex size-11 items-center justify-center rounded-full border shadow-xl backdrop-blur transition ${
          open ? 'border-brass/60 bg-noir-800 text-brass-bright' : 'border-white/10 bg-noir-900/90 text-stone-200 hover:border-brass/50 hover:text-brass-bright'
        }`}
      >
        <Cigarette className="size-5" />
      </button>
    </div>
  )
}

function PartnerWindow({ onClose }: { onClose: () => void }) {
  const caseId = useGameStore((s) => s.activeScenarioId)
  const messages = usePartnerStore((s) => s.threads[caseId] ?? EMPTY)
  const add = usePartnerStore((s) => s.add)
  const clear = usePartnerStore((s) => s.clear)
  const [text, setText] = useState('')
  const [thinking, setThinking] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => input.current?.focus(), [])
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [messages.length, thinking])

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const value = text.trim()
    if (!value || thinking) return
    setText('')
    setThinking(true)
    add(caseId, { role: 'player', text: value })

    const game = useGameStore.getState()
    const scenario = selectScenario(game)
    const { context, cardIds } = buildPartnerContext(scenario, selectProgress(game))
    const history = (usePartnerStore.getState().threads[caseId] ?? [])
      .filter((m) => !m.error)
      .slice(-20)
      .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_LENGTH) }))
    // The partner must answer the player's turn; drop a leading answer cut off by the window.
    while (history.length > 1 && history[0].role !== 'player') history.shift()

    const answer = await askPartner(context, history)
    setThinking(false)
    // The player may have switched cases while the partner thought.
    if (useGameStore.getState().activeScenarioId !== caseId) return
    if (!answer.ok) {
      add(caseId, { role: 'partner', text: answer.error, error: true })
      return
    }

    const strings: NonNullable<PartnerMessage['strings']> = []
    for (const c of answer.connections) {
      const a = cardIds.get(c.a)
      const b = cardIds.get(c.b)
      const now = selectProgress(useGameStore.getState())
      if (!a || !b || !now.cards[a] || !now.cards[b]) continue
      useGameStore.getState().connectClues(a, b)
      const face = (id: string) => cardFace(scenario, now.cards[id]).text
      strings.push({ from: face(a), to: face(b), reason: c.reason })
    }
    add(caseId, { role: 'partner', text: answer.reply, ...(strings.length ? { strings } : {}) })
    input.current?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void submit()
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    }
  }

  return (
    <section
      aria-label="Partner chat"
      className="flex h-[min(30rem,calc(100dvh-8rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-lg border border-white/10 bg-noir-900/95 shadow-2xl backdrop-blur animate-pop-in sm:w-96"
    >
      <header className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div>
          <div className="text-sm font-semibold text-stone-100">Your partner</div>
          <div className="text-[11px] text-stone-500">Sees your open files and your board. Not the envelopes.</div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => clear(caseId)}
              aria-label="Start the conversation over"
              title="Start over"
              className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-stone-100"
            >
              <Eraser className="size-4" />
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close the partner chat" className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-stone-100">
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3 scrollbar-thin" aria-live="polite">
        {messages.length === 0 && (
          <p className="mt-6 text-center text-xs leading-relaxed text-stone-500">
            Walk me through it, detective.
            <br />
            Who, and what puts them there?
          </p>
        )}
        {messages.map((m) => (
          <Line key={m.id} message={m} />
        ))}
        {thinking && (
          <div className="flex items-center gap-2 px-1 text-xs text-stone-400">
            <LoaderCircle className="size-3.5 animate-spin" /> Your partner is reading the file…
          </div>
        )}
      </div>

      <form onSubmit={submit} className="border-t border-white/10 p-2">
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Your theory…"
            aria-label="Message your partner"
            className="max-h-28 min-h-9 flex-1 resize-none rounded-md border border-white/10 bg-noir-950 px-2.5 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-brass/60 focus:outline-none field-sizing-content"
          />
          <button
            type="submit"
            disabled={!text.trim() || thinking}
            aria-label="Send"
            className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brass text-noir-950 transition hover:bg-brass-bright disabled:opacity-40"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
      </form>
    </section>
  )
}

const short = (s: string) => (s.length > 48 ? `${s.slice(0, 47)}…` : s)

function Line({ message }: { message: PartnerMessage }) {
  const mine = message.role === 'player'
  return (
    <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <p
        className={`max-w-[88%] rounded-lg px-2.5 py-1.5 text-sm leading-snug break-words whitespace-pre-wrap ${
          message.error ? 'bg-red-950/60 text-red-200' : mine ? 'bg-brass/20 text-stone-100' : 'bg-noir-700 font-typewriter text-stone-100'
        }`}
      >
        {message.text}
      </p>
      {message.strings?.map((s, i) => (
        <div key={i} className="mt-1 flex max-w-[88%] items-start gap-1.5 rounded-md border border-red-500/30 bg-red-950/30 px-2 py-1 text-[11px] text-red-100">
          <Spline className="mt-0.5 size-3 shrink-0 text-red-400" />
          <span>
            <span className="font-semibold">{short(s.from)}</span> ↔ <span className="font-semibold">{short(s.to)}</span>
            {s.reason && <span className="block text-red-200/70">{s.reason}</span>}
          </span>
        </div>
      ))}
    </div>
  )
}
