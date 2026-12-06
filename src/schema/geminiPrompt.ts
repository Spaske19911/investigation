import { harborLights } from '../data/scenarios/harborLights'
import { getDifficultyMeta, promptDifficultyLevel } from '../engine/difficulty'
import { scenarioJsonSchema } from './scenarioSchema'

/**
 * Prompt for an LLM to author a new case. Used by the in-app "Copy prompt"
 * button (Gemini or Claude flavour), by `npm run case:schema` and by
 * `npm run case:generate` (Gemini API).
 */

/** Which chat app the copy-paste prompt is tuned for. */
export type PromptTarget = 'gemini' | 'claude'

export interface CasePromptOptions {
  /** Free-text brief: setting, era, vibe, twist… */
  theme?: string
  episode?: number
  difficulty?: 'easy' | 'medium' | 'hard'
  /** Value for the case's `difficulty` field (1–10). Derived from difficulty / accomplice / length when omitted. */
  level?: number
  /** Titles already in the library, so the model avoids repeats. */
  existingTitles?: string[]
  /** Copy-paste flavour; ignored by the API generator. */
  target?: PromptTarget
  /** Design a killer + accomplice case with a 5-question closing report. */
  accomplice?: boolean
  /** Language of all player-facing prose, e.g. "English", "Serbian (Latin script)". */
  language?: string
  /**
   * "marathon": a 30–45 minute case: 8–10 documents, 24–32 clues (~40% red
   * herrings) in plain, detail-rich documents, chained Act 2→3→4 envelopes incl. a passcode lock, 3-step
   * deduction chains and a strike-limited report. Implies `accomplice`.
   * "epic": a 60–90 minute case on top of the marathon rules: 12–14 documents,
   * 35–45 clues, four sealed acts with two code locks. Implies `accomplice`.
   */
  length?: 'standard' | 'marathon' | 'epic'
  /**
   * Design for co-op rooms (2–4 players, each reading only their role's files):
   * every document gets a "role" and every key deduction needs clues from two
   * players. Combines with any length; the case still plays solo.
   */
  coop?: boolean
}

/** Output instructions per target. The API path uses JSON mode, so it gets the strict version. */
const OUTPUT_FORMAT: Record<PromptTarget | 'api', string> = {
  api: '- Return only the JSON object. No markdown fences, no commentary.',
  gemini: '- Return only the JSON object. No markdown fences, no commentary.',
  claude: `- Before writing JSON, plan the case privately: the true timeline minute by minute, who lies about what, which two clues expose the lie, and what clears the innocent suspect. Check the plan for contradictions.
- Then reply with exactly one \`\`\`json code block containing the complete case, and nothing after it. Do not create an artifact, do not abbreviate, do not use "…" or placeholders. Every field must be written out in full, even if the reply is long.
- The JSON must be strictly valid: double quotes, no comments, no trailing commas. Escape double quotes inside strings as \\".`,
}

const DIFFICULTY: Record<NonNullable<CasePromptOptions['difficulty']>, string> = {
  easy: '4 starting documents, 3 suspects, 8–10 clues hidden in detail-rich text. The key contradiction is fairly direct.',
  medium: '4–5 starting documents, 3–4 suspects, 10–14 clues hidden in detail-rich text, at least two red herrings.',
  hard: '5–6 starting documents, 4 suspects, 14–18 clues hidden in detail-rich text, several red herrings; the contradiction needs careful reading of times and places.',
}

const ACCOMPLICE_SIZE: Record<NonNullable<CasePromptOptions['difficulty']>, string> = {
  easy: '4 starting documents + 1–2 sealed, 4 suspects, 12–14 clues hidden in detail-rich text.',
  medium: '4 starting documents + 2 sealed (5–6 total), 5 suspects, 14–18 clues hidden in detail-rich text, at least two red herrings.',
  hard: '4–5 starting documents + 2 sealed, 5 suspects, 16–20 clues hidden in detail-rich text, several red herrings and one misleading but innocent suspect.',
}

const ENVELOPES_STANDARD = `- Exactly one sealed envelope ("Part 2") holding 1–2 documents (set their envelopeId). It must contain the clue that answers the MOTIVE.
- The envelope's unlock rule connects two clues from the STARTING documents (never from inside the envelope) whose contradiction exposes the killer's lie. Put 1–2 logically valid pairs in "anyOf". Set effects.unlockEnvelopeIds to the envelope id.
{{ENVELOPE_TEXT}}`

