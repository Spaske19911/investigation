import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  HAS_SERVER,
  fetchMe,
  loginAccount,
  logoutAccount,
  registerAccount,
  setSessionTokenSource,
  type AccountUser,
  type AuthResult,
} from '../db/serverApi'
import { startProgressSync, stopProgressSync } from '../sync/progressSync'

interface AuthState {
  /** Session token from the server; kept in this browser so the player stays logged in. */
  token: string | null
  user: AccountUser | null
  login: (email: string, password: string) => Promise<AuthResult>
  register: (email: string, password: string) => Promise<AuthResult>
  logout: () => Promise<void>
  /** On start: confirm a saved login is still valid, then begin syncing. */
  restore: () => Promise<void>
}

/**
 * Player accounts. Only active when the game has a server (API_URL): then the
 * game needs a login, and progress follows the account between devices.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      const signedIn = async (result: AuthResult) => {
        if (result.ok) {
          set({ token: result.token, user: result.user })
          await startProgressSync(result.token, result.user.id, () => void get().logout())
        }
        return result
      }

      return {
        token: null,
        user: null,

        login: async (email, password) => signedIn(await loginAccount(email, password)),
        register: async (email, password) => signedIn(await registerAccount(email, password)),

        logout: async () => {
          const { token } = get()
          await stopProgressSync({ clearLocal: true })
          set({ token: null, user: null })
          if (token) await logoutAccount(token)
        },

        restore: async () => {
          const { token, user } = get()
          if (!HAS_SERVER || !token || !user) return
          const me = await fetchMe(token)
          if (me === 'invalid') return get().logout()
          if (me !== 'offline') set({ user: me })
          // Offline: keep playing with the saved login; sync catches up later.
          await startProgressSync(token, user.id, () => void get().logout())
        },
      }
    },
    {
      name: 'noir-casefiles-auth',
      partialize: (s) => ({ token: s.token, user: s.user }),
    },
  ),
)

// Uploading cases uses the player's session (serverApi can't import this store).
setSessionTokenSource(() => useAuthStore.getState().token)
