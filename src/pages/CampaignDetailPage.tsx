import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ApiError, api } from '../lib/api'
import { formatPublished } from '../lib/deadline'
import {
  INK_BY_CATEGORY,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../lib/campaignMeta'
import {
  CAMPAIGN_STATUS_LABELS,
  ROLE_LABELS,
  statusPillClass,
} from '../lib/pledges'
import type { Campaign, CampaignResponse } from '../types'

type DetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaign: Campaign }

function DetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <span className="sr-only">Loading call…</span>
      <div aria-hidden="true" className="cardboard relative h-3.5 w-28 overflow-hidden rounded-[2px]">
        <span className="board-sweep absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      </div>

      <div aria-hidden="true" className="mt-8 flex items-center gap-3">
        <span className="cardboard size-2" />
        <span className="cardboard h-3 w-24 rounded-[1px]" />
        <span className="cardboard ml-4 h-3 w-28 rounded-[1px]" />
      </div>

      <div aria-hidden="true" className="mt-5 space-y-3">
        <div className="cardboard h-10 w-[88%] max-w-2xl rounded-[2px] sm:h-12" />
        <div className="cardboard h-10 w-[58%] max-w-xl rounded-[2px] sm:h-12" />
      </div>

      <div aria-hidden="true" className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="cardboard h-4 w-full rounded-[1px]" />
          <div className="cardboard h-4 w-[94%] rounded-[1px]" />
          <div className="cardboard h-4 w-[70%] rounded-[1px]" />
          <div className="pt-4">
            <div className="cardboard h-4 w-[98%] rounded-[1px]" />
            <div className="cardboard mt-3 h-4 w-[91%] rounded-[1px]" />
            <div className="cardboard mt-3 h-4 w-[84%] rounded-[1px]" />
            <div className="cardboard mt-3 h-4 w-[46%] rounded-[1px]" />
          </div>
        </div>
        <div className="cardboard relative h-80 overflow-hidden rounded-[3px] border border-[#bfc2b5] lg:col-span-5">
          <span className="board-sweep absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
        </div>
      </div>
    </div>
  )
}

