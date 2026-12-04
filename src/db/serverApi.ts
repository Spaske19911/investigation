import type { Scenario, ScenarioId } from '../types/scenario'

/**
 * Client for the Noir Casefiles backend (separate project). Set VITE_API_URL
 * to its address to share the case library across devices; without it the
 * game works exactly as before (cases on this device only).
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
export const HAS_SERVER = API_URL !== ''

/* ---------- admin key: needed to save or delete, kept on this device ---------- */

const TOKEN_KEY = 'noir-admin-token'
export const getAdminToken = () => localStorage.getItem(TOKEN_KEY) ?? ''
export const setAdminToken = (token: string) =>
  token.trim() ? localStorage.setItem(TOKEN_KEY, token.trim()) : localStorage.removeItem(TOKEN_KEY)

/* ---------- offline copy of the server's cases ---------- */

const CACHE_KEY = 'noir-server-cases'
/** Raw cases from the last successful load; callers validate them. */
export function readServerCache(): unknown[] {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
export function writeServerCache(scenarios: unknown[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(scenarios))
  } catch (e) {
    console.warn('[server] Could not keep an offline copy of the online cases.', e)
  }
}

/* ---------- requests ---------- */

async function request(path: string, init: RequestInit = {}, timeoutMs = 10000) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(API_URL + path, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timer)
  }
}

const authHeaders = (): Record<string, string> => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${getAdminToken()}`,
})

/** Every case on the server, unvalidated. Throws when the server can't be reached. */
export async function fetchServerCases(): Promise<unknown[]> {
  const res = await request('/api/cases?full=1')
  if (!res.ok) throw new Error(`The case server answered ${res.status}.`)
  const body = (await res.json()) as { cases?: { scenario?: unknown }[] }
  return (body.cases ?? []).map((c) => c.scenario)
}

export type ServerSaveResult =
  | { ok: true; status: 'created' | 'replaced'; warnings: string[] }
  | { ok: false; error: string; exists?: boolean; unauthorized?: boolean; details?: string[] }

async function failure(res: Response): Promise<Extract<ServerSaveResult, { ok: false }>> {
  const body = (await res.json().catch(() => ({}))) as { error?: string; errors?: string[]; exists?: boolean }
  if (res.status === 401) return { ok: false, unauthorized: true, error: 'The admin key is wrong. Enter it again.' }
  if (res.status === 503) return { ok: false, error: 'The case server is read-only (ADMIN_TOKEN is not set on it).' }
  return { ok: false, error: body.error ?? `The case server answered ${res.status}.`, exists: body.exists, details: body.errors }
}

const unreachable = { ok: false as const, error: 'The case server could not be reached. Check your connection and try again.' }

export async function saveServerCase(scenario: Scenario, overwrite = false): Promise<ServerSaveResult> {
  try {
    const res = await request(`/api/cases${overwrite ? '?overwrite=1' : ''}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(scenario),
    })
    if (!res.ok) return failure(res)
    const body = (await res.json()) as { created: boolean; warnings?: string[] }
    return { ok: true, status: body.created ? 'created' : 'replaced', warnings: body.warnings ?? [] }
  } catch {
    return unreachable
  }
}

