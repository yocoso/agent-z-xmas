/**
 * Parent panel support: puzzle status and answers on request. Answers are only produced here, on a
 * deliberate parent action, and never appear in the child's ViewModel. Revealing an answer does not mark
 * the puzzle solved; use the parentSkip action for that.
 */
import type { Chapter, Puzzle } from '../contracts/chapter'
import type { ParentView } from '../contracts/view'
import { findPuzzle, holds } from './game'
import type { Save } from './save'

export function parentView(ch: Chapter, s: Save, hasBackup = false): ParentView {
  return {
    chapterId: ch.id,
    chapterTitle: ch.title,
    puzzles: ch.puzzles.map(p => ({
      id: p.id,
      title: p.title,
      status: s.solved.includes(p.id) ? 'solved' : holds(p.requires, s) ? 'available' : 'locked',
      hintsUsed: s.hintsUsed[p.id] ?? 0,
      fails: s.fails[p.id] ?? 0,
    })),
    hasBackup,
  }
}

/** A short, readable answer for the parent, in English like the game. */
export function revealAnswer(ch: Chapter, id: string): string {
  const p = findPuzzle(ch, id)
  if (!p) return ''
  return answerText(ch, p)
}

function answerText(ch: Chapter, p: Puzzle): string {
  switch (p.type) {
    case 'sort': {
      const by = (b: string) => p.items.filter(i => p.solution.bucketOf[i.id] === b).map(i => `"${i.text}"`).join(', ')
      return p.buckets.map(b => `${b.label}: ${by(b.id)}`).join('. ')
    }
    case 'pin-deduction':
      return p.solution.code
    case 'evidence-filter': {
      const folder = p.folders.find(f => f.id === p.solution.folder)!
      const cards = p.solution.evidence.map(e => ch.evidence.find(x => x.id === e.id)?.title ?? e.id).join(' + ')
      return `Choose "${p.challenge.options.find(o => o.id === p.solution.challengeOption)?.label}", load ${cards} (flip the photo first), then open ${folder.id} ${folder.name}.`
    }
    case 'graph-route': {
      const label = (id: string) => p.nodes.find(n => n.id === id)?.label ?? id
      return p.solution.example.map(label).join(' → ')
    }
    case 'sequence':
      return p.solution.order.map(id => p.pieces.find(x => x.id === id)!.text).join(' ')
    case 'dial-lock':
      return p.solution.code
    case 'tuner':
      return p.solution.frequency.toFixed(1)
    case 'lookup-fill':
      return p.solution.values.join(' ')
    case 'grid-cipher':
      return `${p.solution.word}, then ${p.followUp.options.find(o => o.id === p.solution.followUp)?.label}`
  }
}
