import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import { CardView } from '../components/CardView'
import { ApiError, api } from '../lib/api'
import {
  INK_BY_CATEGORY,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../lib/campaignMeta'
import { formatPublished } from '../lib/deadline'
import { ROLE_LABELS, formatDateTime } from '../lib/pledges'
import type {
  AdminUser,
  AdminUsersResponse,
  Campaign,
  CampaignResponse,
  CampaignsResponse,
} from '../types'

type PendingState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaigns: Campaign[]; users: AdminUser[] }

type Decision = 'approve' | 'reject'

function SessionSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <span className="sr-only">Checking your session…</span>
      <div aria-hidden="true" className="cardboard h-8 w-56 rounded-[2px]" />
      <div aria-hidden="true" className="cardboard mt-6 h-64 w-full rounded-[3px]" />
    </div>
  )
}

function RolePill({ role }: { role: AdminUser['role'] }) {
  const tone: Record<AdminUser['role'], string> = {
    admin: 'border-brick/55 bg-brick/[0.08] text-brick',
    organization: 'border-pine/50 bg-pine/[0.08] text-pine-deep',
    user: 'border-indigo/45 bg-indigo/[0.08] text-indigo',
    recipient: 'border-marigold bg-marigold/15 text-ink',
  }
  return (
    <span
      className={`inline-flex shrink-0 rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] ${tone[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  )
}

/* ------------------------------------------------------------- admin login */

function AdminLogin() {
  const { user, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Enter your admin email and password.')
      return
    }

    setSubmitting(true)
    try {
      const loggedIn = await login(email, password)
      if (loggedIn.role !== 'admin') {
        setPassword('')
        setError('This account does not have admin access. Sign in with an admin account.')
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-16 lg:py-20">
      <section aria-labelledby="admin-login-heading">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Admin</p>
        <h1
          id="admin-login-heading"
          className="mt-2 font-display text-[clamp(2rem,4.5vw,3.1rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink"
        >
          Call confirmations.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
          Sign in with an admin account to review calls that have been submitted
          for confirmation before they appear on the board.
        </p>

        {user && (
          <p className="mt-6 max-w-md border-l-2 border-brick bg-brick/[0.06] px-4 py-3 text-[13px] leading-[1.6] text-brick">
            You are signed in as {user.name} ({user.email}), which is a{' '}
            {ROLE_LABELS[user.role].toLowerCase()} account. Admin access requires
            an admin account.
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
            <label htmlFor="admin-email" className={labelClass}>
              Admin email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="admin@nearaid.org"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="admin-password" className={labelClass}>
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-pressed={showPassword}
                aria-controls="admin-password"
                className="rounded-[2px] text-[12px] font-medium text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
              >
                {showPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>
            <input
              id="admin-password"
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
            {submitting ? 'Signing in…' : 'Sign in as admin'}
          </button>
        </form>
      </section>

      <aside className="flex flex-col justify-between gap-8 bg-pine p-8 text-paper sm:p-10">
        <p className="font-display text-[clamp(1.5rem,2.6vw,1.9rem)] font-semibold leading-[1.16] tracking-[-0.02em]">
          Every call is read by a person before it is pinned to the board.
        </p>
        <ul className="list-disc space-y-2.5 border-t border-paper/20 pl-4 text-[13px] leading-[1.6] text-paper/80 marker:text-paper/40">
          <li>New submissions wait in this queue.</li>
          <li>Approving publishes the call on the board immediately.</li>
          <li>Rejected calls stay hidden and are kept for the record.</li>
        </ul>
      </aside>
    </div>
  )
}

/* -------------------------------------------------------- pending call card */

function PendingCallCard({
  campaign,
  note,
  busyAction,
  disabled,
  error,
  onNoteChange,
  onDecide,
}: {
  campaign: Campaign
  note: string
  busyAction: Decision | null
  disabled: boolean
  error: string | null
  onNoteChange: (value: string) => void
  onDecide: (action: Decision) => void
}) {
  const paragraphs = campaign.details.split(/\n{2,}/).filter(Boolean)
  const titleId = `pending-title-${campaign.id}`

  const callFacts = [
    { label: 'Organization', value: campaign.organization },
    { label: 'Location', value: campaign.location },
    { label: 'Type', value: campaign.badge.label },
    { label: 'Deadline', value: campaign.date.iso ? campaign.date.label : 'Ongoing' },
  ]
  const submitterFacts = [
    { label: 'Submitted by', value: campaign.ownerName || 'Unknown account' },
    { label: 'Email', value: campaign.ownerEmail || '—' },
    { label: 'Organization on account', value: campaign.ownerOrganization || '—' },
  ]

  return (
    <article aria-labelledby={titleId} className="rounded-[3px] border border-line bg-card">
      {/* Top strip: type, submission date and queue stamp */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-6 py-4 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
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
          <span className="text-[12px] tabular-nums text-ink-soft">Call #{campaign.id}</span>
        </div>

        <span className="inline-flex shrink-0 -rotate-2 items-center gap-1.5 rounded-[2px] border border-ink/40 px-2 py-1 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-ink">
          <span className="size-1.5 rounded-full bg-marigold" aria-hidden="true" />
          Awaiting confirmation
        </span>
      </div>

      <div className="grid gap-8 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:px-8">
        <div className="min-w-0">
          <h3
            id={titleId}
            className="text-balance font-display text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-ink"
          >
            {campaign.title}
          </h3>

          <p className="mt-4 text-[15px] leading-[1.7] text-ink">{campaign.description}</p>

          {paragraphs.length > 0 ? (
            <div className="mt-4 space-y-4 text-[14px] leading-[1.75] text-ink-soft">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[14px] leading-[1.75] text-ink-soft">
              No extra details were provided.
            </p>
          )}

          <div className="mt-7 grid gap-6 border-t border-line pt-5 sm:grid-cols-2">
            <dl className="space-y-2.5 text-[13px]">
              {callFacts.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4">
                  <dt className="shrink-0 text-ink-soft">{row.label}</dt>
                  <dd className="min-w-0 break-words text-right font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
            <dl className="space-y-2.5 text-[13px]">
              {submitterFacts.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4">
                  <dt className="shrink-0 text-ink-soft">{row.label}</dt>
                  <dd className="min-w-0 break-words text-right font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <aside aria-label={`Card preview for ${campaign.title}`} className="lg:self-start">
          <p className="text-[12px] font-medium text-ink-soft">Preview on the board</p>
          <div inert aria-hidden="true" className="mt-3 select-none">
            <CardView
              badge={campaign.badge}
              date={campaign.date}
              title={campaign.title}
              description={campaign.description}
              location={campaign.location}
              organization={campaign.organization}
              action={{ label: campaign.action.label, href: '#' }}
            />
          </div>
        </aside>
      </div>

      {/* Decision strip */}
      <div className="border-t border-dashed border-line px-6 py-5 lg:px-8">
        <div className="max-w-2xl">
          <label htmlFor={`review-note-${campaign.id}`} className={`${labelClass} text-[12px]`}>
            Review note{' '}
            <span className="font-normal text-ink-soft">
              (optional; shown to the organization if rejected)
            </span>
          </label>
          <textarea
            id={`review-note-${campaign.id}`}
            rows={2}
            maxLength={500}
            placeholder="e.g. Please add the drop-off address before we publish this call."
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            disabled={disabled}
            className={`${inputClass} resize-y leading-[1.6] disabled:opacity-60`}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 border border-brick/45 bg-brick/[0.06] px-4 py-3 text-[13px] leading-[1.6] text-brick"
          >
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onDecide('approve')}
            disabled={disabled}
            className={primaryButtonClass}
          >
            {busyAction === 'approve' ? 'Approving…' : 'Approve and publish'}
          </button>
          <button
            type="button"
            onClick={() => onDecide('reject')}
            disabled={disabled}
            className={`${secondaryButtonClass} hover:border-brick hover:bg-brick hover:text-paper`}
          >
            {busyAction === 'reject' ? 'Rejecting…' : 'Reject'}
          </button>
          <p className="text-[12px] leading-[1.6] text-ink-soft sm:ml-2">
            Approving adds the call to the board immediately.
          </p>
        </div>
      </div>
    </article>
  )
}

/* ---------------------------------------------------------- review screen */

function AdminReview() {
  const { logout } = useAuth()
  const [state, setState] = useState<PendingState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState<{ id: number; action: Decision } | null>(null)
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })

    Promise.all([
      api<CampaignsResponse>('/api/admin/campaigns?status=pending'),
      api<AdminUsersResponse>('/api/admin/users'),
    ])
      .then(([campaignsData, usersData]) => {
        if (cancelled) return
        setState({ status: 'ready', campaigns: campaignsData.campaigns, users: usersData.users })
        setNotes(
          Object.fromEntries(campaignsData.campaigns.map((c) => [c.id, c.reviewNote ?? ''])),
        )
      })
      .catch(async (error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          await logout()
          return
        }
        setState({
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Could not load the confirmation queue. Please try again.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [attempt, logout])

  const reload = useCallback(() => {
    setActionError(null)
    setAttempt((n) => n + 1)
  }, [])

  async function decide(campaign: Campaign, action: Decision) {
    if (busy) return
    const note = (notes[campaign.id] ?? '').trim()
    setBusy({ id: campaign.id, action })
    setActionError(null)
    setAnnouncement('')

    try {
      await api<CampaignResponse>(`/api/admin/campaigns/${campaign.id}`, {
        method: 'PATCH',
        body: { action, note },
      })
      setState((current) =>
        current.status === 'ready'
          ? {
              ...current,
              campaigns: current.campaigns.filter((item) => item.id !== campaign.id),
            }
          : current,
      )
      setAnnouncement(
        action === 'approve'
          ? `“${campaign.title}” was approved and is now on the board.`
          : `“${campaign.title}” was rejected and stays hidden from the board.`,
      )
    } catch (error: unknown) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        await logout()
        return
      }
      setActionError({
        id: campaign.id,
        message:
          error instanceof ApiError
            ? error.message
            : 'Could not save the decision. Please try again.',
      })
    } finally {
      setBusy(null)
    }
  }

  const pending = state.status === 'ready' ? state.campaigns : []
  const users = state.status === 'ready' ? state.users : []
  const organizationCount = users.filter((account) => account.role === 'organization').length

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <header className="max-w-2xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
          Admin
        </p>
        <h1 className="mt-2 font-display text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
          Call confirmations
        </h1>
        <p className="mt-3 text-[15px] leading-[1.7] text-ink-soft">
          Review newly submitted calls before they go on the board. Approving
          publishes the call right away; rejecting keeps it hidden.
        </p>
      </header>

      <section aria-labelledby="pending-heading" className="mt-9 border-t border-line pt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="pending-heading"
            className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-ink"
          >
            Waiting for confirmation
          </h2>
          {state.status === 'ready' && (
            <p className="text-[12px] tabular-nums text-ink-soft">
              {pending.length} pending {pending.length === 1 ? 'call' : 'calls'}
            </p>
          )}
        </div>

        <p role="status" aria-live="polite" className="mt-4 text-[13px] leading-[1.6] text-pine">
          {announcement}
        </p>

        {state.status === 'loading' && (
          <div role="status" aria-busy="true" className="mt-6 space-y-6">
            <span className="sr-only">Loading pending calls…</span>
            {Array.from({ length: 2 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="rounded-[3px] border border-line bg-card p-6"
              >
                <div className="cardboard h-4 w-40 rounded-[1px]" />
                <div className="cardboard mt-5 h-8 w-2/3 rounded-[2px]" />
                <div className="cardboard mt-4 h-4 w-full rounded-[1px]" />
                <div className="cardboard mt-2 h-4 w-5/6 rounded-[1px]" />
                <div className="mt-6 flex gap-3">
                  <div className="cardboard h-10 w-44 rounded-[2px]" />
                  <div className="cardboard h-10 w-24 rounded-[2px]" />
                </div>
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
              <p className="text-[14px] font-semibold text-ink">
                Could not load the confirmation queue
              </p>
              <p className="mt-1 text-[13px] text-ink-soft">{state.message}</p>
            </div>
            <button type="button" onClick={reload} className={primaryButtonClass}>
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && pending.length === 0 && (
          <p
            role="status"
            className="mt-6 border border-dashed border-line px-6 py-14 text-center text-[14px] text-ink-soft"
          >
            No calls are waiting for confirmation.
          </p>
        )}

        {state.status === 'ready' && pending.length > 0 && (
          <div className="mt-6 space-y-7">
            {pending.map((campaign) => (
              <PendingCallCard
                key={campaign.id}
                campaign={campaign}
                note={notes[campaign.id] ?? ''}
                busyAction={busy?.id === campaign.id ? busy.action : null}
                disabled={busy !== null}
                error={actionError?.id === campaign.id ? actionError.message : null}
                onNoteChange={(value) => {
                  setNotes((current) => ({ ...current, [campaign.id]: value }))
                  setActionError(null)
                }}
                onDecide={(action) => decide(campaign, action)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Accounts: read-only overview of every registered account */}
      {state.status === 'ready' && (
        <section aria-labelledby="accounts-heading" className="mt-14 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2
              id="accounts-heading"
              className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-ink"
            >
              Accounts
            </h2>
            <p className="text-[12px] text-ink-soft">
              {users.length} {users.length === 1 ? 'account' : 'accounts'} ·{' '}
              {organizationCount} {organizationCount === 1 ? 'organization' : 'organizations'}
            </p>
          </div>

          <div className="mt-6 overflow-x-auto border border-line bg-card">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <caption className="sr-only">
                All registered accounts with their role and organization
              </caption>
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.08em] text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Email</th>
                  <th scope="col" className="px-4 py-3 font-medium">Role</th>
                  <th scope="col" className="px-4 py-3 font-medium">Organization</th>
                  <th scope="col" className="px-4 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account.id} className="border-b border-line/70 last:border-b-0">
                    <td className="px-4 py-3 font-medium text-ink">{account.name}</td>
                    <td className="px-4 py-3 text-ink-soft">{account.email}</td>
                    <td className="px-4 py-3">
                      <RolePill role={account.role} />
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{account.organization || '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft">
                      {formatDateTime(account.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------- page */

export function AdminPage() {
  const { user, ready } = useAuth()

  if (!ready) return <SessionSkeleton />
  if (!user || user.role !== 'admin') return <AdminLogin />
  return <AdminReview />
}
