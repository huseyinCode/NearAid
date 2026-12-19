import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, api } from '../lib/api'
import { formatPublished } from '../lib/deadline'
import { INK_BY_CATEGORY, primaryButtonClass } from '../lib/campaignMeta'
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
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [pledged, setPledged] = useState(false)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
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

  if (state.status === 'loading') return <DetailSkeleton />

  if (state.status === 'not-found') {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <p className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
          This call is not on the board.
        </p>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
          It may have been removed or was never published. You can browse the
          current calls on the board instead.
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

  return (
    <article className="mx-auto max-w-6xl px-5 pb-4 pt-10 sm:px-8">
      <Link
        to="/#open-calls"
        className="inline-flex items-center gap-2 rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden="true">←</span> All calls
      </Link>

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
            This call is run by {campaign.organization}. Organizations on the
            board are verified; when the call closes, a spending summary is
            shared on this page.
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
              <button
                type="button"
                onClick={() => setPledged(true)}
                className={`${primaryButtonClass} w-full py-3`}
              >
                {campaign.action.label}
              </button>
              <p role="status" aria-live="polite" className="mt-3 text-center text-[12px] leading-[1.6] text-ink-soft">
                {pledged
                  ? 'Thank you. In this demo the next step is not connected; in the real flow you would be sent to the organization’s own page.'
                  : `In this demo, “${campaign.action.label}” is not connected to a live step yet.`}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </article>
  )
}
