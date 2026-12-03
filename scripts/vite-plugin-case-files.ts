/// <reference types="node" />
/**
 * Dev-server only: lets the Case Library write a case into the project as
 * src/data/scenarios/generated/<id>.json, so it ships with the next deploy.
 *
 *   POST /__noir/save-case   { scenario, overwrite?: boolean }
 *   → 200 { path, status: 'created' | 'replaced' }
 *   → 400 invalid case · 403 not from this machine · 409 file exists / built-in id
 *
 * `vite build` doesn't include it (apply: 'serve'), so the deployed site can't write files.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'
import { harborLights } from '../src/data/scenarios/harborLights'
import { parseScenario } from '../src/schema/parseScenario'

export const SAVE_CASE_ENDPOINT = '/__noir/save-case'
const MAX_BODY = 5 * 1024 * 1024
const BUILTIN_IDS = new Set([harborLights.id])

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY) {
        reject(new Error('Case file is larger than 5 MB.'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: object) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

const isLoopback = (addr: string | undefined) => addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'

export function caseFilesPlugin(): Plugin {
  let root = process.cwd()
  return {
    name: 'noir-case-files',
    apply: 'serve',
    configResolved(config) {
      root = config.root
    },
    configureServer(server) {
      server.middlewares.use(SAVE_CASE_ENDPOINT, async (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' })
        // Even when the dev server is exposed with --host, only this computer may write files.
        if (!isLoopback(req.socket.remoteAddress)) return send(res, 403, { error: 'Saving to the project only works from this computer.' })

        let payload: { scenario?: unknown; overwrite?: boolean }
        try {
          payload = JSON.parse(await readBody(req))
        } catch (e) {
          return send(res, 400, { error: (e as Error).message || 'Body is not JSON.' })
        }

        const result = parseScenario(payload.scenario)
        if (!result.ok) return send(res, 400, { error: 'The case is not valid.', details: result.errors })
        const { scenario } = result
        if (BUILTIN_IDS.has(scenario.id)) {
          return send(res, 409, { error: `"${scenario.id}" belongs to a built-in case. Change the case id first.` })
        }

        // The schema restricts ids to [a-z][a-z0-9_-]*, so the name can't escape the folder.
        const dir = join(root, 'src/data/scenarios/generated')
        const file = join(dir, `${scenario.id}.json`)
        const exists = existsSync(file)
        if (exists && !payload.overwrite) {
          return send(res, 409, { error: `${relative(root, file)} already exists.`, exists: true })
        }
        mkdirSync(dir, { recursive: true })
        writeFileSync(file, `${JSON.stringify(scenario, null, 2)}\n`, 'utf8')
        server.config.logger.info(`[noir] ${exists ? 'replaced' : 'saved'} ${relative(root, file)}`, { timestamp: true })
        send(res, 200, { path: relative(root, file), status: exists ? 'replaced' : 'created' })
      })
    },
  }
}
