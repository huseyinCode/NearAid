import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { CampaignGrid } from '../components/CampaignGrid'
import { CardSkeletonGrid } from '../components/CardSkeleton'
import { useCampaigns } from '../hooks/useCampaigns'
import { CATEGORIES, primaryButtonClass } from '../lib/campaignMeta'
import { todayIso } from '../lib/deadline'
import type { CampaignCategory } from '../types'

type Filter = CampaignCategory | 'All'

const FILTERS: Filter[] = ['All', ...CATEGORIES]

export function HomePage() {
  const { user } = useAuth()
  const { state, reload } = useCampaigns()
  const [activeFilter, setActiveFilter] = useState<Filter>('All')

  const campaigns = state.status === 'ready' ? state.campaigns : []

  const visibleCampaigns = useMemo(
    () =>
      activeFilter === 'All'
        ? campaigns
        : campaigns.filter((campaign) => campaign.badge.label === activeFilter),
    [campaigns, activeFilter],
  )

  const countFor = (filter: Filter) =>
    filter === 'All'
      ? campaigns.length
      : campaigns.filter((campaign) => campaign.badge.label === filter).length

  // "Closing this week" covers only the next 7 days from today; calls whose
  // deadline has already passed get a stamp but are not counted here.
  const today = todayIso()
  const weekEnd = (() => {
    const [y, m, d] = today.split('-').map(Number)
    const end = new Date(y, m - 1, d + 7, 12)
    return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
  })()
  const urgentCount = campaigns.filter(
    (campaign) =>
      campaign.date.iso !== null &&
      campaign.date.iso >= today &&
      campaign.date.iso <= weekEnd,
  ).length

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* Hero */}
      <section className="pb-9 pt-14 sm:pt-20">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <h1 className="text-balance font-display text-[clamp(2.35rem,6vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-ink lg:col-span-8">
            Help makes a difference
            <br className="hidden sm:block" /> when it reaches the right door.
          </h1>

          <div className="lg:col-span-4 lg:pb-1">
            <p className="max-w-[42ch] text-[15px] leading-[1.7] text-ink-soft">
              From a local shopkeeper to a university fund, we bring open calls,
              urgent needs and volunteering posts onto one board. Every call is
              run by a verified organization that reports openly on how the
              support is spent.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href="#open-calls"
                className="inline-flex rounded-[2px] bg-ink px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:bg-pine"
              >
                Browse open calls
              </a>
              <Link
                to="/how-it-works"
                className="text-[13px] font-medium text-ink underline decoration-line decoration-1 underline-offset-4 transition-colors hover:decoration-ink"
              >
                How it works
              </Link>
            </div>
          </div>
        </div>

        {/* Board note */}
        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-baseline sm:justify-between">
          {state.status === 'ready' ? (
            <p className="text-[14px] leading-[1.6] text-ink">
              There {campaigns.length === 1 ? 'is' : 'are'}{' '}
              <strong className="font-semibold">{campaigns.length} open {campaigns.length === 1 ? 'call' : 'calls'}</strong>{' '}
              on the board; {urgentCount} {urgentCount === 1 ? 'is' : 'are'} closing this week.
            </p>
          ) : state.status === 'loading' ? (
            <p className="flex items-center gap-3 text-[14px] text-ink-soft">
              <span
                aria-hidden="true"
                className="cardboard inline-block h-4 w-72 max-w-full rounded-[2px] align-middle"
              />
              <span className="sr-only">Loading board summary…</span>
            </p>
          ) : (
            <p className="text-[14px] text-brick">The board summary could not be loaded.</p>
          )}
          <p className="text-[12px] tabular-nums text-ink-soft">
            Updated 19 December 2026
          </p>
        </div>
      </section>

      {/* Board */}
      <section
        id="open-calls"
        aria-labelledby="calls-heading"
        className="scroll-mt-28 border-t border-line pt-8"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="calls-heading"
            className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-ink"
          >
            Open calls
          </h2>

          <div
            role="group"
            aria-label="Filter by call type"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {FILTERS.map((filter) => {
              const isActive = filter === activeFilter
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(filter)}
                  className={[
                    'border-b-2 pb-1 text-[14px] transition-colors',
                    isActive
                      ? 'border-ink font-semibold text-ink'
                      : 'border-transparent text-ink-soft hover:border-line hover:text-ink',
                  ].join(' ')}
                >
                  {filter}
                  {state.status === 'ready' && (
                    <sup className="ml-1 text-[10.5px] font-medium tabular-nums text-ink-soft">
                      {countFor(filter)}
                    </sup>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {state.status === 'loading' && <CardSkeletonGrid count={6} />}

        {state.status === 'error' && (
          <div
            role="alert"
            className="mt-6 flex flex-col items-start gap-4 border border-brick/40 bg-card px-6 py-8 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-[14px] font-semibold text-ink">Could not load calls</p>
              <p className="mt-1 text-[13px] text-ink-soft">{state.message}</p>
            </div>
            <button type="button" onClick={reload} className={primaryButtonClass}>
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' &&
          (visibleCampaigns.length > 0 ? (
            <CampaignGrid campaigns={visibleCampaigns} />
          ) : (
            <p
              role="status"
              className="mt-6 border border-dashed border-line px-6 py-14 text-center text-[14px] text-ink-soft"
            >
              There are no open calls of this type right now. New calls are
              usually added to the board at the start of the week.
            </p>
          ))}

        {state.status === 'ready' && (
          <p className="sr-only" aria-live="polite">
            {visibleCampaigns.length} {visibleCampaigns.length === 1 ? 'call' : 'calls'} listed.
          </p>
        )}
      </section>

      {/* Closing — the only solid colour block on the page */}
      <section className="mt-14 bg-pine px-6 py-9 text-paper sm:px-9 sm:py-10">
        <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
              Have an open call? Let’s pin it to the board.
            </h2>
            <p className="mt-3 max-w-[48ch] text-[14px] leading-[1.65] text-paper/75">
              We review your submission and publish it within two working days.
              Posting is free; in return we ask you to share a spending summary
              for every call.
            </p>
          </div>
          <Link
            to={user ? '/open-call' : '/institutions'}
            className="inline-flex shrink-0 self-start rounded-[2px] border border-paper/40 px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-pine sm:self-auto"
          >
            {user ? 'Open a call' : 'Apply as an organization'}
          </Link>
        </div>
      </section>
    </div>
  )
}
