import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCampaigns } from '../hooks/useCampaigns'
import { primaryButtonClass } from '../lib/campaignMeta'

const PRINCIPLES = [
  {
    title: 'Verified organization',
    text: 'Registered associations, foundations and cooperatives, as well as established neighbourhood initiatives, can post calls on the board.',
  },
  {
    title: 'Open spending',
    text: 'When each call closes, the support collected and where it was spent are summarised on the call’s page.',
  },
  {
    title: 'Free to publish',
    text: 'The platform does not collect donations or take a commission. Contributions go directly through the organization’s own channel.',
  },
]

export function InstitutionsPage() {
  const { user } = useAuth()
  const { state, reload } = useCampaigns()

  const organizations = useMemo(() => {
    if (state.status !== 'ready') return []
    const map = new Map<
      string,
      { name: string; count: number; locations: string[]; categories: string[] }
    >()
    for (const campaign of state.campaigns) {
      const entry = map.get(campaign.organization) ?? {
        name: campaign.organization,
        count: 0,
        locations: [],
        categories: [],
      }
      entry.count += 1
      const place = campaign.location.split(',')[0]?.trim()
      if (place && !entry.locations.includes(place)) entry.locations.push(place)
      if (!entry.categories.includes(campaign.badge.label)) {
        entry.categories.push(campaign.badge.label)
      }
      map.set(campaign.organization, entry)
    }
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))
  }, [state])

  const startHref = user ? '/open-call' : `/login?next=${encodeURIComponent('/open-call')}`

  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-12 sm:px-8 sm:pt-16">
      <header className="max-w-3xl">
        <h1 className="text-balance font-display text-[clamp(2.1rem,5vw,3.4rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-ink">
          Organizations on the board are checked one by one.
        </h1>
        <p className="mt-5 max-w-[58ch] text-[15px] leading-[1.7] text-ink-soft">
          Only calls from verified organizations appear on the board. We review
          submissions within two working days and add every accepted call.
        </p>
      </header>

      <section
        aria-label="Conditions for joining the board"
        className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-3"
      >
        {PRINCIPLES.map((item) => (
          <div key={item.title} className="bg-paper px-6 py-7">
            <h2 className="font-display text-[1.2rem] font-semibold leading-tight tracking-[-0.015em] text-ink">
              {item.title}
            </h2>
            <p className="mt-2 text-[14px] leading-[1.7] text-ink-soft">{item.text}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="organization-list-heading" className="mt-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="organization-list-heading"
            className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-ink"
          >
            On the board now
          </h2>
          {state.status === 'ready' && (
            <p className="text-[12px] text-ink-soft">
              {organizations.length} organizations, {state.campaigns.length} open{' '}
              {state.campaigns.length === 1 ? 'call' : 'calls'}
            </p>
          )}
        </div>

        {state.status === 'loading' && (
          <div role="status" aria-busy="true" className="mt-6 border-t border-line">
            <span className="sr-only">Loading organizations…</span>
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-line py-5"
              >
                <div className="space-y-2.5">
                  <div className="cardboard h-4 w-44 max-w-[60%] rounded-[1px]" />
                  <div className="cardboard h-3 w-28 rounded-[1px]" />
                </div>
                <div className="cardboard h-3 w-16 rounded-[1px]" />
              </div>
            ))}
          </div>
        )}

        {state.status === 'error' && (
          <div
            role="alert"
            className="mt-6 flex flex-col items-start gap-4 border border-brick/40 bg-card px-6 py-8 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-[14px] font-semibold text-ink">Could not load the organization list</p>
              <p className="mt-1 text-[13px] text-ink-soft">{state.message}</p>
            </div>
            <button type="button" onClick={reload} className={primaryButtonClass}>
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && (
          <ul className="mt-6 border-t border-line">
            {organizations.map((org) => (
              <li
                key={org.name}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-1 border-b border-line py-5"
              >
                <div className="min-w-0">
                  <p className="font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                    {org.name}
                  </p>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    {org.categories.join(', ')}
                    {org.locations.length > 0 && ` · ${org.locations.join(', ')}`}
                  </p>
                </div>
                <p className="text-right text-[13px] tabular-nums text-ink-soft">
                  {org.count} open {org.count === 1 ? 'call' : 'calls'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-14 flex flex-col items-start justify-between gap-6 bg-pine px-6 py-9 text-paper sm:flex-row sm:items-end sm:px-9 sm:py-10">
        <div className="max-w-xl">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
            If your organization is not on the board yet, apply.
          </h2>
          <p className="mt-3 max-w-[48ch] text-[14px] leading-[1.65] text-paper/75">
            {user
              ? 'You are logged in. You can publish your call, and our review team will get back to you within two working days.'
              : 'Create an account first; once you publish your call, our review team gets back to you within two working days.'}
          </p>
        </div>
        <Link
          to={startHref}
          className="inline-flex shrink-0 rounded-[2px] border border-paper/40 px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-pine"
        >
          {user ? 'Open a call' : 'Log in and open a call'}
        </Link>
      </section>
    </div>
  )
}
