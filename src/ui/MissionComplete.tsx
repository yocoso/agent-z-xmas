import rewardArt from '../assets/ch10/reward.webp'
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
    <img className="ch-briefing-art" src={rewardArt} width={1536} height={1024}
      alt="A wrapped present with a tag that reads For Agent Z" />
    <dl className="ch-briefing-fields">
      <dt>Reward</dt><dd className="ch-briefing-title">A gift from Headquarters</dd>
      <dt>Where</dt><dd>{text}</dd>
    </dl>
  </article>
}
