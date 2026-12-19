import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
      <p
        aria-hidden="true"
        className="font-display text-[clamp(4rem,12vw,8rem)] font-semibold leading-none tracking-[-0.05em] text-pine/20"
      >
        404
      </p>
      <h1 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
        The page you are looking for is not on the board.
      </h1>
      <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft">
        The address may be mistyped or the page may have moved. You can reach
        the open calls from the board.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex rounded-[2px] bg-ink px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:bg-pine"
      >
        Back to the board
      </Link>
    </div>
  )
}
