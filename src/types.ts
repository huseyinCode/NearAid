export type CampaignCategory = 'Campaign' | 'Urgent Need' | 'Volunteering'

/** Card ink; drives the colour of the category marker and the deadline stamp. */
export type CardTone = 'pine' | 'brick' | 'indigo'

export type UserRole = 'user' | 'organization' | 'recipient' | 'admin'

export type CampaignStatus = 'pending' | 'approved' | 'rejected'

export type PledgeKind = 'donation' | 'volunteer'

export type PledgeStatus = 'pledged' | 'delivered'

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
  status: CampaignStatus
  reviewNote: string
  createdBy: number | null
  ownerName?: string
  ownerEmail?: string
  ownerOrganization?: string
}

export interface User {
  id: number
  name: string
  email: string
  organization: string
  role: UserRole
}

export interface Pledge {
  id: number
  campaignId: number
  campaignTitle: string
  organization: string
  campaignStatus: CampaignStatus
  donorName: string
  donorEmail: string
  kind: PledgeKind
  amount: number | null
  message: string
  status: PledgeStatus
  recipientId: number | null
  recipientName: string | null
  recipientEmail: string | null
  createdAt: string
  deliveredAt: string | null
}

export interface RecipientOption {
  id: number
  name: string
  email: string
}

export interface AdminUser {
  id: number
  name: string
  email: string
  organization: string
  role: UserRole
  createdAt: string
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

export interface PledgesResponse {
  pledges: Pledge[]
}

export interface PledgeResponse {
  pledge: Pledge
}

export interface RecipientsResponse {
  recipients: RecipientOption[]
}

export interface AdminUsersResponse {
  users: AdminUser[]
}
