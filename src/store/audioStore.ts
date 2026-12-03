import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AudioState {
  /** Player's choice, remembered between visits. */
  muted: boolean
  toggleMuted: () => void
}

/** Kept apart from the game store so a case reset never touches the sound setting. */
export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      muted: false,
      toggleMuted: () => set((s) => ({ muted: !s.muted })),
    }),
    { name: 'noir-casefiles-audio' },
  ),
)