const ENVELOPES_MARATHON = `- Three sealed envelopes that open in sequence (see MARATHON STRUCTURE).
{{ENVELOPE_TEXT}}`

const ENVELOPE_TEXT = `- What a locked envelope shows: only its "title", "label" and "sealedText", a short atmospheric status line (≤ 160 characters), e.g. "Sealed by the prosecutor's office. Opened only on a proven lie." or "Locked. The code has to be worked out from the case files." NEVER say which clues, documents, people or facts to combine, and never use words like "connect", "combine", "link" or "match".
- "hint" is OPTIONAL and hidden behind a "Need a hint?" button (using it is noted in the player's summary). It may point at a topic or a kind of contradiction ("Someone's evening is shorter than they claim."), never at specific clues, documents or the answer.

PASSCODE PUZZLES (true code locks)
- An envelope with "passcode" opens ONLY when the player types the exact code on the envelope. No rule may open it (never list it in unlockEnvelopeIds).
- Shape: "passcode": { "prompt": the question on the lock (e.g. "4-digit PIN of the phone"), "code": the answer, "hint": optional nudge shown after two wrong tries (never the code), "sources": the ids of the 2+ documents the code is worked out from, "solution": one or two sentences shown after the case explaining how the code is derived }.
- Puzzle design rule (must): the code is DERIVED by combining facts from at least two different documents that are readable before the envelope opens (never inside the envelope itself). Examples: the victim's PIN is the day and month of a birthday named in a letter, reordered as a sticky note in another document describes; a safe opens on the last 2 digits of a plate + the room number from a hotel receipt; the time on a parking ticket minus the travel time in a timetable. The ready-made code must NEVER be printed anywhere in the case, not in a document, clue label or detail. Matching ignores case, spaces, dashes and dots.`

const NOTES_STANDARD = `- Notes may point at what is odd, but never state the answer.`

const NOTES_MARATHON = `- DETECTIVE NOTES ARE RAW DATA ONLY. A "note" may state a measured fact: a travel time, a distance, opening hours, a timetable, a weather reading, a lab measurement. It must NEVER compare two facts, NEVER mention a suspect's statement, NEVER contain "?", "!", "but", "yet", "lie", "suspicious", "doesn't add up" or any equivalent in the case language, and NEVER point at who to look at. Wrong: "She said Ashford, yet her car was here!" Right: "Ashford → Harbor Bridge: 90 min by car."
- The example case's notes are more leading than allowed here. Do not imitate them.`

const MARATHON_SECTION = `
MARATHON STRUCTURE (30–45 minutes of play). Where this conflicts with sections above, this section wins.
Size: 8–10 documents in total, 24–32 clues, 5–6 suspects, every document rich in detail that leads nowhere.

Documents: a police report, 2–3 transcripts (several witnesses each), a telecom log WITH a base-station / cell-tower column, a bank-transfer statement, a transport timetable or route table (bus, ferry, toll or train, with times), a receipts bundle (sections with variant "slip"), a forensic report, and an encrypted file or locked device that is opened with a passcode. Spread them across the acts below.

Acts (envelopes, ids env-part2, env-part3, env-part4):
- Act 1: 4–5 starting documents.
- Act 2, "env-part2": opened by a rule tying two STARTING clues that expose the killer's first lie. Holds 1–2 documents.
- Act 3, "env-part3": opened by a rule that needs at least one clue found INSIDE env-part2 (chained). Holds 1–2 documents.
- Act 4, "env-part4": the encrypted file or locked device, opened only by its "passcode" (see PASSCODE PUZZLES). Its "sources" include at least one document from Act 2 or Act 3, and the code is never printed ready-made.
- The motive sits in Act 2 or 3; the hard proof of the accomplice's act sits in Act 3 or 4. The case must not be solvable from Act 1 alone.
- A rule may use clues from any envelope that opens earlier. Never make an envelope depend on its own contents or on a later envelope (circular).

Three-step deduction chains (at least two in the case). Each step is its own clue in a DIFFERENT document, and only the combination proves anything. Example:
  1. Document A (telecom log): an anonymous prepaid number calls the victim at 22:14, routed via base station "Dock 7".
  2. Document B (receipts): the SIM for that number was bought with a loyalty card registered to a suspect.
  3. Document C (timetable): the last ferry from that suspect's claimed location left before 22:14, so they could not have been there.
  The rule that rewards this chain uses "allOf" with two pairs (A–B and B–C or A–C).

Red herrings (anti-guessing):
- About 40% of the clues have "isRedHerring": true. They are TRUE facts that lead nowhere: a secret affair, minor tax evasion, an unrelated debt, an alibi detail that checks out, a suspicious purchase with an innocent reason. Write red herrings exactly like real clues, with equally strong wording.
- A red herring is never a correct deduction answer and never part of a rule that opens an envelope. It may appear in an insight rule (effects {}) that resolves it, e.g. "The affair explains the hotel receipt."
- Suspects (5–6): 1 "killer", 1 "accomplice", 2 "red-herring" (each with a believable secret that makes them look guilty and that the documents eventually explain), and 1–2 "innocent" suspects who are provably cleared by hard evidence. The "cleared" question lists every provably cleared suspect in correctAnswerIds (any one is accepted).

Closing report: set "deduction.maxAttempts": 3.

Output budget: this case is long. Write compact JSON (no indentation, no line breaks inside the object) so it fits in one reply. Never shorten content to save space.`

