import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ApiError, api } from '../lib/api'
import {
  INK_BY_CATEGORY,
  primaryButtonClass,
  secondaryButtonClass,
} from '../lib/campaignMeta'
import { formatPublished } from '../lib/deadline'
import type { Campaign, CampaignStatus, CampaignsResponse } from '../types'

type CallsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaigns: Campaign[] }

const STATUS_META: Record<
  CampaignStatus,
  { label: string; stamp: string; dot: string }
> = {
  pending: {
    label: 'Pending review',
    stamp: 'border-ink/40 text-ink',
    dot: 'bg-marigold',
  },
  approved: {
    label: 'Approved',
    stamp: 'border-pine/50 text-pine',
    dot: 'bg-pine',
  },
  rejected: {
    label: 'Rejected',
    stamp: 'border-brick/55 text-brick',
    dot: 'bg-brick',
  },
}

const ROLE_LABEL: Record<string, string> = {
  user: 'User',
  organization: 'Organization',
  recipient: 'Recipient',
  admin: 'Admin',
}

function CallsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mt-6 border-t border-line">
      <span className="sr-only">Loading your calls…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="border-b border-line py-5"
        >
          <div className="cardboard h-3 w-36 rounded-[1px]" />
          <div className="cardboard mt-3 h-6 w-2/3 max-w-md rounded-[2px]" />
          <div className="cardboard mt-3 h-3 w-48 rounded-[1px]" />
        </div>
      ))}
    </div>
  )
}

export function AccountPage() {
  const { user } = useAuth()
  const isOrganization = user?.role === 'organization'

  const [state, setState] = useState<CallsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isOrganization) return
    let cancelled = false
    setState({ status: 'loading' })

    api<CampaignsResponse>('/api/campaigns/mine')
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', campaigns: data.campaigns })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState({
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Could not load your calls. Please try again.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [attempt, isOrganization])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  const campaigns = state.status === 'ready' ? state.campaigns : []
  const pendingCount = campaigns.filter((campaign) => campaign.status === 'pending').length

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden="true">←</span> Back to the board
      </Link>

      <header className="mt-6 max-w-2xl">
        <h1 className="font-display text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
          Your calls
        </h1>
        <p className="mt-3 text-[15px] leading-[1.7] text-ink-soft">
          Every call you submit is reviewed by an admin before it appears on the
          board. Follow the status of your submissions here.
        </p>
      </header>

      {!isOrganization ? (
        <section className="mt-8 max-w-2xl">
          <div className="border border-dashed border-line px-6 py-8">
            <p className="text-[14px] font-semibold text-ink">
              Calls are opened by organization accounts
            </p>
            <p className="mt-2 text-[14px] leading-[1.7] text-ink-soft">
              You are signed in as {user?.name} with a{' '}
              {ROLE_LABEL[user?.role ?? ''] ?? user?.role} account. Only
              organization accounts can submit calls to the board, so there are
              no calls to track on this account.
            </p>
            <Link to="/" className={`${secondaryButtonClass} mt-6`}>
              Back to the board
            </Link>
          </div>
        </section>
      ) : (
        <section aria-labelledby="your-calls-heading" className="mt-9 border-t border-line pt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
            <h2
              id="your-calls-heading"
              className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-ink"
            >
              Submitted calls
            </h2>
            {state.status === 'ready' && campaigns.length > 0 && (
              <p className="text-[12px] text-ink-soft">
                {campaigns.length} {campaigns.length === 1 ? 'call' : 'calls'}
                {pendingCount > 0 &&
                  ` · ${pendingCount} waiting for confirmation`}
              </p>
            )}
          </div>

          {state.status === 'loading' && <CallsSkeleton />}

          {state.status === 'error' && (
            <div
              role="alert"
              className="mt-6 flex flex-col items-start gap-4 border border-brick/40 bg-card px-6 py-8 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-[14px] font-semibold text-ink">Could not load your calls</p>
                <p className="mt-1 text-[13px] text-ink-soft">{state.message}</p>
              </div>
              <button type="button" onClick={reload} className={primaryButtonClass}>
                Try again
              </button>
            </div>
          )}

          {state.status === 'ready' && campaigns.length === 0 && (
            <div className="mt-6 border border-dashed border-line px-6 py-12 text-center">
              <p className="text-[14px] text-ink-soft">
                You have not submitted a call yet.
              </p>
              <Link to="/open-call" className={`${primaryButtonClass} mt-5`}>
                Open a call
              </Link>
            </div>
          )}

          {state.status === 'ready' && campaigns.length > 0 && (
            <ul className="mt-6 border-t border-line">
              {campaigns.map((campaign) => {
                const status = STATUS_META[campaign.status]
                return (
                  <li key={campaign.id} className="border-b border-line py-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink">
                            <span
                              className={`size-2 ${INK_BY_CATEGORY[campaign.badge.label]}`}
                              aria-hidden="true"
                            />
                            {campaign.badge.label}
                          </span>
                          <span className="text-[12px] tabular-nums text-ink-soft">
                            Submitted {formatPublished(campaign.createdAt)}
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-[1.2rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                          {campaign.title}
                        </h3>
                        <p className="mt-1 text-[13px] leading-[1.6] text-ink-soft">
                          {campaign.location} · {campaign.organization}
                        </p>

                        {campaign.status === 'pending' && (
                          <p className="mt-2 text-[13px] leading-[1.6] text-ink-soft">
                            Waiting for an admin to confirm this call. It is not
                            on the board yet.
                          </p>
                        )}

                        {campaign.status === 'rejected' && (
                          <p className="mt-2 border-l-2 border-brick/50 pl-3 text-[13px] leading-[1.6] text-ink-soft">
                            {campaign.reviewNote ? (
                              <>
                                <span className="font-medium text-ink">Review note:</span>{' '}
                                {campaign.reviewNote}
                              </>
                            ) : (
                              'This call was not confirmed and is not shown on the board.'
                            )}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                        <span
                          className={`inline-flex shrink-0 -rotate-2 items-center gap-1.5 rounded-[2px] border px-2 py-1 text-[10px] font-bold uppercase leading-none tracking-[0.12em] ${status.stamp}`}
                        >
                          <span className={`size-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                          {status.label}
                        </span>

                        {campaign.status === 'approved' && (
                          <Link
                            to={`/open-call/${campaign.id}`}
                            className="text-[13px] font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
                          >
                            View on the board →
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
