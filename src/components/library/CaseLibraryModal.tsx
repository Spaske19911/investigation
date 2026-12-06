import {
  ArrowDownWideNarrow,
  Check,
  ClipboardCopy,
  CloudUpload,
  Download,
  FileUp,
  FolderInput,
  FolderOpen,
  Globe,
  KeyRound,
  Play,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  DIFFICULTY_FILTERS,
  matchesDifficultyFilter,
  promptDifficultyLevel,
  resolveDifficulty,
  type DifficultyFilter,
} from '../../engine/difficulty'
import { CAN_SAVE_TO_PROJECT } from '../../db/projectFiles'
import { HAS_SERVER, getAdminToken, setAdminToken } from '../../db/serverApi'
import { buildCopyPastePrompt, type CasePromptOptions, type PromptTarget } from '../../schema/geminiPrompt'
import { formatDuration } from '../../engine/time'
import { useCaseElapsed } from '../../hooks/useCaseTimer'
import { parseScenario, type ParseResult } from '../../schema/parseScenario'
import { useAuthStore } from '../../store/authStore'
import { useGameStore } from '../../store/gameStore'
import type { SaveToProjectOptions } from '../../store/gameStore'
import type { CaseOrigin, LibraryEntry } from '../../types/game'
import type { Scenario } from '../../types/scenario'
import { DifficultyMeter } from '../shared/DifficultyMeter'
import { Modal } from '../shared/Modal'

function downloadFile(name: string, content: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Clipboard API with a legacy fallback (blocked permissions, unfocused tab, http). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

type SaveState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'saved'; path: string } | { kind: 'error'; message: string }

/** Writes a case into the project folder (dev server only), asking before it replaces a file. */
function useSaveToProject() {
  const saveCaseToProject = useGameStore((s) => s.saveCaseToProject)
  const [state, setState] = useState<SaveState>({ kind: 'idle' })
  const save = async (scenario: Scenario, options?: SaveToProjectOptions) => {
    setState({ kind: 'busy' })
    let result = await saveCaseToProject(scenario, false, options)
    if (!result.ok && result.exists) {
      if (!window.confirm(`${result.error}\nReplace it? Progress on that case will be reset.`)) return setState({ kind: 'idle' })
      result = await saveCaseToProject(scenario, true, options)
    }
    setState(result.ok ? { kind: 'saved', path: result.path } : { kind: 'error', message: [result.error, ...(result.details ?? [])].join(' ') })
  }
  return { state, save }
}

function SaveStatus({ state }: { state: SaveState }) {
  if (state.kind === 'saved')
    return (
      <p className="mt-2 text-xs text-emerald-900">
        Saved to <code className="font-mono">{state.path}</code>. Reloading… Commit and push it to put it online.
      </p>
    )
  if (state.kind === 'error') return <p className="mt-2 text-xs text-red-800">{state.message}</p>
  return null
}

type OnlineState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'saved' } | { kind: 'error'; message: string; needsKey?: boolean }

/** Saves a case to the case server, asking before it replaces one. */
function useSaveOnline() {
  const saveCaseToServer = useGameStore((s) => s.saveCaseToServer)
  const [state, setState] = useState<OnlineState>({ kind: 'idle' })
  const save = async (scenario: Scenario, options?: { play?: boolean }): Promise<boolean> => {
    setState({ kind: 'busy' })
    let result = await saveCaseToServer(scenario, false, options)
    if (!result.ok && result.exists) {
      if (!window.confirm(`${result.error}\nReplace it for everyone? Progress on that case will be reset.`)) {
        setState({ kind: 'idle' })
        return false
      }
      result = await saveCaseToServer(scenario, true, options)
    }
    if (!result.ok && result.unauthorized) setAdminToken('')
    setState(
      result.ok
        ? { kind: 'saved' }
        : { kind: 'error', message: [result.error, ...(result.details ?? [])].join(' '), needsKey: result.unauthorized },
    )
    return result.ok
  }
  return { state, save }
}

function OnlineStatus({ state }: { state: OnlineState }) {
  if (state.kind === 'saved') return <p className="mt-2 text-xs text-emerald-900">Saved online: the case is now in every player's library.</p>
  if (state.kind === 'error') return <p className="mt-2 text-xs text-red-800">{state.message}</p>
  return null
}