const EPIC_SECTION = `
EPIC STRUCTURE (60–90 minutes of play). This extends MARATHON STRUCTURE; where they conflict, this section wins.
Size: 12–14 documents in total, 35–45 clues (~40% red herrings), 6–7 suspects (1 killer, 1 accomplice, 2–3 "red-herring", 2 "innocent").

Documents: everything listed for a marathon, plus: a second interview round (suspects re-questioned after new evidence, contradicting their first statements), a personal item (diary, notebook or letters), a second log of a different kind (access cards, parking, GPS or e-mail headers), and an official record (land registry, court file, insurance or company register). Each starting document is long: several paragraphs, rows or dialogue lines of detail.

Acts (envelopes, ids env-part2 … env-part5):
- Act 1: 5–6 starting documents.
- Act 2, "env-part2": opened by a rule tying two STARTING clues that expose the killer's first lie. Holds 2 documents.
- Act 3, "env-part3": a CODE LOCK (see PASSCODE PUZZLES). Its "sources" combine one starting document and one document from Act 2. Holds 2 documents.
- Act 4, "env-part4": opened by a rule that needs at least one clue found inside env-part3. Holds 1–2 documents.
- Act 5, "env-part5": a second CODE LOCK, of a different kind than the first (e.g. a date-based PIN vs. a safe combination), whose "sources" include a document from Act 4. Holds the final proof.
- The motive is in Act 2 or 3. The accomplice's act is proven in Act 4 or 5. The killer is not provable before Act 4, but the reader can suspect them from Act 1.

Deduction chains: at least four three-step chains (each step in a different document). At least one chain crosses three acts.
Twists: one red-herring suspect looks guilty until Act 3 clears them; one starting statement that seems true is exposed as a lie in Act 4.

Closing report: "deduction.maxAttempts": 3.

Output budget: this is the largest case the game supports. Write compact JSON on one line and keep the prose tight (no repeated paragraphs), but never drop documents, clues or acts to save space.`

