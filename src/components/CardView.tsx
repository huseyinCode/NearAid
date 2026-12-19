import type { ReactNode } from 'react'
import type { CardTone } from '../types'

export type { CardTone }

export interface CardViewProps {
  /** Top left: category / tag. */
  badge: {
    label: string
    tone: CardTone
  }
  /** Top right: deadline; upcoming dates are printed as a stamp. */
  date: {
    label: string
    urgent?: boolean
  }
  title: string
  description: string
  location: string
  /** Organization / initiative shown below the location. */
  organization: string
  action: {
    label: string
    href: string
  }
  className?: string
  children?: ReactNode
}

const inkStyles: Record<CardTone, string> = {
  pine: 'bg-pine',
  brick: 'bg-brick',
  indigo: 'bg-indigo',
}

/**
 * Community board card — looks like a printed call slip pinned to the board.
 *
 * Hierarchy: category ink → title → summary → perforation → location/organization + action.
 * Height: `h-full` + `flex-col`; the bottom strip sits on the base via `mt-auto`, so
 * slips in the same grid row stay aligned regardless of text length.
 */
export function CardView({
  badge,
  date,
  title,
  description,
  location,
  organization,
  action,
  className = '',
  children,
}: CardViewProps) {
  return (
    <article
      className={[
        'group relative flex h-full flex-col rounded-[3px] border border-line bg-card',
        'transition-[transform,box-shadow,border-color] duration-300 ease-out',
        'hover:-translate-y-1 hover:border-ink/35',
        'hover:shadow-[5px_5px_0_-1px_rgba(20,69,59,0.14)]',
        'has-[a:focus-visible]:border-ink/45',
        'motion-reduce:transform-none motion-reduce:transition-none',
        className,
      ].join(' ')}
    >
      {/* Top row: category marker + deadline / stamp */}
      <div className="flex items-start justify-between gap-4 px-6 pt-5">
        <span className="inline-flex items-start gap-2 pt-0.5 text-[12px] font-semibold leading-[1.3] text-ink">
          <span
            className={`mt-[3px] size-2 shrink-0 ${inkStyles[badge.tone]}`}
            aria-hidden="true"
          />
          {badge.label}
        </span>

        {date.urgent ? (
          <span className="inline-flex shrink-0 -rotate-2 items-center gap-1.5 rounded-[2px] border border-brick/60 px-2 py-1 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-brick">
            <span className="size-1.5 rounded-full bg-brick" aria-hidden="true" />
            {date.label}
          </span>
        ) : (
          <span className="shrink-0 pt-0.5 text-[12px] tabular-nums text-ink-soft">
            {date.label}
          </span>
        )}
      </div>

      {/* Title: fixed two-line area */}
      <h3 className="mt-4 line-clamp-2 max-h-[2.36em] min-h-[2.36em] px-6 font-display text-[1.24rem] font-semibold leading-[1.18] tracking-[-0.015em] text-ink">
        {title}
      </h3>

      {/* Summary: clamped to three lines (clamp + max-height fallback) */}
      <p className="clamp-desc mt-2 line-clamp-3 overflow-hidden px-6 pb-6 text-[14px] text-ink-soft">
        {description}
      </p>

      {children}

      {/* Perforated bottom strip */}
      <div className="mt-auto">
        <div className="relative border-t border-dashed border-line">
          {/* Ticket notches: cut into the edge line */}
          <span
            className="absolute -left-1.5 -top-1.5 size-3 rounded-full bg-paper"
            aria-hidden="true"
          />
          <span
            className="absolute -right-1.5 -top-1.5 size-3 rounded-full bg-paper"
            aria-hidden="true"
          />

          <div className="flex items-end justify-between gap-4 px-6 pb-5 pt-5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">{location}</p>
              <p className="mt-0.5 truncate text-[12px] text-ink-soft">
                {organization}
              </p>
            </div>

            {/* The action makes the whole card clickable (stretched link). */}
            <a
              href={action.href}
              className="inline-flex shrink-0 items-center rounded-[2px] border border-ink/25 px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors duration-200 after:absolute after:inset-0 after:content-[''] hover:border-pine hover:bg-pine hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {action.label}
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}
