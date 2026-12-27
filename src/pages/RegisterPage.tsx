import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { inputClass, labelClass, primaryButtonClass } from '../lib/campaignMeta'
import { ROLE_DESCRIPTIONS } from '../lib/pledges'
import type { UserRole } from '../types'

type SignupRole = Exclude<UserRole, 'admin'>

interface Fields {
  role: SignupRole
  name: string
  organization: string
  email: string
  password: string
  confirm: string
}

type FieldErrors = Partial<Record<keyof Fields, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const ROLE_CHOICES: { value: SignupRole; label: string; text: string }[] = [
  {
    value: 'user',
    label: 'User',
    text: 'Donate to campaigns or join to help with them.',
  },
  {
    value: 'organization',
    label: 'Organization',
    text: 'Provide campaigns and deliver aid to recipients.',
  },
  {
    value: 'recipient',
    label: 'Recipient',
    text: 'Receive help or donations assigned by an organization or admin.',
  },
]

function validate(fields: Fields): FieldErrors {
  const errors: FieldErrors = {}
  if (fields.name.trim().length < 2) errors.name = 'Enter your full name.'
  if (fields.role === 'organization' && fields.organization.trim().length < 2) {
    errors.organization = 'Enter the organization name (at least 2 characters).'
  }
  if (!EMAIL_RE.test(fields.email.trim())) errors.email = 'Enter a valid email address.'
  if (fields.password.length < 8) errors.password = 'Password must be at least 8 characters.'
  if (fields.confirm !== fields.password) errors.confirm = 'Passwords do not match.'
  return errors
}

function fieldClass(hasError: boolean) {
  return hasError ? inputClass.replace('border-line', 'border-brick/60') : inputClass
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [fields, setFields] = useState<Fields>({
    role: 'user',
    name: '',
    organization: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const found = validate(fields)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await register({
        role: fields.role,
        name: fields.name.trim(),
        email: fields.email.trim(),
        password: fields.password,
        organization: fields.organization.trim(),
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Could not create the account. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (key: keyof Fields) =>
    errors[key] ? (
      <p id={`${key}-error`} className="mt-1.5 text-[12px] text-brick">
        {errors[key]}
      </p>
    ) : null

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-16 lg:py-20">
      <section aria-labelledby="register-heading">
        <h1
          id="register-heading"
          className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink"
        >
          Join the board.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
          Choose how you want to take part: donate or volunteer, publish
          campaigns for an organization, or receive help as a recipient.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 max-w-md space-y-5">
          {formError && (
            <div
              role="alert"
              className="border border-brick/45 bg-brick/[0.06] px-4 py-3 text-[13px] leading-[1.5] text-brick"
            >
              {formError}
            </div>
          )}

          {/* Role */}
          <fieldset>
            <legend className={labelClass}>Account type</legend>
            <div className="mt-2 space-y-2">
              {ROLE_CHOICES.map((choice) => {
                const active = fields.role === choice.value
                return (
                  <label key={choice.value} className="block cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value={choice.value}
                      checked={active}
                      onChange={() => update('role', choice.value)}
                      className="peer sr-only"
                    />
                    <span
                      className={[
                        'flex items-start gap-3 rounded-[2px] border px-4 py-3 transition-colors',
                        active
                          ? 'border-ink bg-card'
                          : 'border-line bg-card/60 hover:border-ink/35',
                        'peer-focus-visible:ring-2 peer-focus-visible:ring-pine peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-paper',
                      ].join(' ')}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          'mt-1 size-2.5 shrink-0 rounded-full border',
                          active ? 'border-ink bg-ink' : 'border-ink/35 bg-transparent',
                        ].join(' ')}
                      />
                      <span>
                        <span className="block text-[13px] font-semibold text-ink">
                          {choice.label}
                        </span>
                        <span className="mt-0.5 block text-[12px] leading-[1.55] text-ink-soft">
                          {choice.text}
                        </span>
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
            <p className="mt-2 text-[12px] leading-[1.6] text-ink-soft">
              {ROLE_DESCRIPTIONS[fields.role]}
            </p>
          </fieldset>

          <div>
            <label htmlFor="name" className={labelClass}>
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={fields.name}
              onChange={(event) => update('name', event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={fieldClass(Boolean(errors.name))}
            />
            {fieldError('name')}
          </div>

          <div>
            <label htmlFor="organization" className={labelClass}>
              Organization or initiative{' '}
              {fields.role !== 'organization' && (
                <span className="font-normal text-ink-soft">(optional)</span>
              )}
            </label>
            <input
              id="organization"
              name="organization"
              type="text"
              autoComplete="organization"
              placeholder="e.g. Maple Street Solidarity Association"
              value={fields.organization}
              onChange={(event) => update('organization', event.target.value)}
              aria-invalid={Boolean(errors.organization)}
              aria-describedby={errors.organization ? 'organization-error' : undefined}
              className={fieldClass(Boolean(errors.organization))}
            />
            {fieldError('organization')}
            <p className="mt-1.5 text-[12px] text-ink-soft">
              {fields.role === 'organization'
                ? 'Shown as the organization name on the campaigns you submit.'
                : 'Optional; only used if you later publish as an organization.'}
            </p>
          </div>

          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@organization.org"
              value={fields.email}
              onChange={(event) => update('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={fieldClass(Boolean(errors.email))}
            />
            {fieldError('email')}
          </div>

          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={fields.password}
              onChange={(event) => update('password', event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className={fieldClass(Boolean(errors.password))}
            />
            {fieldError('password')}
          </div>

          <div>
            <label htmlFor="confirm" className={labelClass}>
              Password (again)
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={fields.confirm}
              onChange={(event) => update('confirm', event.target.value)}
              aria-invalid={Boolean(errors.confirm)}
              aria-describedby={errors.confirm ? 'confirm-error' : undefined}
              className={fieldClass(Boolean(errors.confirm))}
            />
            {fieldError('confirm')}
          </div>

          <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-[13px] text-ink-soft">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
          >
            Log in
          </Link>
        </p>
      </section>

      <aside className="flex flex-col justify-between gap-8 bg-pine p-8 text-paper sm:p-10">
        <p className="font-display text-[clamp(1.5rem,2.6vw,1.9rem)] font-semibold leading-[1.16] tracking-[-0.02em]">
          One account, one role on the board.
        </p>
        <ul className="list-disc space-y-2.5 border-t border-paper/20 pl-4 text-[13px] leading-[1.6] text-paper/80 marker:text-paper/40">
          <li>
            <span className="font-semibold text-paper">User</span> - donate to campaigns or join to
            help with them.
          </li>
          <li>
            <span className="font-semibold text-paper">Organization</span> - provide campaigns; an
            admin reviews each one before it is pinned to the board.
          </li>
          <li>
            <span className="font-semibold text-paper">Recipient</span> - receive the help or
            donations assigned by an organization or admin.
          </li>
        </ul>
      </aside>
    </div>
  )
}
