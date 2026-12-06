import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { BUILTIN_SCENARIOS, DEFAULT_SCENARIO_ID, loadFileScenarios } from '../data/scenarios'
import { caseDb, type StoredCase } from '../db/caseDb'
import { writeCaseFile, type SaveToProjectResult } from '../db/projectFiles'
import {
  HAS_SERVER,
  deleteServerCase,
  fetchServerCases,
  readServerOwners,
  writeServerOwners,
  readServerCache,
  saveServerCase,
  writeServerCache,
  type ServerSaveResult,
} from '../db/serverApi'

export interface SaveToProjectOptions {
  /** Open the case once the page has reloaded with the new file. */
  play?: boolean
  /** The JSON may differ from a case with the same id: drop its old progress. */
  fresh?: boolean
}

/** Survives the reload Vite does after a new case file appears. */
const PLAY_AFTER_RELOAD = 'noir-play-after-reload'
import { parseScenario } from '../schema/parseScenario'
import { evaluateDeduction, penaltySeconds, type DeductionResult } from '../engine/deduction'
import { codeMatches } from '../engine/passcode'
import { arrangeInGrid, findFreeSpot, fitViewport, rotationFor, visibleCenter } from '../engine/layout'
import { envelopesUnlockedBy, findNewlyTriggeredRules, pairKey } from '../engine/rules'
import { cardFace } from '../engine/scenario'
import { blockPins } from '../engine/richText'
import type {
  BoardCard,
  BoardFilter,
  CaseProgress,
  DeskSelection,
  EnvelopeReveal,
  ExtractResult,
  LibraryEntry,
  Size,
  Toast,
  Viewport,
  WorkspaceView,
} from '../types/game'
import type { ClueId, DocumentId, EnvelopeId, QuestionId, Scenario, ScenarioId } from '../types/scenario'
import type { ActionResult, DocumentAccess, RoomAction, RoomState } from '../types/coop'

/** A co-op room this device is in. While it has a case, the game shows the room's board instead of the solo one. */
export interface RoomSession {
  code: string
  /** This player's account id. */
  me: string
  version: number
  state: RoomState
  /** Player id → when the server last heard from them (server clock). */
  presence: Record<string, number>
  /** Server clock minus this device's clock. */
  skew: number
  /** The case as this player may see it (null in the lobby). */
  scenario: Scenario | null
  access: Record<DocumentId, DocumentAccess>
  /** The room's board in the game's progress shape, plus this player's own view (viewport, read files, notes). */
  progress: CaseProgress
}

/** Set by sync/roomSync: how the store reaches the server while in a room. */
export interface RoomTransport {
  send: (action: RoomAction) => Promise<ActionResult | null>
  /** Card drags are batched; positions not yet confirmed stay as the player left them. */
  queueMove: (id: ClueId, x: number, y: number) => void
  pendingMoves: () => ReadonlyMap<ClueId, { x: number; y: number }>
}
let transport: RoomTransport | null = null
export const setRoomTransport = (t: RoomTransport | null) => {
  transport = t
}

/** The room's shared state as the game's progress; `local` keeps this player's own view. */
export function roomProgress(state: RoomState, local: CaseProgress, skew: number): CaseProgress {
  const pending = transport?.pendingMoves()
  const cards: CaseProgress['cards'] = {}
  for (const c of Object.values(state.cards)) {
    const mine = local.cards[c.id]
    const moved = pending?.get(c.id)
    cards[c.id] = {
      clueId: c.id,
      excerpt: c.excerpt,
      blockKey: c.blockKey,
      sourceDocumentId: c.sourceDocumentId,
      x: moved?.x ?? c.x,
      y: moved?.y ?? c.y,
      rotation: c.rotation,
      z: Math.max(c.z, mine?.z ?? 0),
      pinnedBy: c.pinnedBy,
    }
  }
  const toLocal = (t: number | null) => (t === null ? null : t - skew)
  const end = toLocal(state.endedAt)
  const start = toLocal(state.startedAt)
  return {
    ...local,
    cards,
    extractionOrder: state.order,
    connections: state.connections,
    unlockedEnvelopeIds: state.unlockedEnvelopeIds,
    triggeredRuleIds: state.triggeredRuleIds,
    deductionAnswers: state.answers,
    attempts: state.attempts,
    strikes: state.strikes,
    lockedUntil: state.lockedUntil ? state.lockedUntil - skew : 0,
    solved: state.status === 'solved',
    revealed: state.status === 'failed',
    hintsUsed: state.hintsUsed,
    elapsedMs: start === null ? 0 : (end ?? Date.now()) - start,
    solvedMs: state.status === 'solved' && start !== null && end !== null ? end - start : null,
  }
}

