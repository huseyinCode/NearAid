import type { CampaignCategory, CardTone } from '../types'

export const CATEGORIES: CampaignCategory[] = ['Campaign', 'Urgent Need', 'Volunteering']

export const TONE_BY_CATEGORY: Record<CampaignCategory, CardTone> = {
  Campaign: 'pine',
  'Urgent Need': 'brick',
  Volunteering: 'indigo',
}

export const ACTION_BY_CATEGORY: Record<CampaignCategory, string> = {
  Campaign: 'Donate',
  'Urgent Need': 'Donate',
  Volunteering: 'Volunteer',
}

export const INK_BY_CATEGORY: Record<CampaignCategory, string> = {
  Campaign: 'bg-pine',
  'Urgent Need': 'bg-brick',
  Volunteering: 'bg-indigo',
}

/* Shared classes for form fields and buttons */

export const labelClass = 'block text-[13px] font-medium text-ink'

export const inputClass = [
  'mt-1.5 w-full rounded-[2px] border border-line bg-card px-3 py-2.5 text-[14px] text-ink',
  'placeholder:text-ink-soft/55 transition-colors',
  'hover:border-ink/30 focus:border-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/30',
].join(' ')

export const primaryButtonClass = [
  'inline-flex items-center justify-center rounded-[2px] bg-pine px-4 py-2.5 text-[13px] font-semibold text-paper',
  'transition-colors hover:bg-pine-deep disabled:cursor-not-allowed disabled:opacity-60',
].join(' ')

export const secondaryButtonClass = [
  'inline-flex items-center justify-center rounded-[2px] border border-ink/25 px-4 py-2.5 text-[13px] font-semibold text-ink',
  'transition-colors hover:border-pine hover:bg-pine hover:text-paper disabled:cursor-not-allowed disabled:opacity-60',
].join(' ')
