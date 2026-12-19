import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'

/**
 * Wraps pages that require a session. While the session is still being checked
 * it shows a cardboard waiting block; if there is no user it redirects to the
 * login page with a `next` parameter so the user returns afterwards.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="mx-auto max-w-6xl px-5 py-14 sm:px-8"
      >
        <span className="sr-only">Checking your session…</span>
        <div aria-hidden="true" className="cardboard h-8 w-56 rounded-[2px]" />
        <div aria-hidden="true" className="cardboard mt-6 h-64 w-full rounded-[3px]" />
      </div>
    )
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  return <>{children}</>
}
