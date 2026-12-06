/**
 * Writes the case-authoring kit to schema/:
 *   scenario.schema.json  JSON Schema for editors / any LLM's structured output
 *   gemini-prompt.md      Full copy-paste prompt for the Gemini web app
 *   claude-prompt.md      Full copy-paste prompt for claude.ai
 *   *-accomplice.md       Same, for killer + accomplice cases
 *   *-marathon.md         30–45 minute cases (chained acts, passcodes, red herrings)
 *   *-epic.md             60–90 minute cases (4 sealed acts, 2 code locks)
 *   *-coop.md             Co-op cases for 2–4 players (marathon length, files split by role)
 *
 *   npm run case:schema -- [--theme "…"] [--language "Serbian (Latin script)"]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildCopyPastePrompt } from '../src/schema/geminiPrompt'
import { scenarioJsonSchema } from '../src/schema/scenarioSchema'

const { values } = parseArgs({ options: { theme: { type: 'string' }, language: { type: 'string' } } })
const dir = resolve(import.meta.dirname, '../schema')
mkdirSync(dir, { recursive: true })

writeFileSync(resolve(dir, 'scenario.schema.json'), JSON.stringify(scenarioJsonSchema(), null, 2) + '\n')
const written = ['scenario.schema.json']
for (const target of ['gemini', 'claude'] as const) {
  const variants = [
    { suffix: '', accomplice: false, length: 'standard' },
    { suffix: '-accomplice', accomplice: true, length: 'standard' },
    { suffix: '-marathon', accomplice: true, length: 'marathon' },
    { suffix: '-epic', accomplice: true, length: 'epic' },
    { suffix: '-coop', accomplice: true, length: 'marathon', coop: true },
  ] as const
  for (const v of variants) {
    const name = `${target}-prompt${v.suffix}.md`
    const prompt = buildCopyPastePrompt({ theme: values.theme, language: values.language, target, accomplice: v.accomplice, length: v.length, coop: 'coop' in v && v.coop })
    writeFileSync(resolve(dir, name), prompt + '\n')
    written.push(name)
  }
}
console.log(`Wrote ${written.join(', ')} to ${dir}`)
