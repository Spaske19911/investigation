import { parseScenario } from '../../schema/parseScenario'
import type { Scenario, ScenarioId } from '../../types/scenario'
import { harborLights } from './harborLights'

/** Cases written in TypeScript and shipped with the game. */
export const BUILTIN_SCENARIOS: Scenario[] = [harborLights]

export const DEFAULT_SCENARIO_ID: ScenarioId = harborLights.id

/**
 * Project case files: every `generated/*.json` is bundled automatically.
 * `npm run case:generate` writes here; you can also drop files in by hand.
 */
// Read as text, not as JSON modules: an empty or half-written file is then
// skipped with a warning instead of failing the whole build / dev server.
const files = import.meta.glob<string>('./generated/*.json', { eager: true, query: '?raw', import: 'default' })

export function loadFileScenarios(): { scenarios: Scenario[]; problems: string[] } {
  const scenarios: Scenario[] = []
  const problems: string[] = []
  for (const [path, json] of Object.entries(files)) {
    if (!json.trim()) {
      problems.push(`${path} is empty and was skipped.`)
      continue
    }
    const result = parseScenario(json)
    if (result.ok) scenarios.push(result.scenario)
    else problems.push(`${path} is invalid and was skipped:\n  - ${result.errors.join('\n  - ')}`)
  }
  return { scenarios, problems }
}
