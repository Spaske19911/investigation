import type { Scenario, ScenarioId } from '../types/scenario'

/**
 * Browser case database (IndexedDB). Holds cases imported in the app, such as
 * JSON pasted back from Gemini. Records are re-validated when loaded.
 */

export interface StoredCase {
  id: ScenarioId
  scenario: Scenario
  addedAt: number
}

const DB_NAME = 'noir-casefiles-db'
const DB_VERSION = 1
const STORE = 'cases'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => {
      dbPromise = null
      reject(req.error)
    }
  })
  return dbPromise
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const req = fn(tx.objectStore(STORE))
        tx.oncomplete = () => resolve(req.result)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

export const caseDb = {
  /** Raw records; callers must validate `scenario` before use. */
  all: () => run<unknown[]>('readonly', (s) => s.getAll()),
  put: (scenario: Scenario) => run('readwrite', (s) => s.put({ id: scenario.id, scenario, addedAt: Date.now() } satisfies StoredCase)),
  remove: (id: ScenarioId) => run('readwrite', (s) => s.delete(id)),
}
