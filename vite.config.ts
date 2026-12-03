import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { caseFilesPlugin } from './scripts/vite-plugin-case-files'

// https://vite.dev/config/
export default defineConfig({
  // caseFilesPlugin: dev server only, lets the Case Library save cases into src/data/scenarios/generated/
  plugins: [react(), tailwindcss(), caseFilesPlugin()],
})
