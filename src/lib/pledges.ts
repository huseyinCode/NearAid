import type { CampaignStatus, Pledge, UserRole } from '../types'

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'User',
  organization: 'Organization',
  recipient: 'Recipient',
  admin: 'Admin',
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  user: 'Can donate to campaigns or join to help with them.',
  organization: 'Provides campaigns and delivers aid to recipients.',
  recipient: 'Receives help or donations assigned by an organization or admin.',
  admin: 'Reviews campaigns before they appear on the board.',
}

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
}

/** Formats a pledge amount with the Turkish lira sign. */
export function formatMoney(amount: number | null): string {
  if (amount === null || amount === undefined) return ''
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `₺${amount}`
  }
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** Turns a SQLite UTC timestamp ("2026-12-15 21:35:58") into a readable date and time. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const normalized = value.includes('T') ? value : value.replace(' ', 'T') + 'Z'
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return value
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${hours}:${minutes}`
}

/** Human label for a pledge row: "Donation of ₺500" or "Volunteer sign-up". */
export function pledgeHeadline(pledge: Pledge): string {
  if (pledge.kind === 'volunteer') return 'Volunteer sign-up'
  return `Donation of ${formatMoney(pledge.amount)}`
}

export const pledgeStatusLabel: Record<Pledge['status'], string> = {
  pledged: 'Pledged',
  delivered: 'Delivered',
}

/** Shared status pill classes, kept small and ink-coloured like the board stamps. */
export const statusPillClass: Record<CampaignStatus | Pledge['status'], string> = {
  pending: 'border-marigold bg-marigold/15 text-ink',
  approved: 'border-pine/50 bg-pine/[0.08] text-pine-deep',
  rejected: 'border-brick/55 bg-brick/[0.08] text-brick',
  pledged: 'border-indigo/45 bg-indigo/[0.08] text-indigo',
  delivered: 'border-pine/50 bg-pine/[0.08] text-pine-deep',
}
