import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const NAV_ITEMS = [
  { to: '/', label: 'Calls' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/institutions', label: 'Institutions' },
] as const

function isNavActive(to: string, pathname: string) {
  if (to === '/') return pathname === '/' || pathname.startsWith('/open-call')
  return pathname.startsWith(to)
}

export function SiteHeader() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      if (pathname.startsWith('/open-call') || pathname === '/account') navigate('/')
    } finally {
      setLoggingOut(false)
    }
  }

  const navLinkClass = (active: boolean) =>
    [
      'border-b-2 pb-0.5 text-[14px] transition-colors',
      active
        ? 'border-ink font-medium text-ink'
        : 'border-transparent text-ink-soft hover:border-line hover:text-ink',
    ].join(' ')

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="flex items-baseline gap-3">
          <span className="font-display text-[19px] font-semibold tracking-[-0.03em] text-ink">
            NearAid
          </span>
          <span className="hidden text-[12px] text-ink-soft lg:inline">
            Community aid board
          </span>
        </Link>

        <nav aria-label="Main menu" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.to, pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={navLinkClass(active)}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {user ? (
            <>
              <Link
                to="/account"
                className="hidden rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink lg:inline"
              >
                Hello,{' '}
                <span className="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink">
                  {user.name.split(' ')[0]}
                </span>
              </Link>
              {user.role !== 'admin' && (
                <Link
                  to="/dashboard"
                  className="rounded-[2px] px-2 py-2 text-[13px] text-ink-soft transition-colors hover:text-ink"
                >
                  {user.role === 'organization'
                    ? 'My calls'
                    : user.role === 'recipient'
                      ? 'Aid received'
                      : 'My pledges'}
                </Link>
              )}
              {user.role === 'organization' && (
                <Link
                  to="/open-call"
                  className="inline-flex rounded-[2px] bg-pine px-3.5 py-2 text-[13px] font-semibold text-paper transition-colors hover:bg-pine-deep"
                >
                  Open a call
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-[2px] px-2 py-2 text-[13px] text-ink-soft transition-colors hover:text-ink disabled:opacity-60"
              >
                {loggingOut ? 'Logging out…' : 'Log out'}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-[2px] px-2 py-2 text-[13px] text-ink-soft transition-colors hover:text-ink"
              >
                Log in
              </Link>
              <Link
                to="/open-call"
                className="inline-flex rounded-[2px] bg-pine px-3.5 py-2 text-[13px] font-semibold text-paper transition-colors hover:bg-pine-deep"
              >
                Open a call
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu row */}
      <nav
        aria-label="Main menu (mobile)"
        className="flex items-center gap-6 overflow-x-auto border-t border-line px-5 py-2.5 sm:px-8 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item.to, pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`${navLinkClass(active)} shrink-0 text-[13px]`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
