import { AuthScreen } from './components/auth/AuthScreen'
import { ChatPanel } from './components/coop/ChatPanel'
import { CoopModal } from './components/coop/CoopModal'
import { EvidenceBoard } from './components/board/EvidenceBoard'
import { DeductionModal } from './components/deduction/DeductionModal'
import { DeskView } from './components/desk/DeskView'
import { EnvelopeRevealModal } from './components/desk/EnvelopeRevealModal'
import { BackgroundMusic } from './components/layout/BackgroundMusic'
import { BriefingModal } from './components/layout/BriefingModal'
import { Toasts } from './components/layout/Toasts'
import { TopBar } from './components/layout/TopBar'
import { CaseLibraryModal } from './components/library/CaseLibraryModal'
import { PartnerPanel } from './components/partner/PartnerPanel'
import { useEffect } from 'react'
import { HAS_SERVER } from './db/serverApi'
import { CaseTimerController } from './hooks/useCaseTimer'
import { useIsMobile } from './hooks/useMediaQuery'
import { useAuthStore } from './store/authStore'
import { useGameStore } from './store/gameStore'
import { resumeRoom } from './sync/roomSync'

export default function App() {
  const savedView = useGameStore((s) => s.view)
  const isMobile = useIsMobile()
  // A phone is too narrow for side-by-side: Split shows the desk there.
  const view = isMobile && savedView === 'split' ? 'desk' : savedView
  const libraryReady = useGameStore((s) => s.libraryReady)
  const initLibrary = useGameStore((s) => s.initLibrary)

  const loggedIn = useAuthStore((s) => s.token !== null)
  const restoreLogin = useAuthStore((s) => s.restore)

  useEffect(() => {
    void initLibrary()
    void restoreLogin()
  }, [initLibrary, restoreLogin])

  // Back into the co-op room this device was in before a reload.
  useEffect(() => {
    if (HAS_SERVER && loggedIn && libraryReady) void resumeRoom()
  }, [loggedIn, libraryReady])

  // With a server, the game needs an account (progress is kept per player).
  if (HAS_SERVER && !loggedIn) return <AuthScreen />

  // Imported cases live in IndexedDB; wait for them so a saved game resumes the right case.
  if (!libraryReady) {
    return <div className="flex h-full items-center justify-center font-typewriter text-stone-500">Opening the case files…</div>
  }

  return (
    <div className="flex h-full flex-col bg-noir-950">
      <TopBar />
      <main className="flex min-h-0 flex-1">
        {view !== 'board' && (
          <section
            className={`min-h-0 min-w-0 ${view === 'split' ? 'w-[46%] min-w-[360px] border-r-2 border-black/60' : 'flex-1'}`}
            aria-label="Desk"
          >
            <DeskView />
          </section>
        )}
        {view !== 'desk' && (
          <section className="min-h-0 min-w-0 flex-1" aria-label="Evidence board">
            <EvidenceBoard />
          </section>
        )}
      </main>

      <BackgroundMusic />
      <CaseTimerController />
      <Toasts />
      <EnvelopeRevealModal />
      <DeductionModal />
      <BriefingModal />
      <CaseLibraryModal />
      <CoopModal />
      <ChatPanel />
      <PartnerPanel />
    </div>
  )
}
