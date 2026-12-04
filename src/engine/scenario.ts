import type { BoardCard } from '../types/game'
import type { ClueId, ClueNode, DocumentId, DocumentItem, EnvelopeId, Scenario, Suspect } from '../types/scenario'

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
      cluesByDocument: new Map(scenario.documents.map((d) => [d.id, scenario.clues.filter((c) => c.sourceDocumentId === d.id).map((c) => c.id)])),
    }
    cache.set(scenario, idx)
  }
  return idx
}

export const getClue = (s: Scenario, id: ClueId) => indexOf(s).clues.get(id)
export const getDocument = (s: Scenario, id: DocumentId) => indexOf(s).documents.get(id)
export const getSuspect = (s: Scenario, id: string) => indexOf(s).suspects.get(id)
/** Clues whose source is this document (used for post-game stats; never shown during play). */
export const cluesInDocument = (s: Scenario, id: DocumentId) => indexOf(s).cluesByDocument.get(id) ?? []

export function isDocumentAvailable(doc: DocumentItem, unlockedEnvelopeIds: EnvelopeId[]): boolean {
  return !doc.envelopeId || unlockedEnvelopeIds.includes(doc.envelopeId)
}

export function documentsInEnvelope(s: Scenario, envelopeId: EnvelopeId): DocumentItem[] {
  return s.documents.filter((d) => d.envelopeId === envelopeId)
}

/** What a board card shows: the player's own pinned text (older saves: the clue's label). */
export function cardFace(s: Scenario, card: BoardCard): { text: string; sourceDocumentId?: DocumentId } {
  const clue = getClue(s, card.clueId)
  return { text: card.excerpt ?? clue?.label ?? '', sourceDocumentId: card.sourceDocumentId ?? clue?.sourceDocumentId }
}

/** Board cards that are clues; the rest are the player's own notes. */
export const isNoteCard = (id: string) => id.startsWith('note_')
