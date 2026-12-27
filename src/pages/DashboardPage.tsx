import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ApiError, api } from '../lib/api'
import { inputClass, labelClass, primaryButtonClass } from '../lib/campaignMeta'
import {
  CAMPAIGN_STATUS_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  formatDateTime,
  pledgeHeadline,
  pledgeStatusLabel,
  statusPillClass,
} from '../lib/pledges'
import type {
  Campaign,
  CampaignStatus,
  Pledge,
  PledgeResponse,
  PledgesResponse,
  RecipientOption,
  RecipientsResponse,
} from '../types'

/* ------------------------------------------------------------- shared UI */

function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="cardboard h-9 w-64 max-w-full rounded-[2px]" />
      <div aria-hidden="true" className="cardboard mt-3 h-4 w-96 max-w-full rounded-[1px]" />
      <div aria-hidden="true" className="cardboard mt-8 h-40 w-full rounded-[3px]" />
      <div aria-hidden="true" className="cardboard mt-4 h-40 w-full rounded-[3px]" />
    </div>
  )
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mt-6 flex flex-col items-start gap-4 border border-brick/40 bg-card px-6 py-7 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-[14px] font-semibold text-ink">Could not load this page</p>
        <p className="mt-1 text-[13px] text-ink-soft">{message}</p>
      </div>
      <button type="button" onClick={onRetry} className={primaryButtonClass}>
        Try again
      </button>
    </div>
  )
}

