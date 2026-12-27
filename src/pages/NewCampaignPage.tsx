import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { CardView } from '../components/CardView'
import { ApiError, api } from '../lib/api'
import { deadlinePreview, todayIso } from '../lib/deadline'
import {
  ACTION_BY_CATEGORY,
  CATEGORIES,
  INK_BY_CATEGORY,
  TONE_BY_CATEGORY,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../lib/campaignMeta'
import { ROLE_LABELS } from '../lib/pledges'
import type { CampaignCategory, CampaignResponse } from '../types'

const LIMITS = { title: 90, summary: 400, details: 1200, location: 60, organization: 80 }

export function NewCampaignPage() {
  const { user } = useAuth()
  const alertRef = useRef<HTMLDivElement>(null)

  const [category, setCategory] = useState<CampaignCategory>('Campaign')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [details, setDetails] = useState('')
  const [location, setLocation] = useState('')
  const [organization, setOrganization] = useState(user?.organization || user?.name || '')
  const [deadline, setDeadline] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  // When the error list appears, move screen reader and keyboard focus to it.
  useEffect(() => {
    if (errors.length > 0) alertRef.current?.focus()
  }, [errors])

  // The confirmation replaces the form on the same page; bring it into view.
  useEffect(() => {
    if (submitted) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [submitted])

  function validate(): string[] {
    const found: string[] = []
    if (title.trim().length < 6) found.push('Title must be at least 6 characters.')
    if (summary.trim().length < 20) found.push('Short summary must be at least 20 characters.')
    if (location.trim().length < 2) found.push('Enter a location (e.g. district, city).')
    if (deadline && deadline < todayIso()) found.push('Deadline cannot be earlier than today.')
    return found
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (found.length > 0) return

    setSubmitting(true)
    try {
      await api<CampaignResponse>('/api/campaigns', {
        method: 'POST',
        body: {
          category,
          title: title.trim(),
          summary: summary.trim(),
          details: details.trim(),
          location: location.trim(),
          organization: organization.trim(),
          deadline: deadline || null,
        },
      })
      setSubmitted(true)
    } catch (err) {
      if (err instanceof ApiError && err.errors.length > 0) setErrors(err.errors)
      else if (err instanceof ApiError) setErrors([err.message])
      else setErrors(['Could not submit the call. Please try again.'])
    } finally {
      setSubmitting(false)
    }
  }

  // Clear the old error list as soon as the user starts fixing a field.
  function acknowledgeEdit() {
    if (errors.length > 0) setErrors([])
  }

  const previewDate = useMemo(() => deadlinePreview(deadline || null), [deadline])
  const preview = {
    badge: { label: category, tone: TONE_BY_CATEGORY[category] },
    date: previewDate,
    title: title.trim() || 'Your call’s title will appear here',
    description:
      summary.trim() ||
      'Your short summary will appear here. As you type you can watch the card take shape in this column; if the summary runs past three lines it is clipped.',
    location: location.trim() || 'Location',
    organization: organization.trim() || 'Organization name',
    action: { label: ACTION_BY_CATEGORY[category], href: '#' },
  }

  const counter = (value: string, limit: number) => (
    <span className="tabular-nums text-ink-soft">
      {value.length}/{limit}
    </span>
  )

  if (submitted) {
    return (
      <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink"
        >
          <span aria-hidden="true">←</span> Back to the board
        </Link>
        <div className="mt-8 max-w-2xl rounded-[3px] border border-line bg-card px-6 py-8 sm:px-9 sm:py-10">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
            Submitted for confirmation
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            Your call is waiting for review.
          </h1>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-[1.7] text-ink-soft">
            Thank you — your call has been sent to the admin team. It is not on
            the board yet; once an admin confirms it, it will appear for
            everyone.
          </p>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-[1.7] text-ink-soft">
            You can follow its status on your calls page.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <Link to="/account" className={primaryButtonClass}>
              View your calls
            </Link>
            <Link to="/" className={secondaryButtonClass}>
              Back to the board
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (user && user.role !== 'organization') {
    return (
      <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-[2px] text-[13px] text-ink-soft transition-colors hover:text-ink"
        >
          <span aria-hidden="true">←</span> Back to the board
        </Link>
        <div className="mt-8 max-w-xl rounded-[3px] border border-line bg-card px-6 py-8 sm:px-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
            {ROLE_LABELS[user.role]} account
          </p>
          <h1 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
            Only organization accounts can open a call.
          </h1>
          <p className="mt-4 max-w-[50ch] text-[15px] leading-[1.7] text-ink-soft">
            Campaigns are provided by organization accounts, and every call is
            reviewed by an admin before it appears on the board. Your dashboard
            has the pages for your role.
          </p>
          <Link to="/dashboard" className={`${primaryButtonClass} mt-6`}>
            Go to your dashboard
          </Link>
        </div>
      </div>
    )
  }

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
          Open a new call
        </h1>
        <p className="mt-3 text-[15px] leading-[1.7] text-ink-soft">
          Once submitted, an admin reviews your call. Approved calls appear on
          the board for everyone; the card on the right is exactly how it will
          look.
        </p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {errors.length > 0 && (
            <div
              ref={alertRef}
              tabIndex={-1}
              role="alert"
              className="border border-brick/45 bg-brick/[0.06] px-4 py-3 text-[13px] leading-[1.6] text-brick focus-visible:outline-none"
            >
              <p className="font-semibold">The call could not be submitted:</p>
              <ul className="mt-1 list-disc pl-4">
                {errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Type */}
          <fieldset>
            <legend className={labelClass}>Call type</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORIES.map((option) => (
                <label key={option} className="cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={option}
                    checked={category === option}
                    onChange={() => {
                      setCategory(option)
                      acknowledgeEdit()
                    }}
                    className="peer sr-only"
                  />
                  <span className="inline-flex items-center gap-2 rounded-[2px] border border-line bg-card px-3 py-2 text-[13px] text-ink-soft transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-checked:[&>span:first-child]:bg-paper peer-hover:border-ink/40 peer-focus-visible:ring-2 peer-focus-visible:ring-pine peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-paper">
                    <span
                      className={`size-2 ${INK_BY_CATEGORY[option]}`}
                      aria-hidden="true"
                    />
                    {option}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-ink-soft">
              The type sets the card’s ink and action label: currently{' '}
              <span className="font-medium text-ink">{ACTION_BY_CATEGORY[category]}</span>.
            </p>
          </fieldset>

          {/* Title */}
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="title" className={labelClass}>
                Title
              </label>
              {counter(title, LIMITS.title)}
            </div>
            <input
              id="title"
              name="title"
              type="text"
              maxLength={LIMITS.title}
              placeholder="e.g. Winter Coat and Boot Drive"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                acknowledgeEdit()
              }}
              className={inputClass}
            />
            <p className="mt-1.5 text-[12px] text-ink-soft">
              Fits on two lines on the card; keep it short and concrete.
            </p>
          </div>

          {/* Summary */}
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="summary" className={labelClass}>
                Short summary
              </label>
              {counter(summary, LIMITS.summary)}
            </div>
            <textarea
              id="summary"
              name="summary"
              rows={3}
              maxLength={LIMITS.summary}
              placeholder="What is being collected, who will receive it, how can people help?"
              value={summary}
              onChange={(event) => {
                setSummary(event.target.value)
                acknowledgeEdit()
              }}
              className={`${inputClass} resize-y leading-[1.6]`}
            />
            <p className="mt-1.5 text-[12px] text-ink-soft">
              Shown on the board card for up to three lines; anything longer is clipped.
            </p>
          </div>

          {/* Details */}
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="details" className={labelClass}>
                Details{' '}
                <span className="font-normal text-ink-soft">(optional)</span>
              </label>
              {counter(details, LIMITS.details)}
            </div>
            <textarea
              id="details"
              name="details"
              rows={5}
              maxLength={LIMITS.details}
              placeholder="Drop-off point, delivery schedule, accepted items…"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              className={`${inputClass} resize-y leading-[1.6]`}
            />
            <p className="mt-1.5 text-[12px] text-ink-soft">
              Shown on the call’s page. Separate paragraphs with a blank line.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Location */}
            <div>
              <label htmlFor="location" className={labelClass}>
                Location
              </label>
              <input
                id="location"
                name="location"
                type="text"
                maxLength={LIMITS.location}
                placeholder="District, city"
                value={location}
                onChange={(event) => {
                  setLocation(event.target.value)
                  acknowledgeEdit()
                }}
                className={inputClass}
              />
            </div>

            {/* Deadline */}
            <div>
              <label htmlFor="deadline" className={labelClass}>
                Deadline{' '}
                <span className="font-normal text-ink-soft">(optional)</span>
              </label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                min={todayIso()}
                value={deadline}
                onChange={(event) => {
                  setDeadline(event.target.value)
                  acknowledgeEdit()
                }}
                className={inputClass}
              />
            </div>
          </div>
          <p className="-mt-3 text-[12px] text-ink-soft">
            Leave it empty and the card reads “Ongoing”. Deadlines seven days
            away or closer are highlighted with a stamp.
          </p>

          {/* Organization */}
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="organization" className={labelClass}>
                Organization or initiative
              </label>
              {counter(organization, LIMITS.organization)}
            </div>
            <input
              id="organization"
              name="organization"
              type="text"
              maxLength={LIMITS.organization}
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <button type="submit" disabled={submitting} className={primaryButtonClass}>
              {submitting ? 'Submitting…' : 'Submit for review'}
            </button>
            <Link to="/" className={secondaryButtonClass}>
              Cancel
            </Link>
          </div>
        </form>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[12px] font-medium text-ink-soft">Preview on the board</p>
          <div inert aria-hidden="true" className="mt-3 select-none">
            <CardView
              badge={preview.badge}
              date={preview.date}
              title={preview.title}
              description={preview.description}
              location={preview.location}
              organization={preview.organization}
              action={preview.action}
            />
          </div>
          <p className="mt-3 text-[12px] leading-[1.6] text-ink-soft">
            The preview is drawn with the real card component, so clipping and
            alignment look exactly as they will on the board.
          </p>
        </aside>
      </div>
    </div>
  )
}
