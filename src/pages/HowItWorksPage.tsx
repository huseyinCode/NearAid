import { Link } from 'react-router-dom'

const STEPS = [
  {
    title: 'Pick a call from the board',
    text: 'Look at the type, location and deadline on each card to find the call that suits you. Urgent calls carry a red stamp; calls whose deadline has passed are marked as expired.',
  },
  {
    title: 'Read the details on the call’s page',
    text: 'Each call has its own page describing what is being collected, where it will be delivered and which items are accepted. The name and location of the organization running the call are there too.',
  },
  {
    title: 'Give through the organization’s own channel',
    text: 'The platform does not collect donations or take a commission; it points you straight to the organization running the call. When the call closes, a spending summary is shared on the call’s page.',
  },
]

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-12 sm:px-8 sm:pt-16">
      <header className="max-w-3xl">
        <h1 className="text-balance font-display text-[clamp(2.1rem,5vw,3.4rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-ink">
          How does a call reach the board, and how do you take part?
        </h1>
        <p className="mt-5 max-w-[58ch] text-[15px] leading-[1.7] text-ink-soft">
          NearAid is not a middleman; it works as a board. The three steps below
          apply both to people who want to give and to organizations publishing
          calls.
        </p>
      </header>

      <ol className="mt-12 border-t border-line">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="grid gap-3 border-b border-line py-8 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-8 sm:py-10"
          >
            <span
              aria-hidden="true"
              className="font-display text-[2.6rem] font-semibold leading-none tracking-[-0.04em] text-pine/35"
            >
              {String(index + 1).padStart(2, '0')}
            </span>
            <div>
              <h2 className="font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                <span className="sr-only">Step {index + 1}: </span>
                {step.title}
              </h2>
              <p className="mt-2 max-w-[62ch] text-[15px] leading-[1.75] text-ink-soft">
                {step.text}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14 grid gap-8 bg-pine px-6 py-9 text-paper sm:px-9 sm:py-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
            Want to pin a call to the board?
          </h2>
          <p className="mt-3 max-w-[52ch] text-[14px] leading-[1.65] text-paper/75">
            Create an account and publish your call. An organization name is not
            required; individuals opening a volunteering call can be on the
            board too. Posting is free — the only ask is a short spending
            summary once the call closes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
          <Link
            to="/open-call"
            className="inline-flex rounded-[2px] border border-paper/40 px-4 py-2.5 text-[13px] font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-pine"
          >
            Open a call
          </Link>
          <Link
            to="/institutions"
            className="inline-flex rounded-[2px] px-4 py-2.5 text-[13px] font-semibold text-paper/80 underline decoration-paper/30 underline-offset-4 transition-colors hover:text-paper hover:decoration-paper"
          >
            See the organizations
          </Link>
        </div>
      </section>
    </div>
  )
}
