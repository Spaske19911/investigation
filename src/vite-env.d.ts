/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address of the Noir Casefiles backend, e.g. https://noir-api.vercel.app. Optional. */
  readonly VITE_API_URL?: string
}
