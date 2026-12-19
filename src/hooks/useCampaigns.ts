import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from '../lib/api'
import type { Campaign, CampaignsResponse } from '../types'

export type CampaignsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaigns: Campaign[] }

/** Fetches all open calls on the board; call `reload` to fetch again. */
export function useCampaigns() {
  const [state, setState] = useState<CampaignsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    api<CampaignsResponse>('/api/campaigns')
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', campaigns: data.campaigns })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const message =
          error instanceof ApiError
            ? error.message
            : 'Could not load calls. Please try again.'
        setState({ status: 'error', message })
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const reload = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { state, reload }
}
