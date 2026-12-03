import { useMemo } from 'react'
import { isDocumentAvailable } from '../engine/scenario'
import { selectProgress, selectScenario, useGameStore } from './gameStore'

export const useProgress = () => useGameStore(selectProgress)

export const useScenario = () => useGameStore(selectScenario)

export function useAvailableDocuments() {
  const scenario = useScenario()
  const unlocked = useProgress().unlockedEnvelopeIds
  return useMemo(() => scenario.documents.filter((d) => isDocumentAvailable(d, unlocked)), [scenario, unlocked])
}

export const useIsClueExtracted = (clueId: string) => useGameStore((s) => Boolean(selectProgress(s).cards[clueId]))
