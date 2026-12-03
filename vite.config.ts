import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { caseFilesPlugin } from './scripts/vite-plugin-case-files'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // The case server's address: API_URL or VITE_API_URL, from the environment
  // (e.g. Vercel's settings) or .env. Read once here and built into the game.
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = env.VITE_API_URL || env.API_URL || ''

  return {
    // caseFilesPlugin: dev server only, lets the Case Library save cases into src/data/scenarios/generated/
    plugins: [react(), tailwindcss(), caseFilesPlugin()],
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(apiUrl),
    },
  }
})