export function CampaignDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  // Pledge form (User role) for an approved call
  const [showForm, setShowForm] = useState(false)
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [pledgeError, setPledgeError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [pledged, setPledged] = useState(false)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    setShowForm(false)
    setAmount('')
    setMessage('')
    setPledgeError(null)
    setPledged(false)

    api<CampaignResponse>(`/api/campaigns/${encodeURIComponent(id ?? '')}`)
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', campaign: data.campaign })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 404) {
          setState({ status: 'not-found' })
        } else {
          setState({
            status: 'error',
            message:
              error instanceof ApiError
                ? error.message
                : 'Could not load this call. Please try again.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [id, attempt])

  async function handlePledgeSubmit(event: FormEvent<HTMLFormElement>, campaign: Campaign) {
    event.preventDefault()
    setPledgeError(null)
    const kind = campaign.badge.label === 'Volunteering' ? 'volunteer' : 'donation'

    if (kind === 'donation') {
      const parsed = Number(amount)
      if (!amount.trim() || !Number.isFinite(parsed) || parsed <= 0) {
        setPledgeError('Enter a donation amount greater than zero.')
        return
      }
    }

    setSubmitting(true)
    try {
      await api(`/api/campaigns/${campaign.id}/pledges`, {
        method: 'POST',
        body: {
          amount: kind === 'donation' ? Number(amount) : null,
          message: message.trim(),
        },
      })
      setPledged(true)
      setShowForm(false)
      setAmount('')
      setMessage('')
    } catch (error) {
      setPledgeError(
        error instanceof ApiError ? error.message : 'Could not save your pledge. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (state.status === 'loading') return <DetailSkeleton />

  if (state.status === 'not-found') {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <p className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
          This call is not on the board.
        </p>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
          It may have been removed, was never published, or is still waiting
          for review. You can browse the current calls on the board instead.
        </p>
        <Link
          to="/#open-calls"
          className="mt-7 inline-flex rounded-[2px] bg-ink px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:bg-pine"
        >
          Back to all calls
        </Link>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div role="alert" className="max-w-xl border border-brick/40 bg-card px-6 py-7">
          <p className="text-[14px] font-semibold text-ink">Could not load the call</p>
          <p className="mt-1 text-[13px] text-ink-soft">{state.message}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className={`${primaryButtonClass} mt-5`}
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  const { campaign } = state
  const category = campaign.badge.label
  const paragraphs = campaign.details.split(/\n{2,}/).filter(Boolean)
  const isOwner = user?.role === 'organization' && campaign.createdBy === user.id
  const pledgeKind = category === 'Volunteering' ? 'volunteer' : 'donation'
  const loginNext = `/login?next=${encodeURIComponent(`/open-call/${campaign.id}`)}`

  return (
    <article className="mx-auto max-w-6xl px-5 pb-4 pt-10 sm:px-8">
      <Link
        to="/#open-calls"
        className="inline-flex items-center gap-2 rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden="true">←</span> All calls
      </Link>

      {/* Owner / admin view of a call that is not on the public board yet */}
      {campaign.status !== 'approved' && (
        <div
          role="status"
          className={[
            'mt-6 flex flex-col gap-3 rounded-[3px] border px-5 py-4 sm:flex-row sm:items-center sm:justify-between',
            campaign.status === 'pending'
              ? 'border-marigold/70 bg-marigold/10'
              : 'border-brick/45 bg-brick/[0.06]',
          ].join(' ')}
        >
          <div>
            <span
              className={`inline-flex rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] ${statusPillClass[campaign.status]}`}
            >
              {CAMPAIGN_STATUS_LABELS[campaign.status]}
            </span>
            <p className="mt-2 max-w-[62ch] text-[13px] leading-[1.65] text-ink">
              {campaign.status === 'pending'
                ? 'This call has been submitted and is waiting for an admin to review it. It is not visible on the public board until it is approved.'
                : 'This call was rejected by an admin and is not on the public board.'}
              {campaign.status === 'rejected' && campaign.reviewNote && (
                <>
                  {' '}
                  <span className="font-medium">Note from the admin:</span> {campaign.reviewNote}
                </>
              )}
            </p>
          </div>
          <Link
            to={user?.role === 'admin' ? '/admin' : '/dashboard'}
            className="shrink-0 self-start rounded-[2px] border border-ink/25 px-3 py-2 text-[12px] font-semibold text-ink transition-colors hover:border-pine hover:bg-pine hover:text-paper sm:self-auto"
          >
            {user?.role === 'admin' ? 'Open the admin desk' : 'Back to my calls'}
          </Link>
        </div>
      )}

      <header className="mt-8 max-w-4xl">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink">
            <span className={`size-2 ${INK_BY_CATEGORY[category]}`} aria-hidden="true" />
            {campaign.badge.label}
          </span>

          {campaign.date.urgent ? (
            <span className="inline-flex -rotate-2 items-center gap-1.5 rounded-[2px] border border-brick/60 px-2 py-1 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-brick">
              <span className="size-1.5 rounded-full bg-brick" aria-hidden="true" />
              {campaign.date.label}
            </span>
          ) : (
            <span className="text-[13px] tabular-nums text-ink-soft">
              {campaign.date.label}
            </span>
          )}
        </div>

        <h1 className="mt-5 text-balance font-display text-[clamp(2rem,4.8vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
          {campaign.title}
        </h1>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <p className="text-[17px] leading-[1.7] text-ink">{campaign.description}</p>

          {paragraphs.length > 0 && (
            <div className="mt-6 space-y-5 text-[15px] leading-[1.78] text-ink-soft">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )}

          <p className="mt-8 border-t border-line pt-5 text-[13px] leading-[1.65] text-ink-soft">
            This call is run by {campaign.organization}. Every call is reviewed
            by NearAid before it is pinned to the board; when the call closes, a
            spending summary is shared on this page.
          </p>
        </div>

        <aside aria-label="Call details" className="lg:col-span-5">
          <div className="rounded-[3px] border border-line bg-card">
            <dl className="divide-y divide-line/80 px-6 text-[13px]">
              {[
                { label: 'Organization', value: campaign.organization },
                { label: 'Location', value: campaign.location },
                { label: 'Type', value: category },
                {
                  label: 'Deadline',
                  value: campaign.date.iso ? campaign.date.label : 'Ongoing',
                },
                { label: 'Added to the board', value: formatPublished(campaign.createdAt) },
              ].map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-6 py-3.5">
                  <dt className="shrink-0 text-ink-soft">{row.label}</dt>
                  <dd className="text-right font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>

            {/* Perforated action strip */}
            <div className="relative border-t border-dashed border-line px-6 pb-6 pt-6">
              <span
                className="absolute -left-1.5 -top-1.5 size-3 rounded-full bg-paper"
                aria-hidden="true"
              />
              <span
                className="absolute -right-1.5 -top-1.5 size-3 rounded-full bg-paper"
                aria-hidden="true"
              />
              {campaign.status !== 'approved' ? (
                <p className="text-center text-[12px] leading-[1.6] text-ink-soft">
                  {campaign.action.label === 'Volunteer' ? 'Volunteer sign-ups' : 'Donations'} open
                  once the call is approved.
                </p>
              ) : !user ? (
                <>
                  <Link to={loginNext} className={`${primaryButtonClass} w-full py-3`}>
                    Log in to {campaign.action.label.toLowerCase()}
                  </Link>
                  <p className="mt-3 text-center text-[12px] leading-[1.6] text-ink-soft">
                    Use a User account to {pledgeKind === 'volunteer' ? 'sign up' : 'pledge a donation'}.
                  </p>
                </>
              ) : user.role === 'user' ? (
                pledged ? (
                  <div role="status" aria-live="polite" className="text-center">
                    <p className="text-[13px] font-semibold text-pine-deep">
                      {pledgeKind === 'volunteer'
                        ? 'Thank you — your volunteer sign-up is recorded.'
                        : 'Thank you — your donation pledge is recorded.'}
                    </p>
                    <p className="mt-1.5 text-[12px] leading-[1.6] text-ink-soft">
                      The organization will deliver the aid to a recipient. You
                      can follow the status in your dashboard.
                    </p>
                    <Link
                      to="/dashboard"
                      className="mt-3 inline-flex rounded-[2px] border border-ink/25 px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-pine hover:bg-pine hover:text-paper"
                    >
                      View my pledges
                    </Link>
                  </div>
                ) : !showForm ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowForm(true)}
                      className={`${primaryButtonClass} w-full py-3`}
                    >
                      {campaign.action.label}
                    </button>
                    <p className="mt-3 text-center text-[12px] leading-[1.6] text-ink-soft">
                      {pledgeKind === 'volunteer'
                        ? 'Sign up to help with this call. Your name and email are shared with the organization.'
                        : 'Record a donation pledge. The organization and an admin can see it and assign the aid to a recipient.'}
                    </p>
                  </>
                ) : (
                  <form onSubmit={(event) => handlePledgeSubmit(event, campaign)} noValidate>
                    <p className="text-[13px] font-semibold text-ink">
                      {pledgeKind === 'volunteer' ? 'Sign up to volunteer' : 'Make a donation pledge'}
                    </p>

                    {pledgeError && (
                      <div
                        role="alert"
                        className="mt-3 border border-brick/45 bg-brick/[0.06] px-3 py-2 text-[12px] leading-[1.5] text-brick"
                      >
                        {pledgeError}
                      </div>
                    )}

                    {pledgeKind === 'donation' && (
                      <div className="mt-3">
                        <label htmlFor="pledge-amount" className={labelClass}>
                          Amount (₺)
                        </label>
                        <input
                          id="pledge-amount"
                          name="amount"
                          type="number"
                          inputMode="decimal"
                          min="1"
                          step="0.01"
                          placeholder="e.g. 250"
                          value={amount}
                          onChange={(event) => setAmount(event.target.value)}
                          className={inputClass}
                        />
                      </div>
                    )}

                    <div className="mt-3">
                      <label htmlFor="pledge-message" className={labelClass}>
                        Message{' '}
                        <span className="font-normal text-ink-soft">(optional)</span>
                      </label>
                      <textarea
                        id="pledge-message"
                        name="message"
                        rows={3}
                        maxLength={500}
                        placeholder={
                          pledgeKind === 'volunteer'
                            ? 'When can you help, and how would you like to support?'
                            : 'Anything you want the organization to know?'
                        }
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        className={`${inputClass} resize-y leading-[1.6]`}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="submit" disabled={submitting} className={primaryButtonClass}>
                        {submitting
                          ? 'Saving…'
                          : pledgeKind === 'volunteer'
                            ? 'Sign up'
                            : 'Pledge donation'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false)
                          setPledgeError(null)
                        }}
                        disabled={submitting}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="mt-3 text-[12px] leading-[1.6] text-ink-soft">
                      This records a pledge in the platform; no payment is taken here.
                    </p>
                  </form>
                )
              ) : isOwner ? (
                <>
                  <Link to="/dashboard" className={`${primaryButtonClass} w-full py-3`}>
                    Manage pledges
                  </Link>
                  <p className="mt-3 text-center text-[12px] leading-[1.6] text-ink-soft">
                    This is your call. Pledges and recipient delivery are handled
                    from your dashboard.
                  </p>
                </>
              ) : user.role === 'admin' ? (
                <>
                  <Link to="/admin" className={`${primaryButtonClass} w-full py-3`}>
                    Open the admin desk
                  </Link>
                  <p className="mt-3 text-center text-[12px] leading-[1.6] text-ink-soft">
                    Admins review calls and can mark pledges delivered.
                  </p>
                </>
              ) : (
                <p className="text-center text-[12px] leading-[1.6] text-ink-soft">
                  Only User accounts can {campaign.action.label.toLowerCase()}. You are signed in as
                  a {ROLE_LABELS[user.role].toLowerCase()} account.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </article>
  )
}