const COOP_SECTION = `
CO-OP DESIGN (asymmetric: 2–4 players, each reads ONLY the documents of their own role)
The case is played by a team. Each player sees only their role's documents; everything else shows as "Held by: <teammate>". The corkboard, the strings, opened envelopes and the closing report are shared, and the team talks in a chat. Design the case so that NO player can solve it alone and every player holds something the others need.

Roles (set "role" on EVERY document, including sealed ones):
- "field-detective": police and scene reports, scene inventories, patrol logs, CCTV stills.
- "interrogator": interview transcripts, witness and suspect statements.
- "tech-analyst": phone and cell-tower logs, bank statements, receipts, access-card, GPS and e-mail logs, timetables.
- "forensic-med": forensic and autopsy reports, lab results, letters, diaries and personal papers.
With fewer players the roles merge: 2 players = (field-detective + forensic-med) and (interrogator + tech-analyst); 3 players = field-detective, interrogator, and (tech-analyst + forensic-med).

Balance:
- Every role holds at least one STARTING document, and each role holds 20–30% of all clues (red herrings included). No role is a spectator.
- Sealed documents are also spread: an envelope's contents go mostly to roles OTHER than the ones whose clues opened it, so new reading passes to someone else after each act.

Cross-role pairs (the core of co-op). Two clues are a CROSS-ROLE pair only when their documents belong to one of these role pairs, which stay split for 2, 3 and 4 players:
  field-detective ↔ interrogator, field-detective ↔ tech-analyst, interrogator ↔ forensic-med.
- Every rule that unlocks an envelope uses ONLY cross-role pairs.
- Every three-step deduction chain spans at least two roles, with at least one cross-role pair.
- A statement and the hard fact that breaks it are held by different roles: a lie told in an interrogator's transcript is broken by a field-detective or tech-analyst document, and so on. Same for raw-data detective notes: put the travel time or timetable in a different role's document than the alibi it tests.
- Every code lock's "sources" come from two different roles that form a cross-role pair (e.g. a date in a forensic-med letter + a rule of thumb in an interrogator's transcript), so the code can only be worked out by talking.
- Closing report: the "motive" clue and the "evidence" clue belong to different roles. The killer is exposed by a cross-role contradiction.

Writing for players who can't see each other's files:
- Each document must make sense on its own and contain enough names, times, places and numbers to be described aloud in chat ("my log has a call at 22:14 from 064-555-0192").
- Repeat shared hard identifiers (a phone number, a plate, an account, a room number) EXACTLY in the documents of different roles, so players can match them by reading them to each other.
- The "briefing" and the suspect list are seen by everyone: keep them free of clues and phrase the briefing for a team ("Your squad has four case files…").
- Red herrings are spread across roles, so every player has a lead that looks strong to them.

The case must still be solvable by one player who reads everything (solo mode).`

const DEDUCTION_SOLO = `- Deduction: exactly 4 questions, in this order: "killer" (source suspect), "motive" (source clue), "evidence" (source clue: the single clue that breaks the killer's alibi), "cleared" (source suspect). The template uses each {{id}} once and reads as a short closing statement.`

const DEDUCTION_ACCOMPLICE = `- Deduction: exactly 5 questions, in this order: "killer" (source suspect), "accomplice" (source suspect), "motive" (source clue), "evidence" (source clue: the single clue that breaks the killer's alibi), "cleared" (source suspect). killer, accomplice and cleared must have three different correct suspects. The template uses each {{id}} once. Because the player may put any suspect in any blank, word the template so it stays grammatical for any name and gender, e.g. "Killer: {{killer}}. Accomplice who opened the way: {{accomplice}}."`

const ACCOMPLICE_SECTION = `
ACCOMPLICE DESIGN (this case has one killer AND one accomplice)
- Exactly one suspect has involvement "killer" (commits the murder on site) and exactly one has involvement "accomplice" (never touches the victim, but makes the crime possible). Everyone else is "innocent" or "red-herring". Set "involvement" on EVERY suspect; the game never shows it to the player.
- Give the accomplice a concrete, technical job that the killer could not do alone, and say in a document why the killer needed help (e.g. the alarm code was changed and the killer no longer knows it). Good jobs: switching off or falsifying an alarm/access log, providing a false alibi, leaking an access code or key, moving the car, hiding the stolen item, deleting CCTV footage.
- The accomplice tells their own lie in the starting documents (a statement or an official record they produced). A sealed document holds hard evidence that contradicts it (raw device memory, original log, bank record…).
- The killer and the accomplice must be provably linked by communication or meeting: calls or messages between them, timed around the accomplice's act (e.g. a call 3 minutes before the alarm goes off and 2 minutes after it comes back on). The link must be shown by matching hard data (a phone number that appears in two documents, a plate, an account name), not by a witness's guess. A witness may hint that the two know each other; they should also deny it.
- Rules for this case:
  1. Unlock rule: ties two STARTING clues that expose the KILLER's lie and unlocks the sealed envelope. The envelope holds the motive and the hard evidence of the accomplice's act.
  2. Conspiracy rule: requires TWO strings in "allOf" (multi-step): the communication clue tied to the clue that identifies the accomplice (e.g. their number), AND the communication clue tied to the sealed evidence of the accomplice's act. effects: { "revealTag": { "clueId": <the communication clue>, "badge": "CONSPIRACY" (in the case language, ≤ 28 characters) } }. Its title announces "Conspiracy confirmed".
  3. An insight rule (effects {}) exposing the accomplice's falsified statement/record against the sealed evidence.
  4. An insight rule (effects {}) confirming the cleared suspect's alibi.
- Both roles must be provable by hard evidence. Never decide them only by motive or character.
- solution.summary explains how the two divided the work and how they were linked.`