/* Built-in and project-file cases are available synchronously; imported ones load from IndexedDB. */
const fileCases = loadFileScenarios()
export const FILE_CASE_PROBLEMS = fileCases.problems
const initialLibrary: Record<ScenarioId, LibraryEntry> = {}
for (const scenario of fileCases.scenarios) initialLibrary[scenario.id] = { scenario, origin: 'file' }
for (const scenario of BUILTIN_SCENARIOS) initialLibrary[scenario.id] = { scenario, origin: 'builtin' }

/**
 * Puts the server's cases into the library. Online cases replace project-file
 * and imported cases with the same id (the server is the shared copy), never
 * built-in ones. Online cases that are gone from the server are removed.
 */
function mergeServerCases(current: Record<ScenarioId, LibraryEntry>, raw: unknown[]): Record<ScenarioId, LibraryEntry> {
  const library = { ...current }
  const owners = readServerOwners()
  for (const [id, entry] of Object.entries(library)) {
    if (entry.origin !== 'server') continue
    if (initialLibrary[id]) library[id] = initialLibrary[id]
    else delete library[id]
  }
  for (const item of raw) {
    const result = parseScenario(item)
    if (!result.ok) {
      console.warn(`[server] Skipping invalid online case "${(item as Scenario)?.id}":`, result.errors)
      continue
    }
    if (library[result.scenario.id]?.origin === 'builtin') continue
    library[result.scenario.id] = { scenario: result.scenario, origin: 'server', ownerId: owners[result.scenario.id] ?? null }
  }
  return library
}

export function createEmptyProgress(): CaseProgress {
  return {
    cards: {},
    extractionOrder: [],
    connections: [],
    unlockedEnvelopeIds: [],
    triggeredRuleIds: [],
    readDocumentIds: [],
    deductionAnswers: {},
    attempts: 0,
    strikes: 0,
    lockedUntil: 0,
    solved: false,
    revealed: false,
    cardNotes: {},
    briefingSeen: false,
    viewport: { x: 0, y: 0, zoom: 1 },
    elapsedMs: 0,
    solvedMs: null,
    hintsUsed: [],
  }
}

/** Stable fallback so selectors never return a fresh object. */
export const EMPTY_PROGRESS: CaseProgress = createEmptyProgress()

export interface GameState {
  /* persisted */
  activeScenarioId: ScenarioId
  progress: Record<ScenarioId, CaseProgress>
  view: WorkspaceView

  /* session-only */
  library: Record<ScenarioId, LibraryEntry>
  libraryReady: boolean
  libraryOpen: boolean
  deskSelection: DeskSelection | null
  pendingConnectionFrom: ClueId | null
  selectedConnectionId: string | null
  boardSize: Size
  toasts: Toast[]
  envelopeReveal: EnvelopeReveal | null
  deductionOpen: boolean
  briefingOpen: boolean

  /** The running stopwatch segment (session only): since when, on which case. */
  timer: { caseId: ScenarioId; since: number } | null

  /* co-op */
  room: RoomSession | null
  coopOpen: boolean
  setCoopOpen: (open: boolean) => void
  /** Sync only: enter or leave a room (null), or replace what is known about it. */
  setRoom: (room: RoomSession | null) => void

  /* case library */
  initLibrary: () => Promise<void>
  /** Loads the case server's library (no-op without VITE_API_URL). */
  refreshServerCases: () => Promise<void>
  /** Saves to the case server, so every device gets the case. Needs the admin key. */
  saveCaseToServer: (scenario: Scenario, overwrite?: boolean, options?: { play?: boolean }) => Promise<ServerSaveResult>
  /** Saves to IndexedDB. Throws if the id belongs to a built-in or project-file case. */
  importCase: (scenario: Scenario) => Promise<'added' | 'replaced'>
  deleteCase: (id: ScenarioId) => Promise<void>
  /**
   * Dev server only: writes the case to src/data/scenarios/generated/<id>.json.
   * An imported copy is removed from the browser so the file becomes the only
   * version; progress is kept. Vite then reloads the page with the file case.
   */
  saveCaseToProject: (scenario: Scenario, overwrite?: boolean, options?: SaveToProjectOptions) => Promise<SaveToProjectResult>
  playCase: (id: ScenarioId) => void
  /** Account sync: replaces these cases' progress with the account's copies. */
  applyRemoteProgress: (entries: Record<ScenarioId, Partial<CaseProgress>>) => void
  /** Logout: forget every case's progress on this device. */
  clearAllProgress: () => void

