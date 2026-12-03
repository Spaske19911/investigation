/**
 * Validate case JSON files (e.g. pasted from the Gemini web app).
 *
 *   npm run case:validate -- path/to/case.json [more.json …]
 *   npm run case:validate              # checks src/data/scenarios/generated/*.json
 */
import { getDifficultyMeta, resolveDifficulty } from '../src/engine/difficulty'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseScenario } from '../src/schema/parseScenario'

const GENERATED = resolve(import.meta.dirname, '../src/data/scenarios/generated')

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(GENERATED)
      .filter((f) => f.endsWith('.json'))
      .map((f) => join(GENERATED, f))

if (files.length === 0) {
  console.log('No case files to validate.')
  process.exit(0)
}

let failures = 0
for (const file of files) {
  const result = parseScenario(readFileSync(file, 'utf8'))
  if (result.ok) {
    const { scenario } = result
    const herrings = scenario.clues.filter((c) => c.isRedHerring).length
    console.log(`✔ ${file}: "${scenario.title}"`)
    console.log(
      `    ${scenario.documents.length} documents · ${scenario.clues.length} clues (${herrings} red herrings) · ${scenario.suspects.length} suspects`,
    )
    const meta = getDifficultyMeta(resolveDifficulty(scenario))
    console.log(`    difficulty ${meta.level}/10 · ${meta.tierLabel} · ~${meta.estimatedMinutes}${scenario.difficulty === undefined ? ' (inferred, not declared)' : ''}`)
    result.acts.forEach((a, i) => console.log(`    act ${i + 2}: ${a.envelopeId} ← ${a.openedBy}`))
  } else {
    failures++
    console.log(`✖ ${file}`)
    result.errors.forEach((e) => console.log(`    - ${e}`))
  }
  result.warnings.forEach((w) => console.log(`    ⚠ ${w}`))
}
process.exit(failures ? 1 : 0)