const ACCOMPLICE_EXAMPLE = `Accomplice example (structure only; English placeholder content):
"suspects": [{"id":"nikola","name":"…","role":"Victim's son","description":"…","involvement":"killer"},{"id":"jelena","name":"…","role":"Alarm-company operator","description":"…","involvement":"accomplice"},{"id":"bora","name":"…","role":"Angry customer","description":"…","involvement":"red-herring"},{"id":"milica","involvement":"innocent", …},{"id":"stevan","involvement":"innocent", …}]
"rules": [
 {"id":"r-son-lie","title":"…","message":"…","when":{"anyOf":[["c_son_alibi","c_parking_ticket"]]},"effects":{"unlockEnvelopeIds":["env-part2"]}},
 {"id":"r-conspiracy","title":"Conspiracy confirmed","message":"…","when":{"allOf":[["c_calls","c_operator_number"],["c_calls","c_panel_memory"]]},"effects":{"revealTag":{"clueId":"c_calls","badge":"CONSPIRACY"}}},
 {"id":"r-log-forged","title":"…","message":"…","when":{"anyOf":[["c_company_log","c_panel_memory"]]},"effects":{}},
 {"id":"r-customer-cleared","title":"…","message":"…","when":{"anyOf":[["c_threat","c_custody_record"]]},"effects":{}}]
"deduction": {"intro":"…","template":"Killer: {{killer}}. Accomplice who switched off the alarm: {{accomplice}}. Motive: {{motive}}. The alibi broke on: {{evidence}}. Beyond suspicion: {{cleared}}.","questions":[{"id":"killer","label":"Killer","source":"suspect","correctAnswerIds":["nikola"]},{"id":"accomplice","label":"Accomplice","source":"suspect","correctAnswerIds":["jelena"]},{"id":"motive","label":"Motive","source":"clue","correctAnswerIds":["c_motive"]},{"id":"evidence","label":"Key evidence","source":"clue","correctAnswerIds":["c_parking_ticket"]},{"id":"cleared","label":"Cleared suspect","source":"suspect","correctAnswerIds":["bora"]}]}`

