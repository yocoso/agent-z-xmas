/**
 * Turns a save into the ViewModel the UI renders (src/contracts/view.ts). Answers never leave this file:
 * puzzles are passed through `toPublic`, which drops `solution`, `hints`, `reward`, `next` and `requires`.
 */
import type { Chapter, Puzzle } from '../contracts/chapter'
import type { HotspotView, PublicPuzzle, PuzzleContext, ViewModel } from '../contracts/view'
import { findPuzzle, hotspotState, puzzleStage } from './game'
import { canSubmit, emptyDraft } from './puzzles'
import type { Save } from './save'

const SUBMIT_LABEL: Record<Puzzle['type'], string> = {
  sort: 'Check', 'pin-deduction': 'Unlock', 'evidence-filter': 'Open folder', 'graph-route': 'Send scout',
  sequence: 'Check', 'dial-lock': 'Open', tuner: 'Tune in', 'lookup-fill': 'Check', 'grid-cipher': 'Check',
}

export function toPublic<T extends Puzzle>(p: T): PublicPuzzle<T> {
  const { solution: _s, hints: _h, reward: _r, next: _n, requires: _q, ...rest } = p
  return rest
}

function evidenceText(ch: Chapter, s: Save, id: string) {
  const e = ch.evidence.find(x => x.id === id)!
  const extra = (e.upgrades ?? []).filter(u => s.flags.includes(u.flag)).map(u => u.text)
  return { id: e.id, title: e.title, text: [e.text, ...extra].join(' '), asset: e.asset }
}

function context(ch: Chapter, s: Save, p: Puzzle): PuzzleContext {
  const c: PuzzleContext = { stage: puzzleStage(ch, s, p.id) }
  if (p.type === 'evidence-filter') c.evidence = s.evidence.map(id => evidenceText(ch, s, id))
  if (p.type === 'grid-cipher') {
    c.items = [...s.items]
    const from = ch.puzzles.find(x => x.next !== 'scene' && x.next.some(n => n.puzzle === p.id))
    if (from && s.solved.includes(from.id) && from.type === 'lookup-fill') c.carried = from.solution.values
  }
  return c
}

export function buildView(ch: Chapter, s: Save): ViewModel {
  const scene = ch.scenes.find(x => x.id === ch.startScene)!
  const hotspots: HotspotView[] = scene.hotspots.map(h => {
    const { state, index } = hotspotState(h, s)
    return {
      id: h.id, label: h.label, status: state.status, asset: h.asset,
      attention: state.status === 'available' && !s.openedStates.includes(`${h.id}#${index}`),
    }
  })

  const p = s.openPuzzle ? findPuzzle(ch, s.openPuzzle) : undefined
  const stage = p ? puzzleStage(ch, s, p.id) : undefined
  const draft = p ? (s.drafts[p.id] ?? emptyDraft(p)) : undefined

  let closeup: ViewModel['closeup'] = null
  if (s.closeup) {
    const h = scene.hotspots.find(x => x.id === s.closeup!.hotspot)!
    const { state } = hotspotState(h, s)
    const title = h.label
    closeup = {
      asset: s.closeup.flipped && state.flip ? state.flip.asset : s.closeup.asset,
      title, canFlip: Boolean(state.flip), flipped: s.closeup.flipped,
    }
  }

  const d = s.dialogue
  const line = d.ended && !d.lines[d.index]?.choices ? null : d.lines[d.index] ?? null

  return {
    chapterId: ch.id,
    topBar: { title: ch.title, place: scene.title, journalNew: Math.max(0, s.evidence.length + s.items.length - s.journalSeen), mode: s.mode },
    scene: { id: scene.id, art: scene.art, hotspots },
    puzzle: p ? {
      puzzle: toPublic(p),
      draft,
      hintsUsed: s.hintsUsed[p.id] ?? 0,
      context: context(ch, s, p),
      submit: { label: stage === 'followUp' ? 'Choose' : SUBMIT_LABEL[p.type], enabled: canSubmit(p, draft, stage) },
    } : null,
    closeup,
    dialogue: {
      current: line ? { id: line.id, speaker: line.speaker, text: line.text } : null,
      index: line ? d.index + 1 : 0,
      total: d.lines.length,
      canBack: d.index > 0,
      canForward: d.index < d.lines.length - 1,
      browsing: d.browsing,
      choices: line?.choices ?? [],
      ...(line?.hintLevel ? { hintLevel: line.hintLevel } : {}),
      fullScreen: Boolean(line?.fullScreen),
    },
    bottomBar: { hint: Boolean(p) && (s.hintsUsed[p!.id] ?? 0) < 3 },
    rewardCards: s.rewardCards,
    milestone: s.milestone ? {
      title: ch.ending.milestone,
      evidence: ch.ending.keyEvidence.map(id => evidenceText(ch, s, id)).map(({ title, asset }) => ({ title, asset })),
      nextMission: ch.ending.nextMission,
    } : null,
  }
}

