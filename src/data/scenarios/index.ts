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
const files = import.meta.glob('./generated/*.json', { eager: true, import: 'default' })

export function loadFileScenarios(): { scenarios: Scenario[]; problems: string[] } {
  const scenarios: Scenario[] = []
  const problems: string[] = []
  for (const [path, json] of Object.entries(files)) {
    const result = parseScenario(json)
    if (result.ok) scenarios.push(result.scenario)
    else problems.push(`${path} is invalid and was skipped:\n  - ${result.errors.join('\n  - ')}`)
  }
  return { scenarios, problems }
}