/** Optional admin key: lets this device replace or delete any online case. It stays in this browser only. */
function AdminKeyField({ hasKey, onChange }: { hasKey: boolean; onChange: () => void }) {
  const [changing, setChanging] = useState(false)
  const [value, setValue] = useState('')
  const setEditing = setChanging
  if (hasKey && !changing)
    return (
      <p className="flex items-center gap-1.5 text-xs text-ink-soft">
        <KeyRound className="size-3.5" /> Admin key saved on this device ·{' '}
        <button type="button" className="underline underline-offset-2 hover:text-ink" onClick={() => setEditing(true)}>
          change
        </button>
      </p>
    )
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!value.trim()) return
        setAdminToken(value)
        setValue('')
        setEditing(false)
        onChange()
      }}
    >
      <KeyRound className="size-3.5 text-ink-soft" />
      <input
        type="password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Admin key (optional)"
        autoComplete="off"
        aria-label="Admin key"
        className="w-52 rounded-sm border border-ink/30 bg-white/60 px-2 py-1 text-xs text-ink focus:border-ink focus:outline-none"
      />
      <button type="submit" className="rounded border border-ink/30 px-2.5 py-1 text-xs text-ink hover:bg-black/5">
        Save key
      </button>
    </form>
  )
}

const ORIGIN_LABEL: Record<CaseOrigin, string> = {
  builtin: 'Built-in',
  file: 'Project file',
  server: 'Online',
  imported: HAS_SERVER ? 'This device' : 'Imported',
}

export function CaseLibraryModal() {
  const open = useGameStore((s) => s.libraryOpen)
  const setOpen = useGameStore((s) => s.setLibraryOpen)
  const library = useGameStore((s) => s.library)
  const [panel, setPanel] = useState<'none' | 'import' | 'prompt'>('none')
  const [filter, setFilter] = useState<DifficultyFilter>('all')
  const [sortBy, setSortBy] = useState<'episode' | 'difficulty'>('episode')

  const entries = useMemo(
    () =>
      Object.values(library).sort(
        (a, b) => a.scenario.episode - b.scenario.episode || a.scenario.title.localeCompare(b.scenario.title),
      ),
    [library],
  )

  const shown = useMemo(() => {
    const rated = entries.map((entry) => ({ entry, level: resolveDifficulty(entry.scenario) }))
    const visible = rated.filter((r) => matchesDifficultyFilter(r.level, filter))
    // entries are already in episode order, and sort is stable
    return sortBy === 'difficulty' ? visible.sort((a, b) => a.level - b.level) : visible
  }, [entries, filter, sortBy])

  const countFor = (f: DifficultyFilter) => entries.filter((e) => matchesDifficultyFilter(resolveDifficulty(e.scenario), f)).length

  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Case library" width="max-w-4xl">
      <div className="paper paper-cream rounded-sm px-5 py-7 sm:py-9 sm:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink/60 pb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-ink-soft uppercase">
              <FolderOpen className="size-3.5" /> Records room
            </div>
            <h2 className="mt-2 font-typewriter text-3xl text-ink">Case Library</h2>
          </div>
          <div className="mr-8 flex gap-2">
            <PanelButton active={panel === 'prompt'} onClick={() => setPanel(panel === 'prompt' ? 'none' : 'prompt')}>
              <Sparkles className="size-4" /> Write with AI
            </PanelButton>
            <PanelButton active={panel === 'import'} onClick={() => setPanel(panel === 'import' ? 'none' : 'import')}>
              <FileUp className="size-4" /> Import case
            </PanelButton>
          </div>
        </header>

        {panel === 'prompt' && <PromptPanel existingTitles={entries.map((e) => e.scenario.title)} onNext={() => setPanel('import')} />}
        {panel === 'import' && <ImportPanel onDone={() => setPanel('none')} />}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtriraj po težini">
            {DIFFICULTY_FILTERS.map((f) => {
              const on = filter === f.id
              const n = countFor(f.id)
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    on ? 'bg-ink text-paper' : 'border border-ink/25 text-ink hover:bg-black/5'
                  } ${n === 0 && !on ? 'opacity-45' : ''}`}
                >
                  {f.label} <span className="tabular-nums opacity-60">{n}</span>
                </button>
              )
            })}
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-ink-soft">
            <ArrowDownWideNarrow className="size-3.5" />
            <div className="flex overflow-hidden rounded-sm border border-ink/30" role="group" aria-label="Sortiranje">
              {(
                [
                  ['episode', 'Po epizodi'],
                  ['difficulty', 'Po težini'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={sortBy === id}
                  onClick={() => setSortBy(id)}
                  className={`px-2.5 py-1 ${sortBy === id ? 'bg-ink text-paper' : 'bg-white/50 text-ink hover:bg-black/5'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="mt-6 rounded-sm border border-dashed border-ink/30 px-4 py-8 text-center text-sm text-ink-soft">
            Nema slučajeva u ovoj kategoriji.{' '}
            <button type="button" onClick={() => setFilter('all')} className="font-semibold text-ink underline underline-offset-2">
              Prikaži sve
            </button>
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {shown.map(({ entry, level }) => (
              <CaseRow key={entry.scenario.id} entry={entry} level={level} />
            ))}
          </ul>
        )}
        {shown.some(({ entry }) => entry.scenario.difficulty === undefined) && (
          <p className="mt-3 text-[11px] text-ink-soft">* Slučaj nema zadatu težinu; procenjena je iz broja koverti, tragova i saučesnika.</p>
        )}
      </div>
    </Modal>
  )
}

function PanelButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded px-3.5 py-2 text-sm font-medium transition ${
        active ? 'bg-ink text-paper' : 'border border-ink/30 text-ink hover:bg-black/5'
      }`}
    >
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */

function CaseRow({ entry, level }: { entry: LibraryEntry; level: number }) {
  const { scenario, origin } = entry
  const activeId = useGameStore((s) => s.activeScenarioId)
  const progress = useGameStore((s) => s.progress[scenario.id])
  const playCase = useGameStore((s) => s.playCase)
  const deleteCase = useGameStore((s) => s.deleteCase)
  const isActive = activeId === scenario.id
  const live = useCaseElapsed() // the open case's clock, including the running seconds
  const elapsed = isActive ? live.ms : (progress?.elapsedMs ?? 0)
  const project = useSaveToProject()
  const online = useSaveOnline()
  const user = useAuthStore((s) => s.user)
  const canUpload = HAS_SERVER && Boolean(user || getAdminToken())
  // Online cases: the player who uploaded it, or the admin key, may delete it.
  const canDeleteOnline = HAS_SERVER && (Boolean(getAdminToken()) || (Boolean(entry.ownerId) && entry.ownerId === user?.id))

  const status = progress?.solved
    ? `Solved${progress.solvedMs != null ? ` · ${formatDuration(progress.solvedMs)}` : ''}`
    : progress && progress.extractionOrder.length > 0
      ? `${progress.extractionOrder.length} card${progress.extractionOrder.length === 1 ? '' : 's'}${elapsed ? ` · ${formatDuration(elapsed)}` : ''}`
      : elapsed
        ? `In progress · ${formatDuration(elapsed)}`
        : 'Not started'

  const exportJson = () => downloadFile(`${scenario.id}.json`, JSON.stringify(scenario, null, 2), 'application/json')

  return (
    <li className={`flex flex-col rounded-sm border bg-white/35 p-4 ${isActive ? 'border-red-800/70 ring-1 ring-red-800/40' : 'border-ink/20'}`}>
      <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] text-ink-soft uppercase">
        Episode {scenario.episode}
        <span className="flex items-center gap-1 rounded-sm bg-ink/10 px-1.5 py-px tracking-wider">
          {origin === 'server' && <Globe className="size-3" />}
          {ORIGIN_LABEL[origin]}
        </span>
        <span className={`ml-auto ${progress?.solved ? 'text-emerald-800' : ''}`}>{status}</span>
      </div>
      <h3 className="mt-1.5 font-typewriter text-xl leading-tight text-ink">{scenario.title}</h3>
      <p className="mt-1 flex-1 text-sm leading-snug text-ink-soft">{scenario.tagline}</p>
      <DifficultyMeter level={level} inferred={scenario.difficulty === undefined} className="mt-2.5" />
      <p className="mt-1.5 font-mono text-[11px] text-ink-soft/80">
        {scenario.documents.length} documents · {scenario.clues.length} clues · {scenario.suspects.length} suspects
      </p>
      <div className="mt-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => playCase(scenario.id)}
          className="flex items-center gap-1.5 rounded bg-red-800 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
        >
          <Play className="size-3.5" /> {isActive ? 'Continue' : progress ? 'Resume' : 'Play'}
        </button>
        <button type="button" onClick={exportJson} title="Download as JSON" className="rounded p-2 text-ink-soft hover:bg-black/10 hover:text-ink">
          <Download className="size-4" />
        </button>
        {origin === 'imported' && canUpload && (
          <button
            type="button"
            title="Upload to the case server, so every player gets it"
            aria-label="Save online"
            disabled={online.state.kind === 'busy'}
            onClick={() => void online.save(scenario)}
            className="rounded p-2 text-ink-soft hover:bg-black/10 hover:text-ink disabled:opacity-40"
          >
            <CloudUpload className="size-4" />
          </button>
        )}
        {origin === 'imported' && CAN_SAVE_TO_PROJECT && !HAS_SERVER && (
          <button
            type="button"
            title="Save to the project folder (src/data/scenarios/generated/), so it ships with the next deploy"
            aria-label="Save to project"
            disabled={project.state.kind === 'busy' || project.state.kind === 'saved'}
            onClick={() => void project.save(scenario)}
            className="rounded p-2 text-ink-soft hover:bg-black/10 hover:text-ink disabled:opacity-40"
          >
            <FolderInput className="size-4" />
          </button>
        )}
        {(origin === 'imported' || (origin === 'server' && canDeleteOnline)) && (
          <button
            type="button"
            title={origin === 'server' ? 'Delete from the case server (for everyone)' : 'Delete from library'}
            onClick={() =>
              window.confirm(
                origin === 'server'
                  ? `Delete "${scenario.title}" from the case server? It disappears for every player.`
                  : `Delete "${scenario.title}" and its progress?`,
              ) && void deleteCase(scenario.id).catch((e: Error) => window.alert(e.message))
            }
            className="rounded p-2 text-ink-soft hover:bg-red-800/10 hover:text-red-800"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      <SaveStatus state={project.state} />
      <OnlineStatus state={online.state} />
    </li>
  )
}

/* ------------------------------------------------------------------ */

function PromptPanel({ existingTitles, onNext }: { existingTitles: string[]; onNext: () => void }) {
  const [theme, setTheme] = useState('')
  const [difficulty, setDifficulty] = useState<NonNullable<CasePromptOptions['difficulty']>>('medium')
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [target, setTarget] = useState<PromptTarget>('claude')
  const [accomplice, setAccomplice] = useState(false)
  const [coop, setCoop] = useState(false)
  // Long cases by default: the player asked for them.
  const [length, setLength] = useState<'standard' | 'marathon' | 'epic'>('epic')
  const long = length !== 'standard'
  const [language, setLanguage] = useState('English')
  const assistant = target === 'claude' ? 'Claude (claude.ai)' : 'Gemini'
  const nextEpisode = useGameStore((s) => Math.max(0, ...Object.values(s.library).map((e) => e.scenario.episode)) + 1)

  const prompt = () =>
    buildCopyPastePrompt({
      theme: theme.trim() || undefined,
      difficulty,
      level: promptDifficultyLevel(difficulty, { accomplice, marathon: length === 'marathon', epic: length === 'epic' }),
      episode: nextEpisode,
      existingTitles,
      target,
      accomplice: accomplice || long,
      length,
      coop,
      language: language.trim() || undefined,
    })

  const copy = async () => {
    const ok = await copyText(prompt())
    setStatus(ok ? 'copied' : 'failed')
    window.setTimeout(() => setStatus('idle'), ok ? 2000 : 5000)
  }

  const download = () => downloadFile(`noir-case-prompt-${target}${coop ? '-coop' : ''}-ep${nextEpisode}.md`, prompt(), 'text/markdown')

  return (
    <section className="mt-5 rounded-sm border border-ink/25 bg-white/30 p-4">
      <ol className="mb-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">
        <li>Describe the case you want (optional) and copy the prompt.</li>
        <li>
          Paste it into {assistant}.{' '}
          {target === 'claude' ? 'Turn on extended thinking for the best cases.' : 'A Pro / thinking model gives the best cases.'}
        </li>
        <li>Copy the JSON code block from the reply and paste it into <b>Import case</b>.</li>
      </ol>
      <textarea
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
        rows={2}
        placeholder="e.g. 1950s jazz club in New Orleans; the victim is a trumpet player; poison, not violence"
        className="w-full rounded-sm border border-ink/30 bg-white/60 px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 focus:border-ink focus:outline-none"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          Difficulty
          <select
            value={long ? length : difficulty}
            onChange={(e) => {
              const v = e.target.value
              if (v === 'marathon' || v === 'epic') setLength(v)
              else {
                setLength('standard')
                setDifficulty(v as typeof difficulty)
              }
            }}
            className="rounded-sm border border-ink/30 bg-white/60 px-2 py-1 text-sm"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="marathon">Marathon (30–45 min)</option>
            <option value="epic">Epic (60–90 min)</option>
          </select>
        </label>
        <div className="flex overflow-hidden rounded-sm border border-ink/30 text-sm" role="group" aria-label="Assistant">
          {(['claude', 'gemini'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={target === t}
              onClick={() => setTarget(t)}
              className={`px-2.5 py-1 capitalize ${target === t ? 'bg-ink text-paper' : 'bg-white/60 text-ink hover:bg-black/5'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-sm text-ink" title="One killer + one accomplice, 5-question closing report">
          <input
            type="checkbox"
            checked={accomplice || long}
            disabled={long}
            onChange={(e) => setAccomplice(e.target.checked)}
            className="accent-red-800"
          />
          Accomplice
        </label>
        <label className="flex items-center gap-1.5 text-sm text-ink" title="For 2–4 players: each player reads only their role's files, and every key deduction needs two of them">
          <input type="checkbox" checked={coop} onChange={(e) => setCoop(e.target.checked)} className="accent-red-800" />
          Co-op
        </label>
        <input
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          list="case-languages"
          aria-label="Case language"
          className="w-36 rounded-sm border border-ink/30 bg-white/60 px-2 py-1 text-sm text-ink"
        />
        <datalist id="case-languages">
          <option value="English" />
          <option value="Serbian (Latin script)" />
          <option value="Serbian (Cyrillic script)" />
        </datalist>
        <span className="text-xs text-ink-soft">
          Episode {nextEpisode} · Težina {promptDifficultyLevel(difficulty, { accomplice, marathon: length === 'marathon', epic: length === 'epic' })}/10
        </span>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onNext} className="rounded px-3 py-1.5 text-sm text-ink-soft hover:bg-black/10">
            I have the JSON →
          </button>
          <button
            type="button"
            onClick={download}
            title="Download the prompt as a Markdown file"
            className="flex items-center gap-1.5 rounded border border-ink/30 px-3 py-1.5 text-sm text-ink hover:bg-black/5"
          >
            <Download className="size-4" /> .md
          </button>
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-2 rounded bg-ink px-4 py-1.5 text-sm font-semibold text-paper hover:bg-black"
          >
            {status === 'copied' ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
            {status === 'copied' ? 'Copied!' : 'Copy prompt'}
          </button>
        </div>
      </div>
      {status === 'failed' && (
        <p className="mt-2 text-xs text-red-800">The browser blocked clipboard access. Use the .md download instead.</p>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */

function ImportPanel({ onDone }: { onDone: () => void }) {
  const importCase = useGameStore((s) => s.importCase)
  const playCase = useGameStore((s) => s.playCase)
  const library = useGameStore((s) => s.library)
  const [text, setText] = useState('')
  const [result, setResult] = useState<ParseResult | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const project = useSaveToProject()
  const online = useSaveOnline()
  const pushToast = useGameStore((s) => s.pushToast)
  const [hasKey, setHasKey] = useState(() => Boolean(getAdminToken()))
  const loggedIn = useAuthStore((s) => Boolean(s.token))
  // Any logged-in player's import goes to the case server, for everyone.
  const saveOnline = HAS_SERVER && (loggedIn || hasKey)

  const check = (value: string) => {
    setSaveError(null)
    setResult(value.trim() ? parseScenario(value) : null)
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const content = await file.text()
    setText(content)
    check(content)
    e.target.value = ''
  }

  const save = async (andPlay: boolean, deviceOnly = false) => {
    if (!result?.ok) return
    const { scenario } = result
    if (saveOnline && !deviceOnly) {
      // Case server: the case appears on every device. Replacing asks inside save().
      if (await online.save(scenario, { play: andPlay })) {
        pushToast({ tone: 'info', title: 'Saved online', message: `“${scenario.title}” is now in every player's library.` })
        setText('')
        setResult(null)
        onDone()
      } else setHasKey(Boolean(getAdminToken()))
      return
    }
    if (library[scenario.id]?.origin === 'imported' && !window.confirm(`Replace the imported case "${scenario.title}"? Its progress will be reset.`))
      return
    if (CAN_SAVE_TO_PROJECT && !HAS_SERVER && !deviceOnly) {
      // Local dev server: every imported case becomes a project file (src/data/scenarios/generated/).
      await project.save(scenario, { play: andPlay, fresh: Boolean(library[scenario.id]) })
      return
    }
    setBusy(true)
    try {
      await importCase(scenario)
      setText('')
      setResult(null)
      onDone()
      if (andPlay) playCase(scenario.id)
    } catch (err) {
      setSaveError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-5 rounded-sm border border-ink/25 bg-white/30 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm text-ink">Paste a case JSON (Markdown fences and extra chatter are fine), or load a file.</p>
        <label className="flex cursor-pointer items-center gap-1.5 rounded border border-ink/30 px-3 py-1.5 text-sm text-ink hover:bg-black/5">
          <FileUp className="size-4" /> Choose .json
          <input type="file" accept=".json,application/json,text/plain" className="hidden" onChange={onFile} />
        </label>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          check(e.target.value)
        }}
        rows={7}
        spellCheck={false}
        placeholder='{ "id": "the-velvet-alibi", "episode": 2, … }'
        className="w-full rounded-sm border border-ink/30 bg-white/60 px-3 py-2 font-mono text-xs text-ink focus:border-ink focus:outline-none"
      />

      {result && !result.ok && (
        <div className="mt-3 rounded-sm border-2 border-red-800/50 bg-red-800/5 p-3 text-sm text-red-900">
          <p className="flex items-center gap-2 font-semibold">
            <TriangleAlert className="size-4" /> {result.errors.length} problem{result.errors.length === 1 ? '' : 's'}: the case can't be played yet
          </p>
          <ul className="mt-1.5 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 font-mono text-xs">
            {result.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs">Tip: paste this list back to the AI and ask it to return the corrected JSON.</p>
        </div>
      )}

      {result?.ok && (
        <div className="mt-3 rounded-sm border-2 border-emerald-800/40 bg-emerald-800/5 p-3 text-sm text-emerald-950">
          <p className="flex items-center gap-2 font-semibold">
            <Check className="size-4" /> “{result.scenario.title}” is valid and solvable
          </p>
          <p className="mt-0.5 text-xs">
            {result.scenario.documents.length} documents · {result.scenario.clues.length} clues · {result.scenario.suspects.length} suspects ·{' '}
            {result.scenario.envelopes.length} envelope(s)
          </p>
          {result.warnings.length > 0 && (
            <ul className="mt-1.5 list-disc pl-5 text-xs text-amber-900">
              {result.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {saveError && <p className="mt-2 text-sm text-red-800">{saveError}</p>}
      <SaveStatus state={project.state} />
      <OnlineStatus state={online.state} />

      {HAS_SERVER && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-ink/15 bg-white/30 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs text-ink">
            <Globe className="size-3.5" />
            {saveOnline ? 'Saved online: every player gets it. Only you (or the admin) can replace or delete it.' : 'Log in to save cases online for every player.'}
          </p>
          <AdminKeyField hasKey={hasKey} onChange={() => setHasKey(Boolean(getAdminToken()))} />
        </div>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {HAS_SERVER && !saveOnline && (
          <p className="mr-auto self-center text-xs text-ink-soft">Logged out, the case is kept on this device only.</p>
        )}
        {CAN_SAVE_TO_PROJECT && !HAS_SERVER && (
          <p className="mr-auto flex items-center gap-1.5 self-center text-xs text-ink-soft">
            <FolderInput className="size-3.5" /> Saved as a file in <code className="font-mono">src/data/scenarios/generated/</code>
          </p>
        )}
        <button
          type="button"
          disabled={!result?.ok || busy || online.state.kind === 'busy' || project.state.kind === 'busy' || project.state.kind === 'saved'}
          onClick={() => void save(false)}
          className="rounded border border-ink/30 px-4 py-1.5 text-sm text-ink hover:bg-black/5 disabled:opacity-40"
        >
          Add to library
        </button>
        <button
          type="button"
          disabled={!result?.ok || busy || online.state.kind === 'busy' || project.state.kind === 'busy' || project.state.kind === 'saved'}
          onClick={() => void save(true)}
          className="flex items-center gap-1.5 rounded bg-red-800 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-stone-500"
        >
          <Play className="size-3.5" /> Add & play
        </button>
      </div>
    </section>
  )
}
