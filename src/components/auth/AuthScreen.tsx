import { Eye, EyeOff, LogIn, Spline, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuthStore } from '../../store/authStore'

const PASSWORD_MIN = 8

/** Shown instead of the game until the player logs in or creates an account. */
export function AuthScreen() {
  const login = useAuthStore((s) => s.login)
  const register = useAuthStore((s) => s.register)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; field?: 'email' | 'password' } | null>(null)
  const creating = mode === 'register'

  const switchMode = (next: typeof mode) => {
    setMode(next)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (creating && password.length < PASSWORD_MIN) {
      setError({ message: `The password needs at least ${PASSWORD_MIN} characters.`, field: 'password' })
      return
    }
    setBusy(true)
    setError(null)
    const result = await (creating ? register : login)(email, password)
    setBusy(false)
    if (!result.ok) setError({ message: result.error, field: result.field })
  }

  const fieldClass = (field: 'email' | 'password') =>
    `w-full rounded-sm border bg-white/60 px-3 py-2.5 text-base text-ink placeholder:text-ink-soft/50 focus:outline-none sm:text-sm ${
      error?.field === field ? 'border-red-800 ring-1 ring-red-800/40' : 'border-ink/30 focus:border-ink'
    }`

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-noir-950 px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3 text-stone-300">
          <div className="flex size-10 items-center justify-center rounded bg-pin/15 text-pin ring-1 ring-pin/40">
            <Spline className="size-5" />
          </div>
          <div className="font-typewriter text-2xl tracking-wide">Noir Casefiles</div>
        </div>

        <div className="paper paper-cream rounded-sm px-6 py-8 shadow-2xl sm:px-8">
          <div className="text-[11px] tracking-[0.22em] text-ink-soft uppercase">Detective credentials</div>
          <h1 className="mt-1 font-typewriter text-3xl text-ink">{creating ? 'Create account' : 'Log in'}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {creating ? 'Your cases and progress follow you to every device.' : 'Pick up your cases where you left them.'}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold tracking-wider text-ink uppercase">Email</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="detective@example.com"
                className={fieldClass('email')}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold tracking-wider text-ink uppercase">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={creating ? 'new-password' : 'current-password'}
                  required
                  minLength={creating ? PASSWORD_MIN : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={creating ? `At least ${PASSWORD_MIN} characters` : ''}
                  className={`${fieldClass('password')} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-soft hover:text-ink"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>

            {error && (
              <p role="alert" className="rounded-sm border border-red-800/40 bg-red-800/5 px-3 py-2 text-sm text-red-900">
                {error.message}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !email || !password}
              className="flex w-full items-center justify-center gap-2 rounded bg-red-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-stone-500"
            >
              {creating ? <UserPlus className="size-4" /> : <LogIn className="size-4" />}
              {busy ? 'One moment…' : creating ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 border-t border-ink/20 pt-4 text-center text-sm text-ink-soft">
            {creating ? 'Already have an account?' : 'New here?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(creating ? 'login' : 'register')}
              className="font-semibold text-ink underline underline-offset-2"
            >
              {creating ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
