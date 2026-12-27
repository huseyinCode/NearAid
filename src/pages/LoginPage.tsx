import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { inputClass, labelClass, primaryButtonClass } from '../lib/campaignMeta'

const DEMO_ACCOUNTS = [
  { label: 'Organization', email: 'demo@nearaid.org', password: 'demo1234' },
  { label: 'Admin', email: 'admin@nearaid.org', password: 'admin1234' },
  { label: 'User', email: 'donor@nearaid.org', password: 'donor1234' },
  { label: 'Recipient', email: 'recipient@nearaid.org', password: 'recipient1234' },
] as const

/** Only accepts in-site paths so the `next` parameter cannot be used for an open redirect. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/'
  return raw
}

/** Admins land on the review desk when they log in from the login page. */
function landingFor(user: { role: string }, target: string): string {
  if (user.role === 'admin' && target === '/') return '/admin'
  return target
}

export function LoginPage() {
  const { user, ready, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const target = safeNext(params.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // If already logged in, go to the target page or back to the board.
  useEffect(() => {
    if (ready && user) navigate(landingFor(user, target), { replace: true })
  }, [ready, user, target, navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const loggedIn = await login(email, password)
      navigate(landingFor(loggedIn, target), { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email)
    setPassword(account.password)
    setError(null)
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-16 lg:py-20">
      <section aria-labelledby="login-heading">
        <h1
          id="login-heading"
          className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink"
        >
          Welcome back.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
          Log in to add calls to the board and manage the calls you have
          published.
        </p>

        {params.get('next') && (
          <p className="mt-6 max-w-md border-l-2 border-pine bg-pine/[0.06] px-4 py-3 text-[13px] leading-[1.6] text-pine-deep">
            You need to log in before you can see that page. You will be taken
            back to where you left off.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-8 max-w-md space-y-5">
          {error && (
            <div
              role="alert"
              className="border border-brick/45 bg-brick/[0.06] px-4 py-3 text-[13px] leading-[1.5] text-brick"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@organization.org"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-pressed={showPassword}
                aria-controls="password"
                className="rounded-[2px] text-[12px] font-medium text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
              >
                {showPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </div>

          <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-[13px] text-ink-soft">
          Don’t have an account yet?{' '}
          <Link
            to="/register"
            className="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
          >
            Create an account
          </Link>
        </p>

        {/* Demo accounts, one per role */}
        <div className="mt-10 max-w-md rounded-[3px] border border-dashed border-ink/25 bg-card px-5 py-4">
          <p className="text-[13px] font-semibold text-ink">Demo accounts to try each role</p>
          <p className="mt-1 text-[12px] leading-[1.6] text-ink-soft">
            Pick a role, fill in its details, then press Log in.
          </p>
          <ul className="mt-3 space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <li
                key={account.email}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2 first:border-t-0 first:pt-0"
              >
                <span className="text-[12px] leading-[1.5] text-ink-soft">
                  <span className="font-semibold text-ink">{account.label}</span>
                  <br />
                  {account.email} / {account.password}
                </span>
                <button
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="rounded-[2px] border border-ink/25 px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-pine hover:bg-pine hover:text-paper"
                >
                  Fill {account.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <aside className="flex flex-col justify-between gap-8 bg-pine p-8 text-paper sm:p-10">
        <p className="font-display text-[clamp(1.5rem,2.6vw,1.9rem)] font-semibold leading-[1.16] tracking-[-0.02em]">
          Pinning a call to the board takes two minutes; whether it reaches the
          right people depends on how you tell the story.
        </p>
        <ul className="list-disc space-y-2.5 border-t border-paper/20 pl-4 text-[13px] leading-[1.6] text-paper/80 marker:text-paper/40">
          <li>Organizations submit calls; an admin reviews each one before it goes on the board.</li>
          <li>The title and summary show how the card will look while you type.</li>
          <li>Users pledge donations or volunteer time from each call's page.</li>
        </ul>
      </aside>
    </div>
  )
}
