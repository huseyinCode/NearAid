export type CampaignCategory = 'Campaign' | 'Urgent Need' | 'Volunteering'

/** Card ink; drives the colour of the category marker and the deadline stamp. */
export type CardTone = 'pine' | 'brick' | 'indigo'

export interface CampaignDate {
  label: string
  urgent: boolean
  /** ISO date (YYYY-MM-DD), or null for calls with no deadline. */
  iso: string | null
}

export interface Campaign {
  id: number
  badge: { label: CampaignCategory; tone: CardTone }
  date: CampaignDate
  title: string
  description: string
  details: string
  location: string
  organization: string
  action: { label: string; href: string }
  createdAt: string
}

export interface User {
  id: number
  name: string
  email: string
  organization: string
}

export interface SessionResponse {
  user: User | null
}

export interface CampaignsResponse {
  campaigns: Campaign[]
}

export interface CampaignResponse {
  campaign: Campaign
}