  /** The player chose to read an envelope's hint (counted in the case summary). */
  revealHint: (envelopeId: EnvelopeId) => void

  /* stopwatch */
  /** Starts counting on the open case (no-op if solved, revealed or already running). */
  timerResume: () => void
  /** Adds the running segment to the case's elapsedMs. `endAt` lets idle time be left out. */
  timerPause: (endAt?: number) => void
  setLibraryOpen: (open: boolean) => void

  /* workspace */
  setView: (view: WorkspaceView) => void
  selectDeskItem: (selection: DeskSelection) => void
  markDocumentRead: (id: DocumentId) => void

  /* clues & board */
  /**
   * Pins any text from a document to the board. When it matches a clue's
   * match phrases in that document the card is that clue (rules and the report
   * use it); otherwise it is a plain note card.
   */
  /**
   * Pins a whole block (paragraph, note, dialogue line, table row or field):
   * one card per clue it holds, or a note card. `blockKey` ("<documentId>:<block>")
   * marks the block as pinned, so it can't be pinned twice.
   */
  pinBlock: (documentId: DocumentId, blockKey: string, text: string) => ExtractResult
  removeCard: (id: ClueId) => void
  moveCard: (id: ClueId, x: number, y: number) => void
  bringToFront: (id: ClueId) => void
  arrangeCards: () => void
  setViewport: (viewport: Viewport) => void
  setBoardSize: (size: Size) => void

  /* strings */
  startConnection: (from: ClueId) => void
  cancelConnection: () => void
  connectClues: (a: ClueId, b: ClueId) => void
  selectConnection: (id: string | null) => void
  removeConnection: (id: string) => void
  dismissEnvelopeReveal: () => void

  /* deduction */
  setDeductionOpen: (open: boolean) => void
  setDeductionAnswer: (questionId: QuestionId, answerId: string) => void
  /** Null when the report is locked (cooldown, case cold, or already solved). */
  submitDeduction: () => DeductionResult | null
  /** Give up: show the solution without marking the case solved. */
  revealSolution: () => void
  /** Co-op: sign (or withdraw from) the shared report; it is filed when everyone online has signed. */
  signOffReport: (signed: boolean) => void

  /* envelopes & board extras */
  /** True if the code opened the envelope (in a room the server decides, so it is a promise). */
  unlockWithPasscode: (envelopeId: string, input: string) => boolean | Promise<boolean>
  setCardNote: (clueId: ClueId, note: string) => void
  boardFilter: BoardFilter
  setBoardFilter: (filter: Partial<BoardFilter>) => void

  /* misc */
  setBriefingOpen: (open: boolean) => void
  markBriefingSeen: () => void
  pushToast: (toast: Omit<Toast, 'id'>) => void
  dismissToast: (id: string) => void
  resetCase: () => void
}

/** Longest text a single card keeps. */
const MAX_EXCERPT = 280
const clipExcerpt = (text: string) => (text.length > MAX_EXCERPT ? `${text.slice(0, MAX_EXCERPT - 1).trimEnd()}…` : text)

const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

/** In a started co-op room, the room's board; otherwise this device's progress on the open case. */
export const selectProgress = (s: Pick<GameState, 'progress' | 'activeScenarioId' | 'room'>): CaseProgress =>
  (s.room?.scenario ? s.room.progress : s.progress[s.activeScenarioId]) ?? EMPTY_PROGRESS

export const selectScenario = (s: Pick<GameState, 'library' | 'activeScenarioId' | 'room'>): Scenario =>
  s.room?.scenario ?? (s.library[s.activeScenarioId] ?? s.library[DEFAULT_SCENARIO_ID]).scenario

/** True while playing in a co-op room (not in its lobby). */
export const selectInRoom = (s: Pick<GameState, 'room'>) => Boolean(s.room?.scenario)

