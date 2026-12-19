/**
 * Grey cardboard loading cards.
 *
 * Mimics the exact skeleton of the real `CardView`: meta row, two-line title,
 * three-line summary, perforation line and location + action at the bottom.
 * Cards are hidden from screen readers; the grid as a whole announces a single
 * status message ("Loading calls…").
 */

const TITLE_BARS = ['w-[88%]', 'w-[58%]']
const DESC_BARS = ['w-full', 'w-[93%]', 'w-[64%]']

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="cardboard relative flex h-full flex-col overflow-hidden rounded-[3px] border border-[#bfc2b5]"
    >
      {/* Meta row */}
      <div className="flex items-start justify-between gap-4 px-6 pt-5">
        <div className="flex items-start gap-2 pt-0.5">
          <span className="cardboard-line mt-[3px] size-2 shrink-0" />
          <span className="cardboard-line h-3 w-16 rounded-[1px]" />
        </div>
        <span className="cardboard-line h-3 w-24 rounded-[1px]" />
      </div>

      {/* Title: two lines */}
      <div className="mt-4 space-y-[5px] px-6" style={{ minHeight: '2.36em' }}>
        {TITLE_BARS.map((width) => (
          <span key={width} className={`cardboard-line block h-[18px] rounded-[1px] ${width}`} />
        ))}
      </div>

      {/* Summary: three lines */}
      <div className="mt-2.5 space-y-2 px-6 pb-6">
        {DESC_BARS.map((width) => (
          <span key={width} className={`cardboard-line block h-[9px] rounded-[1px] ${width}`} />
        ))}
      </div>

      {/* Perforated bottom strip */}
      <div className="mt-auto">
        <div className="relative border-t border-dashed border-[#a9ad9f]">
          <span
            className="absolute -left-1.5 -top-1.5 size-3 rounded-full bg-paper"
            aria-hidden="true"
          />
          <span
            className="absolute -right-1.5 -top-1.5 size-3 rounded-full bg-paper"
            aria-hidden="true"
          />
          <div className="flex items-end justify-between gap-4 px-6 pb-5 pt-5">
            <div className="space-y-2">
              <span className="cardboard-line block h-3 w-24 rounded-[1px]" />
              <span className="cardboard-line block h-2.5 w-20 rounded-[1px]" />
            </div>
            <span className="cardboard-line block h-8 w-[78px] rounded-[2px]" />
          </div>
        </div>
      </div>

      {/* Light sweeping across the cardboard */}
      <span className="board-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
    </div>
  )
}

interface CardSkeletonGridProps {
  count?: number
  /** Override the wrapper classes (defaults to the same grid as the real cards). */
  className?: string
}

export function CardSkeletonGrid({
  count = 6,
  className = 'mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6',
}: CardSkeletonGridProps) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">Loading calls…</span>
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  )
}