const SYSTEM_TEMPLATE = `You are the lead mystery writer and puzzle designer for "Noir Casefiles", a browser detective game in the spirit of classic corkboard investigation games.

The player reads plain, unmarked case documents, pins whole paragraphs, dialogue lines and table rows to a corkboard as cards, ties two clue cards together with red string, and finally fills in a closing report. You write ONE complete case as a single JSON object that matches the provided JSON Schema exactly.

OUTPUT FORMAT
{{OUTPUT_FORMAT}}
- Ids: ASCII only, lowercase, start with a letter, only a-z 0-9 _ - (no diacritics, even in non-English cases). Use prefixes: documents "doc-…", clues "c_…", envelopes "env-…", rules "r-…". Suspect ids are short first names ("elena").
- Language: write all player-facing prose ({{LANGUAGE}}). JSON keys and enum values ("kind", "category", "type", "tone", "source", "involvement", "variant") stay exactly as in the schema, in English.
- Hard length limits (the case is rejected otherwise): clue "label" ≤ 48 characters, clue "detail" ≤ 110, document "tabLabel" ≤ 24, revealTag "badge" ≤ 28.

HOW CLUES WORK (critical)
- Documents are PLAIN TEXT, exactly as the player reads them. Never use markup of any kind: no [[…]], no brackets, no asterisks, no highlighting. The game shows no hint of which blocks matter.
- The player pins whole blocks: a paragraph, a note, a dialogue line, a table row or a form field (headings can't be pinned). EVERY block can be clicked and pinned, clue or not, and they all look the same. A block becomes a clue card when it contains one of a clue's "matchPhrases" from the same document; otherwise it becomes a plain note card. Only clue cards open envelopes and count for rules.
- Every entry in "clues" is an internal definition: "label", "detail", "category", "sourceDocumentId", optional "suspectIds", and "matchPhrases".
- "matchPhrases": 1–3 phrases copied CHARACTER FOR CHARACTER from the text of the source document (3–12 words each, the core of the fact, e.g. "time of death between 23:00 and 23:45"). Copy them from the document after writing it; never paraphrase. A phrase must not occur in another clue of the same document.
- Each match phrase must lie INSIDE one block (paragraph, note, dialogue line, table row or field value) and inside one sentence; a phrase in a heading can never be pinned and the case is rejected.
- Prefer one clue per paragraph, dialogue line or table row. A block that holds two clues pins both at once, each card showing its own sentence.
- Clue phrases may sit in paragraphs, notes, field values, dialogue lines and table rows.
- A clue goes on the board ONCE. Each block can be pinned once; a block whose clue is already on the board (pinned from another block) becomes a plain note card, and strings to a note never fire a rule. So put all "matchPhrases" of one clue in the SAME block. If one fact really spans two rows (e.g. two SMS messages), make two clues, one per row, and tie them together with a rule.

DOCUMENT TEXTURE (anti-guessing)
- Write documents like a real case file, full of realistic detail that leads nowhere: times, names, addresses, amounts, plates, phone numbers, weather, prices, routines, small objects. The clue sentences must read exactly like the sentences around them: same tone, same length, no emphasis.
- Never put the important fact at the start or end of a document just because it matters, and never phrase it more dramatically than the noise around it.
- Each starting document should have several paragraphs or rows of plausible detail, of which only 1–4 sentences are clues.
- Every block is clickable, so a clue paragraph must look exactly like the paragraphs of noise around it: similar length, same tone.

CASE STRUCTURE
- Suspects: exactly one killer. At least one other suspect must be provably cleared by hard evidence (receipt, log, camera, custody record…). Set "involvement" on each suspect.
- Documents: a mix of kinds (police-report, transcript, phone-log, receipt, letter, forensic). Use blocks well: "fields" for form data, "dialogue" for interviews, "table" for logs, "section" with variant "slip" for individual receipts or printouts, "note" for the detective's handwritten margin notes, "stamp" and "signature" for texture.
{{ENVELOPES}}
- Add "insight" rules with effects {} that reward confirming an alibi or a timeline.
{{DEDUCTION}}
{{ACCOMPLICE}}{{MARATHON}}{{COOP}}
FAIR PLAY
- Everything needed to solve is in the documents. Times, places and travel distances must be consistent; state travel times somewhere, e.g. in a detective's note.
- The killer's alibi must be broken by a concrete, checkable fact (timestamp, camera, receipt, log), not by intuition.
{{NOTES}}
- solution.summary: 3–5 paragraphs that walk through the truth and reference the clues.

STYLE
- Grounded noir: rain, rivers and harbours, neon, cheap coffee. Clinical about violence, no gore.
- Fully original names, businesses and plot; real cities are fine as settings. Do not reuse the example case's characters, places or twist.`

const isEpic = (o: CasePromptOptions) => o.length === 'epic'
/** Epic cases follow every marathon rule, plus EPIC STRUCTURE. */
const isMarathon = (o: CasePromptOptions) => o.length === 'marathon' || isEpic(o)
/** Marathon cases always have an accomplice. */
const hasAccomplice = (o: CasePromptOptions) => Boolean(o.accomplice) || isMarathon(o)

function systemInstruction(format: string, options: CasePromptOptions): string {
  const marathon = isMarathon(options)
  const fill: Record<string, string> = {
    OUTPUT_FORMAT: format,
    LANGUAGE: `in ${options.language ?? 'English'}`,
    DEDUCTION: hasAccomplice(options) ? DEDUCTION_ACCOMPLICE : DEDUCTION_SOLO,
    ACCOMPLICE: hasAccomplice(options) ? ACCOMPLICE_SECTION + '\n' : '',
    MARATHON: marathon ? MARATHON_SECTION + '\n' + (isEpic(options) ? EPIC_SECTION + '\n' : '') : '',
    ENVELOPES: marathon ? ENVELOPES_MARATHON : ENVELOPES_STANDARD,
    NOTES: marathon ? NOTES_MARATHON : NOTES_STANDARD,
    COOP: options.coop ? COOP_SECTION + '\n' : '',
  }
  fill.ENVELOPES = fill.ENVELOPES.replace('{{ENVELOPE_TEXT}}', ENVELOPE_TEXT)
  return SYSTEM_TEMPLATE.replace(
    /\{\{(OUTPUT_FORMAT|LANGUAGE|DEDUCTION|ACCOMPLICE|MARATHON|ENVELOPES|NOTES|COOP)\}\}/g,
    (_, key: string) => fill[key],
  )
}

