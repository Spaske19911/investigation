import type { ActionResult, ChatMessage, DocumentAccess, RoomAction, RoomState, RoomStatus } from '../types/coop'
import type { DocumentId, Scenario, ScenarioId } from '../types/scenario'
import { API_URL } from './serverApi'

/** Client for the co-op rooms on the case server (see the backend's routes/rooms.ts). */

export class RoomError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function call<T>(token: string, path: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/rooms${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new RoomError('The server could not be reached. Check your connection.', 0)
  } finally {
    window.clearTimeout(timer)
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok && !(body as { result?: unknown }).result) throw new RoomError(body.error ?? `The server answered ${res.status}.`, res.status)
  return body
}

export interface RoomSnapshot {
  version: number
  state: RoomState
}

export interface RoomPreview {
  code: string
  caseTitle: string
  episode: number
  status: RoomStatus
  hostId: string
  players: { id: string; name: string }[]
}

export type PollResult =
  | { member: true; version: number; state?: RoomState; presence: Record<string, number>; messages?: ChatMessage[]; now: number }
  | { member: false; preview: RoomPreview }

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

export const roomApi = {
  /** Cases stored on the server are sent by id; any other case is sent whole. */
  create: (token: string, name: string, source: { caseId: ScenarioId } | { scenario: Scenario }) =>
    call<RoomSnapshot & { code: string }>(token, '', post({ name, ...source }), 30_000),
  /** `afterMessage`: also fetch chat messages after that id (0: the latest ones). */
  poll: (token: string, code: string, version: number, afterMessage?: number) =>
    call<PollResult>(token, `/${encodeURIComponent(code)}?v=${version}${afterMessage === undefined ? '' : `&m=${afterMessage}`}`),
  say: (token: string, code: string, text: string) => call<{ message: ChatMessage }>(token, `/${encodeURIComponent(code)}/chat`, post({ text })),
  join: (token: string, code: string, name: string) => call<RoomSnapshot>(token, `/${encodeURIComponent(code)}/join`, post({ name })),
  leave: (token: string, code: string) => call<{ version: number }>(token, `/${encodeURIComponent(code)}/leave`, post({})),
  start: (token: string, code: string) => call<RoomSnapshot>(token, `/${encodeURIComponent(code)}/start`, post({})),
  fetchCase: (token: string, code: string) =>
    call<{ version: number; scenario: Scenario; access: Record<DocumentId, DocumentAccess> }>(token, `/${encodeURIComponent(code)}/case`, {}, 20_000),
  act: (token: string, code: string, action: RoomAction) =>
    call<RoomSnapshot & { result: ActionResult }>(token, `/${encodeURIComponent(code)}/action`, post({ action })),
}

/** "gh 4821" → "GH-4821"; null if it can't be a room code. */
export function normalizeRoomCode(value: string): string | null {
  const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const code = `${raw.slice(0, 2)}-${raw.slice(2)}`
  return /^[A-Z]{2}-\d{4}$/.test(code) ? code : null
}

export const inviteUrl = (code: string) => {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', code)
  return url.toString()
}