/** Clears per-session UI state when switching cases. */
const SESSION_RESET = {
  deskSelection: null,
  pendingConnectionFrom: null,
  selectedConnectionId: null,
  envelopeReveal: null,
  deductionOpen: false,
  briefingOpen: false,
  toasts: [],
  boardFilter: { query: '', categories: [] },
} satisfies Partial<GameState>

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => {
      /** Immutable update of the active scenario's progress (in a room: this device's copy of the room's board). */
      const patch = (recipe: (p: CaseProgress) => Partial<CaseProgress>) =>
        set((s) => {
          if (s.room?.scenario) return { room: { ...s.room, progress: { ...s.room.progress, ...recipe(s.room.progress) } } }
          const current = s.progress[s.activeScenarioId] ?? createEmptyProgress()
          return { progress: { ...s.progress, [s.activeScenarioId]: { ...current, ...recipe(current) } } }
        })

      const scenario = () => selectScenario(get())
      const progress = () => selectProgress(get())
      const inRoom = () => selectInRoom(get())
      /** Sends a room action; errors from the server become a toast. */
      const send = async (action: RoomAction) => {
        const result = await transport?.send(action)
        if (result && !result.ok) get().pushToast({ tone: 'warning', title: result.error })
        return result ?? null
      }

      return {
        activeScenarioId: DEFAULT_SCENARIO_ID,
        progress: {},
        view: 'split',

        library: initialLibrary,
        libraryReady: false,
        libraryOpen: false,
        deskSelection: null,
        pendingConnectionFrom: null,
        selectedConnectionId: null,
        boardFilter: { query: '', categories: [] },
        boardSize: { width: 1000, height: 700 },
        toasts: [],
        envelopeReveal: null,
        timer: null,
        deductionOpen: false,
        briefingOpen: false,
        room: null,
        coopOpen: false,
        setCoopOpen: (coopOpen) => set({ coopOpen }),
        setRoom: (room) =>
          set((s) => {
            const entering = Boolean(room?.scenario) !== Boolean(s.room?.scenario) || room?.code !== s.room?.code
            return entering ? { room, ...SESSION_RESET, coopOpen: s.coopOpen && !room?.scenario } : { room }
          }),

        /* ---------------- case library ---------------- */

        initLibrary: async () => {
          let records: unknown[] = []
          try {
            records = await caseDb.all()
          } catch (e) {
            console.warn('[library] IndexedDB unavailable; imported cases are disabled.', e)
          }
          const library = { ...get().library }
          for (const record of records) {
            const stored = record as Partial<StoredCase>
            const result = parseScenario(stored?.scenario)
            if (!result.ok) {
              console.warn(`[library] Skipping invalid stored case "${stored?.id}":`, result.errors)
              continue
            }
            const existing = library[result.scenario.id]
            if (existing && existing.origin !== 'imported') continue // shadowed by a shipped case
            library[result.scenario.id] = { scenario: result.scenario, origin: 'imported', addedAt: stored.addedAt }
          }
          // Online cases from the last visit, so they open instantly and offline; refreshed below.
          Object.assign(library, mergeServerCases(library, readServerCache()))
          // A case just saved with "Add & play" opens once its file has loaded.
          const pending = sessionStorage.getItem(PLAY_AFTER_RELOAD)
          sessionStorage.removeItem(PLAY_AFTER_RELOAD)
          const wanted = pending && library[pending] ? pending : get().activeScenarioId
          const activeScenarioId = library[wanted] ? wanted : DEFAULT_SCENARIO_ID
          set({ library, libraryReady: true, activeScenarioId })
          void get().refreshServerCases()
        },

        refreshServerCases: async () => {
          if (!HAS_SERVER) return
          let raw: unknown[]
          try {
            raw = await fetchServerCases()
          } catch (e) {
            console.warn('[server] Could not load online cases; using the offline copy.', e)
            return
          }
          writeServerCache(raw)
          set((s) => {
            const library = mergeServerCases(s.library, raw)
            // The case being played was deleted on the server.
            return library[s.activeScenarioId] ? { library } : { library, ...SESSION_RESET, activeScenarioId: DEFAULT_SCENARIO_ID }
          })
        },

        saveCaseToServer: async (scenario, overwrite = false, options = {}) => {
          const entry = get().library[scenario.id]
          if (entry?.origin === 'builtin') {
            return { ok: false, error: `"${scenario.id}" belongs to a built-in case. Change the case id first.` }
          }
          const result = await saveServerCase(scenario, overwrite)
          if (!result.ok) return result
          // The server copy is now the one that counts; drop a device-only copy.
          if (entry?.origin === 'imported') await caseDb.remove(scenario.id).catch(() => {})
          writeServerCache([...readServerCache().filter((c) => (c as Scenario)?.id !== scenario.id), scenario])
          writeServerOwners({ ...readServerOwners(), [scenario.id]: result.ownerId })
          set((s) => {
            // A replaced case may have different clues: its old progress is no longer valid.
            const { [scenario.id]: _stale, ...progress } = s.progress
            void _stale
            return {
              library: { ...s.library, [scenario.id]: { scenario, origin: 'server', addedAt: Date.now(), ownerId: result.ownerId } },
              progress: entry ? progress : s.progress,
            }
          })
          if (options.play) get().playCase(scenario.id)
          return result
        },

        importCase: async (scenario) => {
          const existing = get().library[scenario.id]
          if (existing && existing.origin !== 'imported') {
            throw new Error(`"${scenario.id}" is already used by a ${existing.origin === 'builtin' ? 'built-in' : 'project-file'} case. Change the case id and import again.`)
          }
          await caseDb.put(scenario)
          set((s) => {
            // A replaced case may have different clues: its old progress is no longer valid.
            const { [scenario.id]: _stale, ...progress } = s.progress
            void _stale
            return {
              library: { ...s.library, [scenario.id]: { scenario, origin: 'imported', addedAt: Date.now() } },
              progress: existing ? progress : s.progress,
            }
          })
          return existing ? 'replaced' : 'added'
        },

        deleteCase: async (id) => {
          const origin = get().library[id]?.origin
          if (origin === 'server') {
            const result = await deleteServerCase(id)
            if (!result.ok) throw new Error(result.error)
            writeServerCache(readServerCache().filter((c) => (c as Scenario)?.id !== id))
          } else if (origin === 'imported') {
            await caseDb.remove(id)
          } else return
          // Keep the library open; just move off the deleted case.
          if (get().activeScenarioId === id) set({ ...SESSION_RESET, activeScenarioId: DEFAULT_SCENARIO_ID })
          set((s) => {
            const { [id]: _entry, ...library } = s.library
            const { [id]: _progress, ...progress } = s.progress
            void _entry
            void _progress
            // A project file with the same id was hidden behind the online copy.
            if (initialLibrary[id]) library[id] = initialLibrary[id]
            return { library, progress }
          })
        },

        saveCaseToProject: async (scenario, overwrite = false, options = {}) => {
          const entry = get().library[scenario.id]
          if (entry?.origin === 'builtin') {
            return { ok: false, error: `"${scenario.id}" belongs to a built-in case. Change the case id first.` }
          }
          // Drop the browser copy first: Vite may reload the page as soon as the file lands.
          const wasImported = entry?.origin === 'imported'
          if (wasImported) await caseDb.remove(scenario.id)
          const result = await writeCaseFile(scenario, overwrite)
          if (!result.ok) {
            if (wasImported) await caseDb.put(entry.scenario) // put it back
            return result
          }
          if (options.fresh || (result.status === 'replaced' && entry?.origin === 'file')) {
            // The file's clues may have changed: old progress no longer fits.
            set((s) => {
              const { [scenario.id]: _stale, ...progress } = s.progress
              void _stale
              return { progress }
            })
          }
          if (options.play) sessionStorage.setItem(PLAY_AFTER_RELOAD, scenario.id)
          // Vite normally reloads by itself when the file appears; this is the fallback.
          window.setTimeout(() => window.location.reload(), 1200)
          return result
        },

        playCase: (id) => {
          if (!get().library[id]) return
          get().timerPause() // the time so far belongs to the case being left
          // Picking a solo case steps out of the room (the code still lets the player back in).
          set({ ...SESSION_RESET, activeScenarioId: id, libraryOpen: false, room: null })
        },

        setLibraryOpen: (libraryOpen) => set({ libraryOpen, pendingConnectionFrom: null }),

        applyRemoteProgress: (entries) =>
          set((s) => {
            const progress = { ...s.progress }
            for (const [id, data] of Object.entries(entries)) progress[id] = { ...createEmptyProgress(), ...data }
            // The open case changed under the player: drop half-finished interactions.
            return entries[s.activeScenarioId] ? { progress, ...SESSION_RESET } : { progress }
          }),

        clearAllProgress: () => set({ progress: {}, ...SESSION_RESET, timer: null, room: null, activeScenarioId: DEFAULT_SCENARIO_ID }),

        revealHint: (envelopeId) => {
          if (progress().hintsUsed?.includes(envelopeId)) return
          patch((p) => ({ hintsUsed: [...(p.hintsUsed ?? []), envelopeId] }))
          if (inRoom()) void send({ type: 'REVEAL_HINT', envelopeId })
        },

        timerResume: () => {
          const s = get()
          const p = s.progress[s.activeScenarioId]
          // A room's clock is the room's own (from when the host started).
          if (s.timer || p?.solved || p?.revealed || s.room) return
          set({ timer: { caseId: s.activeScenarioId, since: Date.now() } })
        },

        timerPause: (endAt = Date.now()) =>
          set((s) => {
            if (!s.timer) return {}
            const { caseId, since } = s.timer
            const current = s.progress[caseId] ?? createEmptyProgress()
            const add = Math.max(0, endAt - since)
            return {
              timer: null,
              progress: { ...s.progress, [caseId]: { ...current, elapsedMs: (current.elapsedMs ?? 0) + add } },
            }
          }),

        /* ---------------- workspace ---------------- */

        setView: (view) => set({ view }),
        selectDeskItem: (deskSelection) => set({ deskSelection }),
        markDocumentRead: (id) => {
          if (progress().readDocumentIds.includes(id)) return
          patch((p) => ({ readDocumentIds: [...p.readDocumentIds, id] }))
        },

        /* ---------------- clues & board ---------------- */

        pinBlock: (documentId, blockKey, raw) => {
          const text = raw.replace(/\s+/g, ' ').trim()
          if (!text) return 'unknown'
          const p = progress()
          const existing = Object.values(p.cards)
          const duplicate = (card?: BoardCard) => {
            get().pushToast({ tone: 'warning', title: 'Already on the board', message: card ? cardFace(scenario(), card).text : undefined })
            return 'duplicate' as const
          }
          const sameBlock = existing.find((c) => c.blockKey === blockKey)
          if (sameBlock) return duplicate(sameBlock)
          const spot = findFreeSpot(existing, visibleCenter(get().boardSize, p.viewport))
          // Same message for clues and notes: the board must not reveal which pins matter.
          const pinnedToast = () => get().pushToast({ tone: 'clue', title: 'Pinned to the board', message: text.length > 90 ? `${text.slice(0, 89)}…` : text })
          if (inRoom()) {
            // The server decides clue(s) or note: this device has no clue list in a room.
            void send({ type: 'PIN_TEXT', documentId, text, blockKey, ...spot }).then((result) => {
              if (result?.ok && result.outcome === 'duplicate') duplicate(result.cardId ? progress().cards[result.cardId] : undefined)
              else if (result && !result.ok) get().pushToast({ tone: 'warning', title: result.error })
            })
            // The "pinned" toast comes with the room's pin event.
            return 'added'
          }
          const pins = blockPins(scenario().clues, documentId, text).map((x) => ({ ...x, excerpt: clipExcerpt(x.excerpt) }))
          // Clues already pinned from another block: this block still becomes its own plain card.
          const fresh = pins.filter((x) => !p.cards[x.clueId])
          const list = fresh.length ? fresh : [{ clueId: `note_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, excerpt: clipExcerpt(text) }]
          const placed: BoardCard[] = [...existing]
          let z = existing.reduce((m, c) => Math.max(m, c.z), 0)
          const added: Record<ClueId, BoardCard> = {}
          for (const x of list) {
            const at = added[list[0].clueId] ? findFreeSpot(placed, visibleCenter(get().boardSize, p.viewport)) : spot
            const card: BoardCard = { clueId: x.clueId, excerpt: x.excerpt, sourceDocumentId: documentId, blockKey, ...at, rotation: rotationFor(x.clueId), z: ++z }
            added[x.clueId] = card
            placed.push(card)
          }
          patch((cur) => ({ cards: { ...cur.cards, ...added }, extractionOrder: [...cur.extractionOrder, ...list.map((x) => x.clueId)] }))
          pinnedToast()
          return 'added'
        },

        removeCard: (id) => {
          if (inRoom()) void send({ type: 'REMOVE_CARD', id })
          const { [id]: _removed, ...cards } = progress().cards
          void _removed
          patch((p) => {
            const { [id]: _note, ...cardNotes } = p.cardNotes
            void _note
            return {
              cards,
              cardNotes,
              extractionOrder: p.extractionOrder.filter((c) => c !== id),
              connections: p.connections.filter((c) => c.from !== id && c.to !== id),
            }
          })
          if (get().pendingConnectionFrom === id) set({ pendingConnectionFrom: null })
        },

        moveCard: (id, x, y) => {
          patch((p) => (p.cards[id] ? { cards: { ...p.cards, [id]: { ...p.cards[id], x, y } } } : {}))
          if (inRoom()) transport?.queueMove(id, x, y)
        },

        bringToFront: (id) => {
          const p = progress()
          const card = p.cards[id]
          if (!card) return
          const maxZ = Object.values(p.cards).reduce((m, c) => Math.max(m, c.z), 0)
          if (card.z === maxZ) return
          patch((cur) => ({ cards: { ...cur.cards, [id]: { ...card, z: maxZ + 1 } } }))
        },

        arrangeCards: () => {
          const p = progress()
          const positions = arrangeInGrid(p.extractionOrder)
          const cards = { ...p.cards }
          for (const [id, pos] of Object.entries(positions)) if (cards[id]) cards[id] = { ...cards[id], ...pos }
          patch(() => ({ cards, viewport: fitViewport(Object.values(cards), get().boardSize) }))
          if (inRoom()) for (const [id, pos] of Object.entries(positions)) if (cards[id]) transport?.queueMove(id, pos.x, pos.y)
        },

        setViewport: (viewport) => patch(() => ({ viewport })),
        setBoardSize: (boardSize) => {
          const prev = get().boardSize
          if (prev.width !== boardSize.width || prev.height !== boardSize.height) set({ boardSize })
        },

        /* ---------------- strings ---------------- */

        startConnection: (from) => set({ pendingConnectionFrom: from, selectedConnectionId: null }),
        cancelConnection: () => set({ pendingConnectionFrom: null }),

        connectClues: (a, b) => {
          set({ pendingConnectionFrom: null })
          if (a === b) return
          const p = progress()
          if (!p.cards[a] || !p.cards[b]) return
          if (p.connections.some((c) => pairKey(c.from, c.to) === pairKey(a, b))) {
            get().pushToast({ tone: 'warning', title: 'Those clues are already tied together' })
            return
          }

          if (inRoom()) {
            // Rules are checked on the server; what they open arrives with the room's next state.
            patch((cur) => ({ connections: [...cur.connections, { id: uid('str'), from: a, to: b }] }))
            void send({ type: 'CONNECT', a, b })
            return
          }
          const connections = [...p.connections, { id: uid('str'), from: a, to: b }]
          const rules = scenario().rules
          const fired = findNewlyTriggeredRules(rules, connections, p.triggeredRuleIds)
          const codeLocked = new Set(scenario().envelopes.filter((e) => e.passcode).map((e) => e.id))
          const newEnvelopes = envelopesUnlockedBy(fired, p.unlockedEnvelopeIds, codeLocked)

          patch((cur) => ({
            connections,
            triggeredRuleIds: [...cur.triggeredRuleIds, ...fired.map((r) => r.id)],
            unlockedEnvelopeIds: [...cur.unlockedEnvelopeIds, ...newEnvelopes],
          }))

          for (const rule of fired) {
            const unlocks = (rule.effects.unlockEnvelopeIds ?? []).filter((id) => newEnvelopes.includes(id))
            if (unlocks.length > 0) set({ envelopeReveal: { via: 'rule', ruleId: rule.id, envelopeIds: unlocks } })
            else get().pushToast({ tone: rule.effects.revealTag ? 'conspiracy' : 'insight', title: rule.title, message: rule.message })
          }
        },

        selectConnection: (id) => set({ selectedConnectionId: id, pendingConnectionFrom: null }),
        removeConnection: (id) => {
          if (inRoom()) void send({ type: 'DISCONNECT', connectionId: id })
          patch((p) => ({ connections: p.connections.filter((c) => c.id !== id) }))
          set({ selectedConnectionId: null })
        },
        dismissEnvelopeReveal: () => set({ envelopeReveal: null }),

        /* ---------------- deduction ---------------- */

        setDeductionOpen: (deductionOpen) => set({ deductionOpen, pendingConnectionFrom: null }),
        setDeductionAnswer: (questionId, answerId) => {
          patch((p) => ({ deductionAnswers: { ...p.deductionAnswers, [questionId]: answerId } }))
          if (inRoom()) void send({ type: 'UPDATE_DEDUCTION', questionId, value: answerId })
        },
        submitDeduction: () => {
          // In a room the report is filed by signing it (see DeductionModal's sign-off panel).
          if (inRoom()) return null
          const p = progress()
          const { deduction } = scenario()
          const outOfAttempts = deduction.maxAttempts !== undefined && p.strikes >= deduction.maxAttempts
          if (p.solved || p.revealed || outOfAttempts || Date.now() < p.lockedUntil) return null
          const result = evaluateDeduction(deduction, p.deductionAnswers)
          if (result.unansweredIds.length > 0) return result
          if (result.solved) {
            // Stop the clock: the running segment is part of the final time.
            const { timer } = get()
            const running = timer?.caseId === get().activeScenarioId ? Date.now() - timer.since : 0
            set({ timer: null })
            patch((cur) => {
              const total = (cur.elapsedMs ?? 0) + Math.max(0, running)
              return { attempts: cur.attempts + 1, solved: true, elapsedMs: total, solvedMs: total }
            })
          } else {
            const strikes = p.strikes + 1
            patch((cur) => ({
              attempts: cur.attempts + 1,
              strikes,
              lockedUntil: Date.now() + penaltySeconds(strikes) * 1000,
            }))
          }
          return result
        },

        signOffReport: (signed) => {
          if (inRoom()) void send({ type: 'SIGN_OFF_DEDUCTION', signed })
        },

        revealSolution: () => {
          if (inRoom()) return
          get().timerPause()
          patch(() => ({ revealed: true }))
        },

        unlockWithPasscode: (envelopeId, input) => {
          const envelope = scenario().envelopes.find((e) => e.id === envelopeId)
          if (!envelope?.passcode || progress().unlockedEnvelopeIds.includes(envelopeId)) return false
          // In a room the code is checked on the server (this device doesn't know it).
          if (inRoom()) return send({ type: 'UNLOCK_ENVELOPE', envelopeId, code: input }).then((r) => Boolean(r?.ok && r.outcome === 'opened'))
          if (!codeMatches(input, envelope.passcode.code)) return false
          patch((p) => ({ unlockedEnvelopeIds: [...p.unlockedEnvelopeIds, envelopeId] }))
          set({ envelopeReveal: { via: 'passcode', envelopeIds: [envelopeId] } })
          return true
        },

        setCardNote: (clueId, note) =>
          patch((p) => {
            const trimmed = note.trim().slice(0, 80)
            const { [clueId]: _old, ...rest } = p.cardNotes
            void _old
            return { cardNotes: trimmed ? { ...rest, [clueId]: trimmed } : rest }
          }),

        setBoardFilter: (filter) => set((s) => ({ boardFilter: { ...s.boardFilter, ...filter } })),

        /* ---------------- misc ---------------- */

        setBriefingOpen: (briefingOpen) => set({ briefingOpen }),
        markBriefingSeen: () => {
          patch(() => ({ briefingSeen: true }))
          set({ briefingOpen: false })
        },
        pushToast: (toast) => set((s) => ({ toasts: [...s.toasts, { ...toast, id: uid('toast') }].slice(-3) })),
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        resetCase: () => {
          if (inRoom()) return
          // The clock starts again from zero (the stopwatch controller resumes it).
          set((s) => ({
            ...SESSION_RESET,
            timer: null,
            progress: { ...s.progress, [s.activeScenarioId]: { ...createEmptyProgress(), briefingSeen: true } },
          }))
          get().pushToast({ tone: 'info', title: 'Case file reset', message: 'The board is bare again.' })
        },
      }
    },
    {
      name: 'noir-casefiles',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ activeScenarioId: s.activeScenarioId, progress: s.progress, view: s.view }),
      // Fill in fields added after a save was written. Unknown case ids are resolved in initLibrary.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Pick<GameState, 'activeScenarioId' | 'progress' | 'view'>>
        const progress: Record<ScenarioId, CaseProgress> = {}
        for (const [id, p] of Object.entries(saved.progress ?? {})) progress[id] = { ...createEmptyProgress(), ...p }
        return {
          ...current,
          view: saved.view ?? current.view,
          progress,
          activeScenarioId: saved.activeScenarioId ?? current.activeScenarioId,
        }
      },
    },
  ),
)

// Development only: lets browser tests and the console reach the store (stripped from production builds).
if (import.meta.env.DEV) (window as unknown as { __noirGame: typeof useGameStore }).__noirGame = useGameStore