export async function deleteServerCase(id: ScenarioId): Promise<{ ok: true } | Extract<ServerSaveResult, { ok: false }>> {
  try {
    const res = await request(`/api/cases/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders() })
    return res.ok || res.status === 404 ? { ok: true } : failure(res)
  } catch {
    return unreachable
  }
}

/* ---------- player accounts ---------- */

export interface AccountUser {
  id: string
  email: string
  createdAt: string
}

export type AuthResult =
  | { ok: true; user: AccountUser; token: string }
  | { ok: false; error: string; field?: 'email' | 'password' }

async function authCall(path: string, email: string, password: string): Promise<AuthResult> {
  try {
    const res = await request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const body = (await res.json().catch(() => ({}))) as { user?: AccountUser; token?: string; error?: string; field?: 'email' | 'password' }
    if (res.ok && body.user && body.token) return { ok: true, user: body.user, token: body.token }
    return { ok: false, error: body.error ?? `The server answered ${res.status}.`, field: body.field }
  } catch {
    return { ok: false, error: 'The server could not be reached. Check your connection and try again.' }
  }
}

export const registerAccount = (email: string, password: string) => authCall('/api/auth/register', email, password)
export const loginAccount = (email: string, password: string) => authCall('/api/auth/login', email, password)

const sessionHeaders = (token: string): Record<string, string> => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
})

/** 'invalid' = the session ended (log out); 'offline' = couldn't check (stay logged in). */
export async function fetchMe(token: string): Promise<AccountUser | 'invalid' | 'offline'> {
  try {
    const res = await request('/api/auth/me', { headers: sessionHeaders(token) })
    if (res.status === 401) return 'invalid'
    if (!res.ok) return 'offline'
    return ((await res.json()) as { user: AccountUser }).user
  } catch {
    return 'offline'
  }
}

export async function logoutAccount(token: string): Promise<void> {
  await request('/api/auth/logout', { method: 'POST', headers: sessionHeaders(token) }).catch(() => {})
}

/* ---------- progress sync ---------- */

export interface RemoteProgress {
  data: unknown
  updatedAt: number
}

/** Thrown when the session is no longer valid. */
export class LoggedOutError extends Error {}

async function progressCall(token: string, path: string, init: RequestInit = {}, keepalive = false) {
  const res = await request(`/api/progress${path}`, { ...init, keepalive, headers: sessionHeaders(token) })
  if (res.status === 401) throw new LoggedOutError('Session expired')
  return res
}

export async function fetchProgress(token: string): Promise<Record<string, RemoteProgress>> {
  const res = await progressCall(token, '')
  if (!res.ok) throw new Error(`Progress: server answered ${res.status}`)
  return ((await res.json()) as { progress: Record<string, RemoteProgress> }).progress
}

/** 'saved', or 'stale' when the server already has a newer copy. */
export async function putProgress(token: string, scenarioId: string, entry: RemoteProgress, keepalive = false): Promise<'saved' | 'stale'> {
  const res = await progressCall(token, `/${encodeURIComponent(scenarioId)}`, { method: 'PUT', body: JSON.stringify(entry) }, keepalive)
  if (res.status === 409) return 'stale'
  if (!res.ok) throw new Error(`Progress: server answered ${res.status}`)
  return 'saved'
}

export async function deleteProgress(token: string, scenarioId: string): Promise<void> {
  const res = await progressCall(token, `/${encodeURIComponent(scenarioId)}`, { method: 'DELETE' })
  if (!res.ok && res.status !== 404) throw new Error(`Progress: server answered ${res.status}`)
}

/* ---------- solve times & leaderboard ---------- */

/** Reports a first solve. The server keeps only the first time per player and case. */
export async function submitSolve(token: string, scenarioId: string, elapsedMs: number): Promise<void> {
  const res = await request(`/api/solves/${encodeURIComponent(scenarioId)}`, {
    method: 'POST',
    headers: sessionHeaders(token),
    body: JSON.stringify({ elapsedMs }),
  })
  if (res.status === 401) throw new LoggedOutError('Session expired')
  // 400 = a time the server won't rank (e.g. under 30 s): nothing to retry.
  if (!res.ok && res.status !== 400) throw new Error(`Solve: server answered ${res.status}`)
}

export interface LeaderboardEntry {
  rank: number
  /** Shortened email, e.g. "ana***@gmail.com". */
  player: string
  elapsedMs: number
  solvedAt: string
  you: boolean
}

export interface Leaderboard {
  total: number
  top: LeaderboardEntry[]
  you: LeaderboardEntry | null
}

export async function fetchLeaderboard(scenarioId: string, token?: string | null, limit = 10): Promise<Leaderboard> {
  const res = await request(`/api/solves/${encodeURIComponent(scenarioId)}?limit=${limit}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error(`Leaderboard: server answered ${res.status}`)
  return (await res.json()) as Leaderboard
}
