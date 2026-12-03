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