function StatusPill({ status, label }: { status: keyof typeof statusPillClass; label: string }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] ${statusPillClass[status]}`}
    >
      {label}
    </span>
  )
}

function SectionHeading({
  id,
  title,
  note,
}: {
  id: string
  title: string
  note?: string
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
      <h2
        id={id}
        className="font-display text-[1.45rem] font-semibold leading-none tracking-[-0.025em] text-ink"
      >
        {title}
      </h2>
      {note && <p className="text-[12px] text-ink-soft">{note}</p>}
    </div>
  )
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

/* ---------------------------------------------------------------- User */

function UserDashboard() {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; pledges: Pledge[] }
  >({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    api<PledgesResponse>('/api/pledges/mine')
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', pledges: data.pledges })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: errorMessage(error, 'Could not load your pledges. Please try again.'),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  if (state.status === 'loading') return <PageSkeleton label="Loading your pledges…" />
  if (state.status === 'error') {
    return <ErrorPanel message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
  }

  const total = state.pledges.reduce((sum, p) => sum + (p.amount ?? 0), 0)

  return (
    <div className="mt-10 space-y-12">
      <section aria-labelledby="my-pledges-heading">
        <SectionHeading
          id="my-pledges-heading"
          title="My pledges"
          note={`${state.pledges.length} ${state.pledges.length === 1 ? 'pledge' : 'pledges'}${
            total > 0 ? ` · ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(total)} pledged in total` : ''
          }`}
        />

        {state.pledges.length === 0 ? (
          <div className="mt-6 border border-dashed border-line px-6 py-12 text-center">
            <p className="text-[14px] text-ink-soft">
              You have not donated or signed up to volunteer yet.
            </p>
            <Link
              to="/#open-calls"
              className={`${primaryButtonClass} mt-5`}
            >
              Browse open calls
            </Link>
          </div>
        ) : (
          <ul className="mt-6 border-t border-line">
            {state.pledges.map((pledge) => (
              <li key={pledge.id} className="border-b border-line py-5">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0">
                    <p className="font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                      {pledgeHeadline(pledge)}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-soft">
                      {pledge.campaignStatus === 'approved' ? (
                        <Link
                          to={`/open-call/${pledge.campaignId}`}
                          className="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
                        >
                          {pledge.campaignTitle}
                        </Link>
                      ) : (
                        <span className="font-medium text-ink">{pledge.campaignTitle}</span>
                      )}{' '}
                      · {pledge.organization}
                    </p>
                  </div>
                  <StatusPill status={pledge.status} label={pledgeStatusLabel[pledge.status]} />
                </div>

                <p className="mt-2 text-[12px] text-ink-soft">
                  {pledge.kind === 'volunteer' ? 'Signed up' : 'Pledged'} on{' '}
                  {formatDateTime(pledge.createdAt)}
                </p>

                {pledge.message && (
                  <p className="mt-2 max-w-[70ch] border-l-2 border-line pl-3 text-[13px] leading-[1.65] text-ink-soft">
                    “{pledge.message}”
                  </p>
                )}

                {pledge.status === 'delivered' && pledge.recipientName && (
                  <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 border border-pine/25 bg-pine/[0.05] px-3 py-2 text-[12px] leading-[1.6] text-pine-deep">
                    <span className="font-semibold">Delivered</span> to {pledge.recipientName}
                    {pledge.deliveredAt && (
                      <span className="text-ink-soft">on {formatDateTime(pledge.deliveredAt)}</span>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/* -------------------------------------------------------- Organization */

function OrganizationDashboard() {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | {
        status: 'ready'
        campaigns: Campaign[]
        pledges: Pledge[]
        recipients: RecipientOption[]
      }
  >({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [chosen, setChosen] = useState<Record<number, string>>({})
  const [delivering, setDelivering] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [deliveredNotice, setDeliveredNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    Promise.all([
      api<{ campaigns: Campaign[] }>('/api/campaigns/mine'),
      api<PledgesResponse>('/api/pledges/manage'),
      api<RecipientsResponse>('/api/users/recipients'),
    ])
      .then(([campaignsData, pledgesData, recipientsData]) => {
        if (cancelled) return
        setState({
          status: 'ready',
          campaigns: campaignsData.campaigns,
          pledges: pledgesData.pledges,
          recipients: recipientsData.recipients,
        })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: errorMessage(error, 'Could not load your calls. Please try again.'),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const deliver = useCallback(async (pledge: Pledge) => {
    const recipientId = Number(chosen[pledge.id])
    if (!recipientId) {
      setActionError('Choose a recipient account first.')
      return
    }
    setActionError(null)
    setDeliveredNotice(null)
    setDelivering(pledge.id)
    try {
      const data = await api<PledgeResponse>(`/api/pledges/${pledge.id}/deliver`, {
        method: 'PATCH',
        body: { recipientId },
      })
      setState((current) => {
        if (current.status !== 'ready') return current
        return {
          ...current,
          pledges: current.pledges.map((item) => (item.id === pledge.id ? data.pledge : item)),
        }
      })
      setDeliveredNotice(
        `${pledgeHeadline(pledge)} marked as delivered to ${data.pledge.recipientName ?? 'the recipient'}.`,
      )
    } catch (error) {
      setActionError(errorMessage(error, 'Could not mark this pledge as delivered. Please try again.'))
    } finally {
      setDelivering(null)
    }
  }, [chosen])

  if (state.status === 'loading') return <PageSkeleton label="Loading your calls and pledges…" />
  if (state.status === 'error') {
    return <ErrorPanel message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
  }

  const { campaigns, pledges, recipients } = state
  const countFor = (status: CampaignStatus) =>
    campaigns.filter((campaign) => campaign.status === status).length
  const pendingPledges = pledges.filter((pledge) => pledge.status === 'pledged')
  const deliveredPledges = pledges.filter((pledge) => pledge.status === 'delivered')

  return (
    <div className="mt-10 space-y-12">
      {/* My calls */}
      <section aria-labelledby="my-calls-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            id="my-calls-heading"
            title="My calls"
            note={`${campaigns.length} total · ${countFor('pending')} pending · ${countFor('approved')} approved · ${countFor('rejected')} rejected`}
          />
          <Link to="/open-call" className={`${primaryButtonClass} shrink-0 self-start sm:self-auto`}>
            Open a new call
          </Link>
        </div>

        {campaigns.length === 0 ? (
          <div className="mt-6 border border-dashed border-line px-6 py-12 text-center">
            <p className="text-[14px] text-ink-soft">
              You have not submitted any calls yet. Open a call and an admin
              will review it before it appears on the board.
            </p>
            <Link to="/open-call" className={`${primaryButtonClass} mt-5`}>
              Open a call
            </Link>
          </div>
        ) : (
          <ul className="mt-6 border-t border-line">
            {campaigns.map((campaign) => (
              <li
                key={campaign.id}
                className="flex flex-col gap-3 border-b border-line py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill
                      status={campaign.status}
                      label={CAMPAIGN_STATUS_LABELS[campaign.status]}
                    />
                    <span className="text-[12px] text-ink-soft">
                      {campaign.badge.label} · {campaign.location} · {campaign.date.label}
                    </span>
                  </div>
                  <p className="mt-2 font-display text-[1.2rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                    <Link
                      to={`/open-call/${campaign.id}`}
                      className="underline decoration-line decoration-1 underline-offset-4 transition-colors hover:decoration-ink"
                    >
                      {campaign.title}
                    </Link>
                  </p>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-[1.65] text-ink-soft">
                    {campaign.description}
                  </p>
                  {campaign.status === 'rejected' && campaign.reviewNote && (
                    <p className="mt-2 max-w-[70ch] border-l-2 border-brick/60 pl-3 text-[12px] leading-[1.6] text-brick">
                      <span className="font-semibold">Admin note:</span> {campaign.reviewNote}
                    </p>
                  )}
                </div>
                <p className="shrink-0 text-[12px] text-ink-soft">
                  Submitted {formatDateTime(campaign.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pledges */}
      <section aria-labelledby="pledges-heading">
        <SectionHeading
          id="pledges-heading"
          title="Pledges to deliver"
          note={`${pendingPledges.length} waiting · ${deliveredPledges.length} delivered`}
        />

        {(actionError || deliveredNotice) && (
          <div
            role={actionError ? 'alert' : 'status'}
            className={[
              'mt-5 border px-4 py-3 text-[13px] leading-[1.6]',
              actionError
                ? 'border-brick/45 bg-brick/[0.06] text-brick'
                : 'border-pine/35 bg-pine/[0.06] text-pine-deep',
            ].join(' ')}
          >
            {actionError ?? deliveredNotice}
          </div>
        )}

        {pledges.length === 0 ? (
          <p className="mt-6 border border-dashed border-line px-6 py-12 text-center text-[14px] text-ink-soft">
            No pledges yet. When a User donates or signs up to volunteer on one
            of your approved calls, it appears here.
          </p>
        ) : (
          <ul className="mt-6 border-t border-line">
            {pledges.map((pledge) => (
              <li key={pledge.id} className="border-b border-line py-5">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={pledge.status} label={pledgeStatusLabel[pledge.status]} />
                      <span className="font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {pledgeHeadline(pledge)}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-ink-soft">
                      From <span className="font-medium text-ink">{pledge.donorName}</span> (
                      {pledge.donorEmail}) ·{' '}
                      <Link
                        to={`/open-call/${pledge.campaignId}`}
                        className="underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
                      >
                        {pledge.campaignTitle}
                      </Link>
                    </p>
                    <p className="mt-1 text-[12px] text-ink-soft">
                      {pledge.kind === 'volunteer' ? 'Signed up' : 'Pledged'} on{' '}
                      {formatDateTime(pledge.createdAt)}
                    </p>
                  </div>
                </div>

                {pledge.message && (
                  <p className="mt-2 max-w-[70ch] border-l-2 border-line pl-3 text-[13px] leading-[1.65] text-ink-soft">
                    “{pledge.message}”
                  </p>
                )}

                {pledge.status === 'pledged' ? (
                  <div className="mt-4 flex flex-col gap-2 rounded-[2px] border border-line bg-paper/60 px-4 py-3 sm:flex-row sm:items-end sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`recipient-${pledge.id}`}
                        className={`${labelClass} text-[12px]`}
                      >
                        Deliver to recipient
                      </label>
                      {recipients.length === 0 ? (
                        <p className="mt-1 text-[12px] leading-[1.6] text-ink-soft">
                          No recipient accounts exist yet. A recipient needs to
                          register first.
                        </p>
                      ) : (
                        <select
                          id={`recipient-${pledge.id}`}
                          value={chosen[pledge.id] ?? ''}
                          onChange={(event) => {
                            setChosen((current) => ({
                              ...current,
                              [pledge.id]: event.target.value,
                            }))
                            setActionError(null)
                            setDeliveredNotice(null)
                          }}
                          className={`${inputClass} mt-1 py-2`}
                        >
                          <option value="">Choose a recipient…</option>
                          {recipients.map((recipient) => (
                            <option key={recipient.id} value={recipient.id}>
                              {recipient.name} ({recipient.email})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deliver(pledge)}
                      disabled={delivering === pledge.id || recipients.length === 0}
                      className={`${primaryButtonClass} shrink-0`}
                    >
                      {delivering === pledge.id ? 'Delivering…' : 'Mark as delivered'}
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 inline-flex flex-wrap items-center gap-x-2 border border-pine/25 bg-pine/[0.05] px-3 py-2 text-[12px] leading-[1.6] text-pine-deep">
                    <span className="font-semibold">Delivered</span> to {pledge.recipientName}
                    {pledge.recipientEmail && (
                      <span className="text-ink-soft">({pledge.recipientEmail})</span>
                    )}
                    {pledge.deliveredAt && (
                      <span className="text-ink-soft">on {formatDateTime(pledge.deliveredAt)}</span>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/* ----------------------------------------------------------- Recipient */

function RecipientDashboard() {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; pledges: Pledge[] }
  >({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    api<PledgesResponse>('/api/pledges/received')
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', pledges: data.pledges })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: errorMessage(error, 'Could not load your received aid. Please try again.'),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  if (state.status === 'loading') return <PageSkeleton label="Loading received aid…" />
  if (state.status === 'error') {
    return <ErrorPanel message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
  }

  const total = state.pledges.reduce((sum, p) => sum + (p.amount ?? 0), 0)

  return (
    <div className="mt-10">
      <SectionHeading
        id="aid-received-heading"
        title="Aid received"
        note={`${state.pledges.length} ${state.pledges.length === 1 ? 'delivery' : 'deliveries'}${
          total > 0 ? ` · ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(total)} in donations` : ''
        }`}
      />

      {state.pledges.length === 0 ? (
        <div className="mt-6 border border-dashed border-line px-6 py-12 text-center">
          <p className="max-w-[52ch] mx-auto text-[14px] leading-[1.7] text-ink-soft">
            No aid has been assigned to your account yet. When an organization
            or a NearAid admin marks a pledge as delivered to you, it appears
            here.
          </p>
        </div>
      ) : (
        <ul className="mt-6 border-t border-line">
          {state.pledges.map((pledge) => (
            <li key={pledge.id} className="border-b border-line py-5">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                    {pledgeHeadline(pledge)}
                  </p>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    From <span className="font-medium text-ink">{pledge.organization}</span> for{' '}
                    <span className="font-medium text-ink">{pledge.campaignTitle}</span>
                  </p>
                </div>
                <StatusPill status="delivered" label="Received" />
              </div>
              <p className="mt-2 text-[12px] text-ink-soft">
                Delivered on {formatDateTime(pledge.deliveredAt)}
                {pledge.donorName && ` · Pledge by ${pledge.donorName}`}
              </p>
              {pledge.message && (
                <p className="mt-2 max-w-[70ch] border-l-2 border-line pl-3 text-[13px] leading-[1.65] text-ink-soft">
                  “{pledge.message}”
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ----------------------------------------------------------- Page shell */

const HEADINGS: Record<Exclude<keyof typeof ROLE_LABELS, 'admin'>, { title: string; text: string }> = {
  user: {
    title: 'Your pledges',
    text: 'Donate to campaigns or join to help with them; follow your pledges here.',
  },
  organization: {
    title: 'Organization desk',
    text: 'Provide campaigns for the board and deliver the pledges they receive to recipients.',
  },
  recipient: {
    title: 'Recipient desk',
    text: 'See the help or donations that organizations and admins have assigned to you.',
  },
}

export function DashboardPage() {
  const { user } = useAuth()

  if (!user) return null
  if (user.role === 'admin') return <Navigate to="/admin" replace />

  const role = user.role
  const heading = HEADINGS[role]

  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-12 sm:px-8 sm:pt-16">
      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-[2px] border border-ink/25 px-2 py-1 text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] text-ink">
            {ROLE_LABELS[role]}
          </span>
          <span className="text-[12px] text-ink-soft">{ROLE_DESCRIPTIONS[role]}</span>
        </div>
        <h1 className="mt-4 text-balance font-display text-[clamp(2.1rem,5vw,3.2rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-ink">
          {heading.title}
        </h1>
        <p className="mt-4 max-w-[56ch] text-[15px] leading-[1.7] text-ink-soft">{heading.text}</p>
      </header>

      {role === 'user' && <UserDashboard />}
      {role === 'organization' && <OrganizationDashboard />}
      {role === 'recipient' && <RecipientDashboard />}
    </div>
  )
}
