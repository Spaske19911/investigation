import type { PartnerContext } from '../engine/partnerContext'
import { useAuthStore } from '../store/authStore'
import { API_URL, HAS_SERVER } from './serverApi'

/** The AI partner lives on the server (it holds the Gemini key), so it needs a server and a login. */
export const PARTNER_AVAILABLE = HAS_SERVER

export interface PartnerTurn {
  role: 'player' | 'partner'
  text: string
}
export type PartnerAnswer =
  | { ok: true; reply: string; connections: { a: string; b: string; reason: string }[] }
  | { ok: false; error: string }

export async function askPartner(context: PartnerContext, messages: PartnerTurn[]): Promise<PartnerAnswer> {
  const token = useAuthStore.getState().token
  if (!token) return { ok: false, error: 'Log in to talk to your partner.' }
  try {
    const res = await fetch(`${API_URL}/api/partner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ context, messages }),
      signal: AbortSignal.timeout(60_000),
    })
    const body = (await res.json().catch(() => ({}))) as { reply?: string; connections?: { a: string; b: string; reason: string }[]; error?: string }
    if (!res.ok) return { ok: false, error: body.error ?? `Your partner did not answer (${res.status}).` }
    return { ok: true, reply: body.reply ?? '…', connections: body.connections ?? [] }
  } catch {
    return { ok: false, error: 'Your partner can’t be reached. Check the connection and try again.' }
  }
}
