import { useId, type ComponentProps } from 'react'
import type { ViewModel } from '../contracts/view'
import { MissionBriefing } from './BriefingArt'

type Props = {
  milestone: NonNullable<ViewModel['milestone']>
  nextChapter?: ComponentProps<typeof MissionBriefing>['chapter']
  returnLabel: string
  onReturn: () => void
}

export function MissionComplete({ milestone, nextChapter, returnLabel, onReturn }: Props) {
  const titleId = useId()

  return <section className="ch-milestone" aria-labelledby={titleId}>
    <header className="ch-milestone-header">
      <h2 id={titleId}><span className="ch-milestone-marker" aria-hidden="true" />{milestone.title}</h2>
      <p className="ch-milestone-summary">{milestone.summary}</p>
    </header>
    <div className="ch-milestone-columns">
      <div className="ch-milestone-col">
        <h3>What you found</h3>
        <ul className="ch-milestone-found">
          {milestone.evidence.map(card =>
            <li key={card.title}><strong>{card.title}</strong><span>{card.text}</span></li>
          )}
        </ul>
      </div>
      {nextChapter ? <MissionBriefing chapter={nextChapter} objective={milestone.nextMission} />
        : milestone.nextMission && <RewardCard text={milestone.nextMission} />}
    </div>
    <button type="button" className="ch-milestone-return" data-testid="milestone-continue" onClick={onReturn}>
      {returnLabel}
    </button>
  </section>
}

/**
 * After the last mission there is no next file: a card shows the reward waiting at home as a wrapped present (nothing
 * inside is shown), with the hint where to find it.
 */
function RewardCard({ text }: { text: string }) {
  return <article className="ch-briefing ch-reward" aria-label="Your reward" data-testid="reward-card">
    <header className="ch-briefing-head"><span className="ch-briefing-dot" aria-hidden="true" />Your reward
      <span className="ch-briefing-secret">From HQ</span></header>
    <svg className="ch-briefing-art" viewBox="0 0 320 180" role="img" aria-label="A wrapped present for Agent Z">
      <defs>
        <radialGradient id="rw-glow" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor="#ffe9a6" stopOpacity=".45" /><stop offset="1" stopColor="#24324d" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="320" height="180" fill="#1c2742" />
      <rect width="320" height="180" fill="url(#rw-glow)" />
      <g className="ch-reward-gift">
        <ellipse cx="160" cy="160" rx="70" ry="7" fill="#0e1626" opacity=".6" />
        <rect x="104" y="78" width="112" height="80" rx="6" fill="#d8483a" />
        <rect x="96" y="62" width="128" height="22" rx="4" fill="#e8665a" />
        <rect x="152" y="62" width="16" height="96" fill="#ffd45c" />
        <rect x="104" y="108" width="112" height="14" fill="#ffd45c" opacity=".9" />
        <path d="M160 62c-26-26-50-8-32 2zM160 62c26-26 50-8 32 2z" fill="#ffd45c" stroke="#b8902a" strokeWidth="2" />
        <circle cx="160" cy="61" r="6" fill="#ffd45c" stroke="#b8902a" strokeWidth="2" />
        <path d="M216 96l18 10" stroke="#ffd45c" strokeWidth="2" />
        <g transform="rotate(10 252 116)">
          <rect x="222" y="104" width="62" height="24" rx="4" fill="#fffaf0" stroke="#c8b48a" />
          <text x="253" y="120" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2a2118">For Agent Z</text>
        </g>
      </g>
      <g className="ch-reward-sparks" fill="#ffe9a6">
        <path d="M80 50l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" /><path d="M244 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" /><path d="M118 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </g>
    </svg>
    <dl className="ch-briefing-fields">
      <dt>Reward</dt><dd className="ch-briefing-title">A gift from Headquarters</dd>
      <dt>Where</dt><dd>{text}</dd>
    </dl>
  </article>
}
