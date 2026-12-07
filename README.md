# Noir Casefiles

A data-driven detective deduction game: read case documents, pin clues to a
corkboard, tie them together with red string, unseal new evidence, and file
the closing report.

Stack: React 19 · Vite · TypeScript · Tailwind CSS v4 · Zustand (persisted) · Lucide.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173/`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check, then production build to `dist/` |
| `npm run typecheck` | `tsc` only |
| `npm run lint` | Oxlint |
| `npm run preview` | Serve the production build |

Progress is saved in `localStorage` under `noir-casefiles`. Use the reset
button in the top bar to start a case over.

## Project structure

```
scripts/             case:generate, case:validate, case:schema (run with tsx)
schema/              Generated JSON Schema + copy-paste Gemini prompt
src/
  types/
    scenario.ts        Authoring schema: Scenario, DocumentItem, ClueNode, ConnectionRule, DeductionQuestion…
    game.ts            Runtime/persisted state: BoardCard, Connection, CaseProgress, Viewport…
  engine/              Pure, UI-free game logic
    richText.ts        Plain document text: sentence splitting and clue phrase matching
    rules.ts           Connection-rule evaluation (string pairs → unlocks)
    deduction.ts       Template parsing + answer validation
    layout.ts          Card placement, pan/zoom maths, string Bézier paths
    scenario.ts        Indexed lookups (clue/document/suspect by id)
    validateScenario.ts  Dev-time check for broken references in case data
  data/scenarios/
    harborLights.ts    Episode 1 (5 documents, 8 clues, 1 sealed envelope, 4-part deduction)
    generated/*.json   Project-file cases (auto-loaded)
    index.ts           Built-in list + file loader
  schema/
    scenarioSchema.ts  Zod schema + JSON Schema export
    parseScenario.ts   Validate untrusted case JSON (shape + playability)
    geminiPrompt.ts    Case-writing prompt for Gemini
  db/
    caseDb.ts          IndexedDB store for imported cases
  store/
    gameStore.ts       Zustand store + persist middleware (case library, per-case progress)
    hooks.ts           useScenario, useProgress, useAvailableDocuments…
  components/
    layout/            TopBar, Toasts, BriefingModal
    desk/              DeskView (folder tabs), DocumentPaper, DocumentBlocks, ClueMark, EnvelopeView, EnvelopeRevealModal
    board/             EvidenceBoard (pan/zoom), ClueCard (drag), StringLayer (SVG strings), BoardControls
    deduction/         DeductionModal (fill-in-the-blanks), CaseClosed
    library/           CaseLibraryModal (play, import, export, Gemini prompt)
    shared/            Modal, icon/colour metadata
```

## Making new cases with Gemini

There are two ways. Both run every case through the same checks before it can be played.

### A. Gemini web app (free, no API key)

1. In the game, open **Case library → Write with Gemini**. Optionally describe the case you want, then press **Copy prompt** (or download it as `.md`).
2. Paste the prompt into Gemini. A Pro / thinking model gives the best results.
3. Copy Gemini's reply into **Import case** (Markdown fences and extra chatter are fine). The game shows any problems; paste them back to Gemini and ask for a fix.
4. Press **Add & play**. Imported cases are stored in the browser (IndexedDB) and can be exported or deleted from the library.

### B. Command line (Gemini API, repairs itself)

```bash
cp .env.example .env          # then add GEMINI_API_KEY (https://aistudio.google.com/apikey)
npm run case:generate -- --theme "1950s jazz club in New Orleans, poison" --difficulty hard
```

The script asks Gemini for a case and checks it. If the case fails, it sends the error list back to Gemini, for up to 3 repair rounds. It saves the result to `src/data/scenarios/generated/<id>.json`, which the game loads automatically as a **Project file** case. Options: `--episode`, `--model` (or `GEMINI_MODEL`, default `gemini-3.8-flash`), `--attempts`, and `--strict-schema` (also enforces the JSON Schema through Gemini's structured output).

| Command | What it does |
| --- | --- |
| `npm run case:generate -- …` | Generate a case with the Gemini API |
| `npm run case:validate [files…]` | Check case JSON files (defaults to `generated/`) |
| `npm run case:schema [-- --language …]` | Write `schema/scenario.schema.json` and the Gemini/Claude prompts (classic + accomplice) |

### Where cases live

| Origin | Location | Notes |
| --- | --- | --- |
| Built-in | `src/data/scenarios/*.ts` | Listed in `BUILTIN_SCENARIOS` |
| Project file | `src/data/scenarios/generated/*.json` | Bundled automatically; commit them to share |
| Imported | Browser IndexedDB (`noir-casefiles-db`) | Added through the in-game library |

Player progress for every case is kept in `localStorage` (`noir-casefiles`), keyed by case id.

**Imported cases exist only in that one browser.** To make a case available on every computer, save it into the project:

1. Run `npm run dev` and open the game.
2. Do one of the following:
   - In **Case library → Import case**, press **Save to project**.
   - Press the folder icon on an imported case card.
3. The case is written to `src/data/scenarios/generated/<id>.json` and the page reloads. Your progress is kept.
4. Commit and push; Vercel deploys it for everyone.

Saving to the project only works on the local dev server (`scripts/vite-plugin-case-files.ts`):
- it is not part of `vite build`, so the deployed site cannot write files;
- it accepts requests only from your own computer;
- it validates the case;
- it asks before replacing an existing file.

### What makes a case valid

`src/schema/parseScenario.ts` is the single entry point for case data that hasn't been checked yet:

1. **Shape**: the Zod schema (`src/schema/scenarioSchema.ts`), which mirrors `src/types/scenario.ts`. If the two drift apart, the build fails.
2. **References and playability**: `src/engine/validateScenario.ts`. Ids must be unique, documents must be plain text, and every clue's `matchPhrases` must appear in its source document. It also simulates a playthrough from the starting documents to confirm that every clue can be found, every envelope can be opened, and every deduction answer can be reached.

Authoring conventions:

- **Whole blocks, matched clues**: documents are plain text with no markup, and nothing is highlighted. Every paragraph, note, dialogue line, table row and form field is clicked as a whole (no free text selection; headings can't be pinned). Each clue lists `matchPhrases`: 1–3 phrases copied exactly from its `sourceDocumentId`. A block that contains a phrase (or at least 60% of it, ignoring case, accents and punctuation) becomes that clue's card; a block holding two clues makes both cards, each showing its own sentence; any other block becomes a `note_…` card. Cards carry a `blockKey` (`<documentId>:<block path>`), so a pinned block shows a **Pinned** badge and can't be pinned again. Rules and the report use only clue cards; on the board every card looks the same. The validator rejects a clue whose phrase sits in no pinnable block.
  - Older cases with inline `[[clueId|phrase]]` markup are converted when loaded: the markup is removed and each phrase is added to that clue's `matchPhrases`.
  - The validator warns when two clues share one sentence (one click pins one clue).
- **Sealed documents**: set `envelopeId`. The document unlocks when a rule with `effects.unlockEnvelopeIds` fires, and that rule must use clues found before the envelope opens.
- **Rules**: every `when.allOf` pair must be tied with string; for `when.anyOf`, at least one pair. A rule with no effects shows an "insight" toast.
- **Deduction**: `{{questionId}}` blanks in `template`. `source: 'suspect'` lists every suspect; `source: 'clue'` lists only the clues the player has pinned.

### Accomplice cases (killer + accomplice)

All of this is optional. Cases without these fields play exactly as before.

- `suspects[].involvement`: `"killer" | "accomplice" | "innocent" | "red-herring"`. Validation metadata only; the player never sees it.
- An optional `"accomplice"` question (`source: "suspect"`) turns the closing report into 5 blanks. The validator rejects cases where `killer`, `accomplice` and `cleared` share a correct answer, and cases where `involvement` contradicts the answers.
- `rules[].effects.revealTag: { clueId, badge }` stamps a badge (e.g. "CONSPIRACY") on that clue card when the rule fires, and shows a conspiracy notification. Use `when.allOf` with two pairs for a multi-step conspiracy rule.
- In the closing report, a suspect chosen for one role is locked in the other role dropdowns. When a case has an accomplice, the Case Closed screen shows culprit badges, labelled with the case's own question labels.
- To generate one: tick **Accomplice** (and set a language) in **Case library → Write with AI**, use `schema/*-prompt-accomplice.md`, or run `npm run case:generate -- --accomplice --language "Serbian (Latin script)"`.

### Marathon cases (30–45 minutes)

These fields are optional too. Older cases are unaffected.

- **Passcode envelopes**: `envelopes[].passcode: { prompt, code, hint?, sources?, solution? }`, or the flat form `"passcode": "8103", "passcodePrompt": "…"`. The code field sits on the locked envelope. Only the exact code opens it; no rule can. Matching ignores case, diacritics, spaces and `- _ . / :`, so `" 81-03 "` matches `8103`. A wrong code shakes the field; the hint can be revealed after 2 wrong tries. `sources` lists the 2+ documents the code is worked out from; `solution` explains it on the Case Closed screen. The validator rejects a code printed ready-made anywhere outside its envelope or in a clue, fewer than 2 sources, and a rule that opens a passcode envelope.
- **Envelope text**: a locked envelope shows its title, label and `sealedText` (a short atmospheric line, ≤ 160 characters). `hint` is optional and hidden behind **Need a hint?**; hints used are counted on the Case Closed screen. The validator warns when the text tells the player what to combine.
- **Chained acts**: a rule may use clues from an earlier envelope (Act 2 clues open Act 3, and so on). The validator plays the case act by act and prints the order (`npm run case:validate`). It rejects only dead ends: circular rules, and an envelope sealed inside one that never opens.
- **Red herrings**: `clues[].isRedHerring: true`. Hidden during play. The Case Closed screen lists them under *Red herrings · you chased X of Y*, next to *Leads that cracked it*. The validator rejects a red herring used as a deduction answer and warns if one is used in an envelope rule.
- **Anti-guessing report**: `deduction.maxAttempts` (1–10, default unlimited).
  - A wrong report says how many answers are correct, not which ones.
  - After a wrong report the form locks for 15 s, 30 s, 60 s, then 2 min. The lock survives a page reload.
  - When the attempts run out the case goes cold: the player can reveal the solution (stamped *Unsolved*) or replay.
- **Board tools**: a search bar matches card titles, details, people and your own notes, ignoring case and diacritics. Category chips filter by type. Cards that don't match are dimmed, not hidden, so strings stay readable. Hover a card and click the note icon to add a sticky note (≤80 characters, saved with your progress).
- **Generating one**: choose **Marathon (30–45 min)** in **Case library → Write with AI**, use `schema/claude-prompt-marathon.md` / `schema/gemini-prompt-marathon.md`, or run `npm run case:generate -- --marathon --language "Serbian (Latin script)"`. A marathon case is 8–10 documents and 24–32 clues of JSON. The CLI raises `maxOutputTokens` to 65,536 for this; use a model that supports that much output.

### Epic cases (60–90 minutes)

All marathon rules, plus: 12–14 documents, 35–45 clues, 6–7 suspects, four sealed acts (`env-part2` rule → `env-part3` code lock → `env-part4` rule → `env-part5` second code lock), a second interview round, and at least four three-step deduction chains. Difficulty 10 ("Epski slučaj").

- **Generating one**: **Epic (60–90 min)** is the default in **Case library → Write with AI**. Or use `schema/gemini-prompt-epic.md` / `schema/claude-prompt-epic.md`, or run `npm run case:generate -- --epic --language "Serbian (Latin script)"`.
- The reply is close to the model's output limit (65,536 tokens). If it comes back cut off, ask the model to "continue exactly where you stopped", or generate again.

### Co-op cases

Any case can be played in a co-op room, but a case written for co-op makes the team talk. The co-op prompt adds these rules to the case length you pick:

- Every document gets a `"role"`, and every role holds starting documents and 20–30% of the clues.
- Envelopes open only on strings between two players' files: Field Detective ↔ Interrogator, Field Detective ↔ Analyst, or Interrogator ↔ Medical Examiner. These pairs stay split with 2, 3 or 4 players.
- Code locks are worked out from two roles' files, and the motive and the key evidence sit with different roles.
- Shared identifiers (phone numbers, plates, accounts) are repeated exactly across roles, so players can match them in chat.

The case still plays solo. To generate one, tick **Co-op** in **Case library → Write with AI** (works with any length), use `schema/gemini-prompt-coop.md` / `schema/claude-prompt-coop.md` (marathon length), or run `npm run case:generate -- --marathon --coop`.

### Difficulty scale (1–10)

`difficulty` is an optional top-level integer from 1 to 10. Anything outside that range, or a non-integer, is rejected.

| Level | Tier | Play time | Colour |
| --- | --- | --- | --- |
| 1–2 | Početni (Uvod) | 5–10 min | emerald |
| 3–4 | Lak | 10–15 min | sky |
| 5–6 | Srednji | 15–25 min | amber |
| 7–8 | Težak | 25–35 min | orange |
| 9–10 | Ekstremni maraton | 35–50 min | rose |

- **Older cases** without the field get an estimated level, shown with a `*`:
  - 9 for 3+ envelopes and 20+ clues;
  - 6 with an accomplice question or a passcode;
  - 3 otherwise.

  See `src/engine/difficulty.ts` (`getDifficultyMeta`, `resolveDifficulty`, `inferDifficulty`).
- The validator warns when a declared level is 4 or more away from what the case's structure suggests.
- The **Case library** shows a 10-segment meter with the tier and play time on each case. It has filter chips (Svi / Laki / Srednji / Teški / Ekstremni) and a *Po epizodi / Po težini* sort. The top bar and briefing show the active case's level.
- **Generated cases** get a target level:
  - easy 3, medium 5, hard 7, one higher with an accomplice, marathon 9;
  - override it with `npm run case:generate -- --level 8`.

## Online case library (optional)

The separate project `noir-casefiles-backend` stores cases on a server, so every
computer and phone sees the same library. To connect the game, set
`API_URL` (or `VITE_API_URL`) to the server's address: in `.env` for `npm run dev`
(`http://localhost:8787`), or in the Vercel project's Environment Variables
(then redeploy). The server's `CORS_ORIGINS` must include the game's address.

- Online cases show an **Online** badge. A copy stays on the device, so they
  still open when the server can't be reached.
- **Import case** saves to the server when the player is logged in: the case
  appears in every player's library. Logged out, it stays on that device only.
- Only the player who uploaded a case can replace or delete it. A deleted case
  disappears for everyone. Cases kept on this device get an upload button.
- The admin key (the server's `ADMIN_TOKEN`) is optional. Entered once per
  device and kept only in that browser, it can replace or delete any online
  case.
- **Accounts:** with a server, the game opens on a Log in / Create account
  screen (email + password). Progress is saved to the account, so a case
  continues on any device; when two devices disagree, the newer change wins.
  Logging out removes this device's copy of the progress.
- **Stopwatch:** every case has a clock in the top bar. It counts only while
  the case is open in a visible tab, pauses after 5 minutes without input and
  stops on the solve. The final time appears on the Case Closed screen and in the
  library, and travels with the progress.
- **Leaderboard:** the Case Closed screen shows the case's fastest detectives
  (top 10 plus your own place), ranked by each player's first solve.
- Without `API_URL`, the game works as before. The address is built into the
  game when it is built, so redeploy after changing it.

## Co-op (2–4 players)

With the case server connected, **Play together** in the top bar (Users icon)
opens a room for the case on your desk. Others join with the room code
(`GH-4821`) or the invite link (`…/?room=GH-4821`). Every player needs an
account. Solo play is unchanged.

- **Roles.** When the host starts, roles are dealt in join order:

  | Players | Roles |
  | --- | --- |
  | 4 | one each: Field Detective, Interrogator, Digital Forensics Analyst, Medical Examiner |
  | 3 | Field Detective · Interrogator · Analyst + Medical Examiner |
  | 2 | Field Detective + Medical Examiner · Interrogator + Analyst |

- **Who holds which file.** A document goes to a role by its kind:
  - police report → Field Detective
  - transcript → Interrogator
  - phone log and receipt → Analyst
  - forensic report and letter → Medical Examiner

  A document's optional `"role"` field overrides this. A role with no starting
  file takes one from the role holding the most. Files held by someone else show
  a lock and "Held by: name (role)".
- **Shared board.** Pins, card moves, strings, unlocked envelopes, hints and the
  closing report are the same for everyone. The board updates about once a second
  and shows a toast when a teammate pins or ties something. Rules, code locks and
  pins are checked on the server: a player can pin only blocks of files they hold,
  and the server decides clue or note (the browser gets no clue list).
- **Chat.** The speech-bubble button in the bottom-left corner opens the room's
  chat, in the lobby and during the case. A teammate's message shows a toast and
  an unread count while the chat is closed. Enter sends; Shift+Enter starts a
  new line.
- **Closing report.** Everyone edits one report. It is filed when every player
  who is online has pressed **Sign off report**. Changing any answer clears all
  signatures. Wrong reports, the review lock and the attempt limit work as in
  solo play.
- **What a player's browser receives.** Only their own unsealed files. It gets
  no clue list, answers, codes, unfired rules or suspect roles until the case
  ends, then the full case for the solution page. Note: the case library still
  downloads complete server cases for solo play, so a player who digs through
  the browser's storage could read them there.
- Reloading the page returns you to your room. **Step out** in the room panel,
  or picking a solo case, leaves on this device; the room code brings you back.
  Rooms are deleted 48 hours after their last change.

## AI partner

With a server, the cigarette button in the bottom-left corner opens a chat with
a hard-boiled senior partner (Gemini, through the backend, which holds the key).
Accuse someone and they push back: which document, which contradiction, what
about the alibi? When your reasoning links two cards on the board, the partner
ties the red string for you, and rules fire as if you had tied it yourself.

The partner sees only your open files, your board and its strings, never sealed
envelopes, codes or the solution, so it can't spoil the case. The conversation
is kept per case on this device; the eraser starts it over.

## Controls

- Click any paragraph, note, dialogue line, table row or form field to pin it
  whole. A pinned block shows a **Pinned** badge and can't be pinned again.
- Click a card, then another card, to tie a red string (the rules are checked at
  once). Click the first card again, click the background or press `Esc` to
  cancel. Moving a card 5 px or more drags it instead.
- Drag a card to move it. Drag the background to pan. Use the scroll wheel or a
  pinch to zoom; a two-finger trackpad scroll pans.
- Click a string to select it, then press **Cut string** or `Delete`.
- Hover a card and click × to return it to the desk (its strings are removed).
