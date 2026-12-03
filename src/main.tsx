import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { BUILTIN_SCENARIOS } from './data/scenarios'
import { validateScenario } from './engine/validateScenario'
import { FILE_CASE_PROBLEMS } from './store/gameStore'
import './index.css'

if (import.meta.env.DEV) {
  for (const s of BUILTIN_SCENARIOS) {
    const { errors, warnings } = validateScenario(s)
    if (errors.length) console.error(`[scenario:${s.id}] ${errors.length} error(s):\n- ${errors.join('\n- ')}`)
    if (warnings.length) console.warn(`[scenario:${s.id}] ${warnings.length} warning(s):\n- ${warnings.join('\n- ')}`)
  }
  FILE_CASE_PROBLEMS.forEach((p) => console.error(`[case file] ${p}`))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
