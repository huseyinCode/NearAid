import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Campaign } from '../types'
import { CardView } from './CardView'

interface CampaignGridProps {
  campaigns: Campaign[]
}

/**
 * `CardView` stays a pure presentational component with no router dependency
 * (its action is a plain `<a href>`). Here we take over clicks on same-tab
 * internal links and open them with React Router without a page reload; browser
 * behaviours such as Ctrl/Cmd-click for a new tab are preserved untouched.
 */
export function CampaignGrid({ campaigns }: CampaignGridProps) {
  const navigate = useNavigate()

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    const anchor = (event.target as HTMLElement | null)?.closest('a')
    if (!anchor || !event.currentTarget.contains(anchor)) return
    const href = anchor.getAttribute('href')
    if (!href || !href.startsWith('/')) return

    event.preventDefault()
    navigate(href)
  }

  return (
    <div
      onClick={handleClick}
      className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6"
    >
      {campaigns.map((campaign) => (
        <CardView
          key={campaign.id}
          badge={campaign.badge}
          date={campaign.date}
          title={campaign.title}
          description={campaign.description}
          location={campaign.location}
          organization={campaign.organization}
          action={campaign.action}
        />
      ))}
    </div>
  )
}
