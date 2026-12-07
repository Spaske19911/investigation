import type { CaseProgress } from '../types/game'
import type { DocumentBlock, Scenario } from '../types/scenario'
import { plainText, rowExcerpt } from './richText'
import { cardFace, getDocument, isDocumentAvailable } from './scenario'

/**
 * What the AI partner may know: only what the player can see. Open documents,
 * the board and the suspects as the case introduces them. Never the solution,
 * suspects' roles in the crime, passcodes, rules or sealed documents.
 *
 * Board cards go out under neutral ids (card1, card2…), so the partner can't
 * tell a clue card from a plain note by its id.
 */
export interface PartnerContext {
  title: string
  setting?: string
  briefing?: string[]
  victim?: { name: string; description: string }
  suspects: { id: string; name: string; role: string; description: string }[]
  documents: { id: string; title: string; text: string }[]
  board: { id: string; text: string; document?: string }[]
  connections: { a: string; b: string }[]
  sealedEnvelopes: { label: string; title: string }[]
}

/** A document as plain lines: tables as "column: value" rows, dialogue as "Speaker: line". */
export function documentAsText(blocks: DocumentBlock[]): string {
  const out: string[] = []
  for (const block of blocks) {
    switch (block.type) {
      case 'heading':
        out.push(`## ${plainText(block.text)}`)
        break
      case 'paragraph':
        out.push(plainText(block.text))
        break
      case 'note':
        out.push(`(Note) ${plainText(block.text)}`)
        break
      case 'fields':
        block.fields.forEach((f) => out.push(`${f.label}: ${plainText(f.value)}`))
        break
      case 'dialogue':
        block.lines.forEach((l) => out.push(`${l.speaker}: ${plainText(l.text)}`))
        break
      case 'table':
        out.push(`[${block.columns.join(' | ')}]`)
        block.rows.forEach((row) => out.push(rowExcerpt(row)))
        break
      case 'section':
        out.push(`-- ${block.title} --`, documentAsText(block.blocks))
        break
      case 'stamp':
        out.push(`[Stamp: ${block.text}]`)
        break
      case 'signature':
        out.push(`Signed: ${block.name}${block.role ? `, ${block.role}` : ''}`)
        break
      case 'divider':
        break
    }
  }
  return out.join('\n')
}

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s)

export function buildPartnerContext(scenario: Scenario, progress: CaseProgress): { context: PartnerContext; cardIds: Map<string, string> } {
  const unlocked = progress.unlockedEnvelopeIds
  // card1… in the order the player pinned them; the map turns them back into board ids.
  const order = [...progress.extractionOrder.filter((id) => progress.cards[id]), ...Object.keys(progress.cards)]
  const toNeutral = new Map<string, string>()
  const cardIds = new Map<string, string>()
  for (const id of order) {
    if (toNeutral.has(id)) continue
    const neutral = `card${toNeutral.size + 1}`
    toNeutral.set(id, neutral)
    cardIds.set(neutral, id)
  }

  const board = [...toNeutral].map(([id, neutral]) => {
    const face = cardFace(scenario, progress.cards[id])
    const doc = face.sourceDocumentId ? getDocument(scenario, face.sourceDocumentId) : undefined
    return { id: neutral, text: clip(face.text, 2000), ...(doc ? { document: clip(doc.title, 300) } : {}) }
  })

  return {
    cardIds,
    context: {
      title: scenario.title,
      setting: clip(scenario.setting ?? '', 500) || undefined,
      briefing: scenario.briefing?.slice(0, 10).map((p) => clip(p, 4000)),
      victim: scenario.victim ? { name: scenario.victim.name, description: clip(scenario.victim.description, 2000) } : undefined,
      suspects: scenario.suspects.slice(0, 20).map((s) => ({ id: s.id, name: s.name, role: s.role, description: clip(s.description, 2000) })),
      documents: scenario.documents
        .filter((d) => isDocumentAvailable(d, unlocked))
        .slice(0, 60)
        .map((d) => ({ id: d.id, title: clip(d.title, 300), text: clip(documentAsText(d.blocks), 40_000) })),
      board,
      connections: progress.connections
        .filter((c) => toNeutral.has(c.from) && toNeutral.has(c.to))
        .map((c) => ({ a: toNeutral.get(c.from)!, b: toNeutral.get(c.to)! })),
      sealedEnvelopes: scenario.envelopes.filter((e) => !unlocked.includes(e.id)).map((e) => ({ label: e.label, title: e.title })),
    },
  }
}
