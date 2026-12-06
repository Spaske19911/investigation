/**
 * Generate a new case with Gemini, validate it, and save it to
 * src/data/scenarios/generated/<id>.json (picked up by the game automatically).
 *
 *   npm run case:generate -- --theme "1950s jazz club, poison" --difficulty hard
 *
 * Needs GEMINI_API_KEY (in the environment or in .env). Optional GEMINI_MODEL.
 */
import { GoogleGenAI, type Content } from '@google/genai'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { harborLights } from '../src/data/scenarios/harborLights'
import { buildCasePrompt, buildRepairPrompt, caseSystemInstruction, type CasePromptOptions } from '../src/schema/geminiPrompt'
import { parseScenario } from '../src/schema/parseScenario'
import { scenarioJsonSchema } from '../src/schema/scenarioSchema'

const OUT_DIR = resolve(import.meta.dirname, '../src/data/scenarios/generated')

if (existsSync('.env')) process.loadEnvFile('.env')

const { values } = parseArgs({
  options: {
    theme: { type: 'string', short: 't' },
    difficulty: { type: 'string', short: 'd', default: 'medium' },
    episode: { type: 'string', short: 'e' },
    model: { type: 'string', short: 'm' },
    attempts: { type: 'string', default: '3' },
    'strict-schema': { type: 'boolean', default: false },
    accomplice: { type: 'boolean', short: 'a', default: false },
    marathon: { type: 'boolean', default: false },
    epic: { type: 'boolean', default: false },
    coop: { type: 'boolean', default: false },
    language: { type: 'string', short: 'l' },
    level: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
})

if (values.help) {
  console.log(`Usage: npm run case:generate -- [options]

  -t, --theme <text>        Brief for the case (setting, era, twist…)
  -d, --difficulty <level>  easy | medium | hard (default: medium)
  -e, --episode <n>         Episode number (default: next free)
  -m, --model <id>          Gemini model (default: $GEMINI_MODEL or gemini-3.8-flash)
      --attempts <n>        Repair rounds when validation fails (default: 3)
  -a, --accomplice          Killer + accomplice case (5-question closing report)
      --marathon            30–45 min case: 8–10 docs, 24–32 clues, 3 chained acts, passcode lock
      --epic                60–90 min case: 12–14 docs, 35–45 clues, 4 chained acts, 2 code locks
      --coop                Co-op case for 2–4 players: files split by role, deductions need two players
      --level <1-10>        Value for the case's "difficulty" field (default: from the options above)
  -l, --language <name>     Language of the case text, e.g. "Serbian (Latin script)"
      --strict-schema       Also enforce the JSON Schema via Gemini structured output`)
  process.exit(0)
}

const apiKey = process.env.GEMINI_API_KEY
if (!apiKey) {
  console.error('Missing GEMINI_API_KEY. Create one at https://aistudio.google.com/apikey and put it in .env')
  process.exit(1)
}

const difficulty = values.difficulty as NonNullable<CasePromptOptions['difficulty']>
if (!['easy', 'medium', 'hard'].includes(difficulty)) {
  console.error(`--difficulty must be easy, medium or hard (got "${difficulty}")`)
  process.exit(1)
}

const level = values.level === undefined ? undefined : Number(values.level)
if (level !== undefined && !(Number.isInteger(level) && level >= 1 && level <= 10)) {
  console.error(`--level must be an integer from 1 to 10 (got "${values.level}")`)
  process.exit(1)
}

/* Existing cases: avoid duplicate titles / ids and pick the next episode. */
mkdirSync(OUT_DIR, { recursive: true })
const existing = [
  harborLights,
  ...readdirSync(OUT_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      try {
        return [JSON.parse(readFileSync(join(OUT_DIR, f), 'utf8')) as { id: string; title: string; episode: number }]
      } catch {
        return []
      }
    }),
]
const episode = values.episode ? Number(values.episode) : Math.max(...existing.map((c) => c.episode ?? 1)) + 1

const model = values.model ?? process.env.GEMINI_MODEL ?? 'gemini-3.8-flash'
const maxAttempts = Math.max(1, Number(values.attempts))
const ai = new GoogleGenAI({ apiKey })

const promptOptions: CasePromptOptions = {
  theme: values.theme,
  difficulty,
  level,
  episode,
  existingTitles: existing.map((c) => c.title),
  accomplice: values.accomplice,
  language: values.language,
  length: values.epic ? 'epic' : values.marathon ? 'marathon' : 'standard',
  coop: values.coop,
}

const history: Content[] = [
  {
    role: 'user',
    parts: [{ text: buildCasePrompt(promptOptions) }],
  },
]

console.log(`Writing episode ${episode} with ${model} (${promptOptions.length !== 'standard' ? promptOptions.length : difficulty}${values.accomplice || promptOptions.length !== 'standard' ? ', with accomplice' : ''})${values.theme ? `: "${values.theme}"` : ''}…`)

for (let attempt = 1; attempt <= maxAttempts + 1; attempt++) {
  const started = Date.now()
  const response = await ai.models.generateContent({
    model,
    contents: history,
    config: {
      systemInstruction: caseSystemInstruction(promptOptions) + `\n\nJSON SCHEMA:\n${JSON.stringify(scenarioJsonSchema())}`,
      responseMimeType: 'application/json',
      ...(values['strict-schema'] ? { responseJsonSchema: scenarioJsonSchema() } : {}),
      temperature: 1,
      ...(promptOptions.length !== 'standard' ? { maxOutputTokens: 65536 } : {}),
    },
  })
  const text = response.text ?? ''
  console.log(`  draft ${attempt} received (${((Date.now() - started) / 1000).toFixed(0)}s, ${text.length} chars)`)

  const result = parseScenario(text)
  if (result.ok) {
    let { scenario } = result
    const taken = new Set(existing.map((c) => c.id))
    if (taken.has(scenario.id)) {
      let n = 2
      while (taken.has(`${scenario.id}-${n}`)) n++
      scenario = { ...scenario, id: `${scenario.id}-${n}` }
    }
    const file = join(OUT_DIR, `${scenario.id}.json`)
    writeFileSync(file, JSON.stringify(scenario, null, 2) + '\n')
    console.log(`\n✔ "${scenario.title}" (episode ${scenario.episode})`)
    console.log(`  ${scenario.documents.length} documents · ${scenario.clues.length} clues · ${scenario.suspects.length} suspects`)
    result.warnings.forEach((w) => console.log(`  ⚠ ${w}`))
    console.log(`  saved to ${file}`)
    process.exit(0)
  }

  console.log(`  ✖ ${result.errors.length} problem(s):`)
  result.errors.slice(0, 12).forEach((e) => console.log(`    - ${e}`))
  if (attempt > maxAttempts) break

  history.push({ role: 'model', parts: [{ text }] }, { role: 'user', parts: [{ text: buildRepairPrompt(result.errors) }] })
  console.log('  asking Gemini to repair…')
}

const failed = join(OUT_DIR, `failed-${Date.now()}.txt`)
writeFileSync(failed, history.map((c) => `### ${c.role}\n${c.parts?.map((p) => p.text).join('')}`).join('\n\n'))
console.error(`\nGave up after ${maxAttempts} repair rounds. Transcript saved to ${failed}`)
process.exit(1)
