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
      {nextChapter && <MissionBriefing chapter={nextChapter} objective={milestone.nextMission} />}
    </div>
    <button type="button" className="ch-milestone-return" data-testid="milestone-continue" onClick={onReturn}>
      {returnLabel}
    </button>
  </section>
}
