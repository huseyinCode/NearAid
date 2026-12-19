const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Client-side copy of the server's deadline label logic.
 * Only used for the live card preview on the new-call form; the real labels on
 * the board always come from the server.
 */
export function deadlinePreview(iso: string | null | undefined): {
  label: string
  urgent: boolean
} {
  if (!iso) return { label: 'Ongoing', urgent: false }
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return { label: 'Ongoing', urgent: false }

  const target = new Date(y, m - 1, d, 12)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000)

  if (diff < 0) return { label: 'Date passed', urgent: true }
  if (diff === 0) return { label: 'Last day', urgent: true }
  if (diff <= 7) return { label: diff === 1 ? '1 day left' : `${diff} days left`, urgent: true }
  return { label: `Until ${d} ${MONTHS[m - 1]}`, urgent: false }
}

/** Today's local ISO date (YYYY-MM-DD); used as the `min` value of the date input. */
export function todayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Turns a SQLite UTC timestamp ("2026-12-15 21:35:58") into a readable date. */
export function formatPublished(createdAt: string): string {
  const date = new Date(createdAt.replace(' ', 'T') + 'Z')
  if (Number.isNaN(date.getTime())) return createdAt
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
