import type { ClueId, ClueNode, DocumentId, DocumentItem, EnvelopeId, Scenario, Suspect } from '../types/scenario'
import { clueRefsInBlocks } from './richText'

interface ScenarioIndex {
  clues: Map<ClueId, ClueNode>
  documents: Map<DocumentId, DocumentItem>
  suspects: Map<string, Suspect>
  cluesByDocument: Map<DocumentId, ClueId[]>
}

const cache = new WeakMap<Scenario, ScenarioIndex>()

function indexOf(scenario: Scenario): ScenarioIndex {
  let idx = cache.get(scenario)
  if (!idx) {
    idx = {
      clues: new Map(scenario.clues.map((c) => [c.id, c])),
      documents: new Map(scenario.documents.map((d) => [d.id, d])),
      suspects: new Map(scenario.suspects.map((s) => [s.id, s])),
      cluesByDocument: new Map(scenario.documents.map((d) => [d.id, [...new Set(clueRefsInBlocks(d.blocks))]])),
    }
    cache.set(scenario, idx)
  }
  return idx
}

export const getClue = (s: Scenario, id: ClueId) => indexOf(s).clues.get(id)
export const getDocument = (s: Scenario, id: DocumentId) => indexOf(s).documents.get(id)
export const getSuspect = (s: Scenario, id: string) => indexOf(s).suspects.get(id)
export const cluesInDocument = (s: Scenario, id: DocumentId) => indexOf(s).cluesByDocument.get(id) ?? []

export function isDocumentAvailable(doc: DocumentItem, unlockedEnvelopeIds: EnvelopeId[]): boolean {
  return !doc.envelopeId || unlockedEnvelopeIds.includes(doc.envelopeId)
}

export function documentsInEnvelope(s: Scenario, envelopeId: EnvelopeId): DocumentItem[] {
  return s.documents.filter((d) => d.envelopeId === envelopeId)
}
