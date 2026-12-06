import { useEffect, useRef, useState } from 'react'
import chapter from '../../content/ch01/chapter.json'
import type { ViewModel } from '../contracts/view'

type Line = NonNullable<ViewModel['dialogue']['current']>

const sortExplanation = chapter.beats.find(beat => beat.event === 'puzzle.open:1.1')?.lines[0]

/**
 * The engine now keeps the dialogue to the current screen: entering a screen or going back drops the lines
 * of the screen left behind, and each screen's lines replay on every visit. Every live line belongs here.
 */
function belongsToScreen(line: Line | null | undefined) {
  return !!line
}

export function useDialogueReview(view: ViewModel) {
  const { closeup, puzzle, dialogue } = view
  const scope = dialogue.fullScreen ? 'call' : view.review ? `review:${view.review.title}` : closeup ? `closeup:${closeup.asset}` :
    puzzle ? `puzzle:${puzzle.puzzle.id}:${puzzle.context.stage ?? ''}` :
      view.milestone ? 'milestone' : view.rewardCards.length ? 'rewards' : `scene:${view.scene.id}`
  const live = dialogue.current
  const eligible = !!live && !dialogue.fullScreen && belongsToScreen(live)
  const [history, setHistory] = useState<{ scope: string; lines: Line[]; index: number | null }>({
    scope, lines: [], index: null,
  })
  const lastSeen = useRef<{ scope: string; id?: string }>()
  const sameScope = history.scope === scope
  const lines = sameScope ? history.lines : []
  const index = sameScope ? history.index : null

  useEffect(() => {
    const carriedOver = lastSeen.current?.scope !== scope && lastSeen.current?.id === live?.id
    lastSeen.current = { scope, id: live?.id }
    setHistory(previous => {
      const history = previous.scope === scope ? previous.lines : []
      if (!carriedOver && eligible && live && history.at(-1)?.id !== live.id) {
        return { scope, lines: [...history, live], index: null }
      }
      return previous.scope === scope ? previous : { scope, lines: [], index: null }
    })
  }, [scope, eligible, live?.id])

  const showingUnrecordedLine = eligible && live.id !== lines.at(-1)?.id
  const previous = index === null ? lines.length - (showingUnrecordedLine ? 1 : 2) : index - 1
  return {
    liveOnScreen: dialogue.fullScreen || eligible,
    line: index === null ? null : lines[index] ?? null,
    lastLine: lines.at(-1) ?? null,
    fallbackLine: !closeup && puzzle?.puzzle.type === 'sort' ? sortExplanation : undefined,
    canBack: previous >= 0,
    canForward: index !== null && index < lines.length - 1,
    back: () => setHistory({ scope, lines, index: previous }),
    forward: () => {
      if (index === null) return
      const next = index + 1
      setHistory({ scope, lines, index: next === lines.length - 1 ? null : next })
    },
  }
}