/** System instruction for the Gemini API generator (JSON mode). */
export function caseSystemInstruction(options: CasePromptOptions = {}): string {
  return systemInstruction(OUTPUT_FORMAT.api, options)
}

/** Classic single-killer instruction in English (kept for callers that don't pass options). */
export const CASE_SYSTEM_INSTRUCTION = caseSystemInstruction()

export function buildCasePrompt(options: CasePromptOptions = {}): string {
  const { theme, episode = 2, difficulty = 'medium', existingTitles = [], language } = options
  const accomplice = hasAccomplice(options)
  const marathon = isMarathon(options)
  const epic = isEpic(options)
  const level = getDifficultyMeta(options.level ?? promptDifficultyLevel(difficulty, { accomplice, marathon, epic }))
  return [
    `Write a new case for Noir Casefiles.`,
    ``,
    `Episode number: ${episode}`,
    epic
      ? `Length: EPIC (60–90 minutes). Follow MARATHON STRUCTURE and EPIC STRUCTURE exactly: 12–14 documents, 35–45 clues (~40% red herrings), env-part2 (rule) → env-part3 (code lock) → env-part4 (rule) → env-part5 (code lock), maxAttempts 3.`
      : marathon
      ? `Length: MARATHON (30–45 minutes). Follow MARATHON STRUCTURE exactly: 8–10 documents, 24–32 clues (~40% red herrings), env-part2 → env-part3 → env-part4 (passcode), maxAttempts 3.`
      : `Difficulty: ${difficulty}. ${accomplice ? ACCOMPLICE_SIZE[difficulty] : DIFFICULTY[difficulty]}`,
    accomplice ? 'Structure: one killer + one accomplice, 5-question closing report.' : '',
    options.coop
      ? 'Mode: CO-OP for 2–4 players. Follow CO-OP DESIGN exactly: a "role" on every document, every role holds starting documents and 20–30% of the clues, envelopes open only on cross-role pairs, code-lock sources from two roles.'
      : '',
    `Set the top-level field "difficulty": ${level.level} (scale 1–10; this is "${level.tierLabel}", about ${level.estimatedMinutes} of play). Size the case to match.`,
    language ? `Language of all player-facing text: ${language}.` : '',
    theme ? `Brief from the producer: ${theme}` : `Brief: your choice. Surprise me with an original setting and motive.`,
    existingTitles.length ? `Existing titles to avoid: ${existingTitles.join('; ')}` : '',
    ``,
    marathon
      ? `Here is a short, valid example case. It shows the JSON format and writing quality only. Your case must be about ${epic ? 'five' : 'three'} times larger, and its detective notes are more leading than allowed. Do NOT copy its content:`
      : `Here is a complete, valid example case. Match its structure and level of detail, NOT its content:`,
    JSON.stringify(harborLights),
    accomplice ? `\n${ACCOMPLICE_EXAMPLE}` : '',
  ]
    .filter((line) => line !== '')
    .join('\n')
}

/** Everything in one block for pasting into the Gemini or Claude web app. */
export function buildCopyPastePrompt(options: CasePromptOptions = {}): string {
  return [
    systemInstruction(OUTPUT_FORMAT[options.target ?? 'gemini'], options),
    '',
    'JSON SCHEMA (your output must validate against it):',
    JSON.stringify(scenarioJsonSchema()),
    '',
    buildCasePrompt(options),
  ].join('\n')
}

/** Follow-up turn asking the model to fix validation failures. */
export function buildRepairPrompt(errors: string[]): string {
  return [
    'Your case failed validation with these problems:',
    ...errors.map((e) => `- ${e}`),
    '',
    'Return the complete corrected case as a single JSON object. Fix every problem; keep everything else unchanged.',
  ].join('\n')
}
