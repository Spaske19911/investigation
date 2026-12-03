import type { Scenario } from '../types/scenario'

/** Only `npm run dev` can write into the project; the deployed site has no folder to write to. */
export const CAN_SAVE_TO_PROJECT = import.meta.env.DEV

export type SaveToProjectResult =
  | { ok: true; path: string; status: 'created' | 'replaced' }
  | { ok: false; error: string; exists?: boolean; details?: string[] }

/** Asks the dev server to write src/data/scenarios/generated/<id>.json. */
export async function writeCaseFile(scenario: Scenario, overwrite = false): Promise<SaveToProjectResult> {
  if (!CAN_SAVE_TO_PROJECT) return { ok: false, error: 'Saving to the project only works with `npm run dev`.' }
  try {
    const res = await fetch('/__noir/save-case', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario, overwrite }),
    })
    const body = await res.json().catch(() => ({}))
    return res.ok ? { ok: true, ...body } : { ok: false, error: body.error ?? `Server answered ${res.status}.`, ...body }
  } catch {
    return { ok: false, error: 'The dev server is not reachable. Is `npm run dev` still running?' }
  }
}
