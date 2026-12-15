/**
 * Parent panel support: puzzle status and answers on request. Answers are only produced here, on a
 * deliberate parent action, and never appear in the child's ViewModel. Revealing an answer does not mark
 * the puzzle solved; use the parentSkip action for that.
 */
import type { Chapter, Puzzle } from '../contracts/chapter'
import type { Action, ParentView } from '../contracts/view'
import { findPuzzle, holds, reduce, start } from './game'
import { applyRule } from './puzzles'
import type { Save } from './save'

export function parentView(ch: Chapter, s: Save, hasBackup = false): ParentView {
  return {
    chapterId: ch.id,
    chapterTitle: ch.title,
    puzzles: ch.puzzles.map(p => ({
      id: p.id,
      title: p.title,
      status: s.solved.includes(p.id) ? 'solved' : holds(p.requires, s) ? 'available' : 'locked',
      hintsUsed: Object.entries(s.hintsUsed).filter(([k]) => k === p.id || k.startsWith(`${p.id}@`)).reduce((n, [, v]) => n + v, 0),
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
    case 'layer-stack': {
      const moves = (id: string) => {
        const pose = p.solution.poses[id]
        // Flip first, then each Turn takes a flipped layer one quarter back (movePose), so k turns reach (4 - k) % 4
        return `${pose.flip ? 'flip once and ' : ''}turn ${pose.flip ? (4 - pose.turn) % 4 : pose.turn} time(s)`
      }
      const stays = p.oneStep ? ' Turning the whole stack the same way also works.' : p.topFixed ? '' : ' Turning or flipping the whole stack the same way also works.'
      return `Order, top first: ${p.solution.order.join(', ')}. Then from the start: ${p.solution.order.map(id => `${id} ${moves(id)}`).join('; ')}.${stays}`
    }
    case 'caller-check':
      return `Ask all ${p.questions.length} questions, then pick ${p.callers.find(c => c.id === p.solution.real)?.label}. Records that prove the other caller wrong: ${p.solution.proofs.map(x => `"${p.questions.find(q => q.id === x.question)?.label}" (${x.evidence.map(e => ch.evidence.find(c => c.id === e)?.title ?? e).join(', ')})`).join('; ')}.`
    case 'forecast':
      return `Sort: ${p.cards.map(c => `${c.source} → ${p.buckets.find(b => b.id === p.solution.bucketOf[c.id])?.label}`).join('; ')}. Then pick ${p.solution.need.map(id => p.actions.find(a => a.id === id)?.label).join(', ')} (the satellites' safe mode is optional). Never pick: ${[...p.solution.irreversible, ...p.solution.costly].map(id => p.actions.find(a => a.id === id)?.label).join(', ')}.`
    case 'power-grid': {
      const name = (id: string) => p.places.find(x => x.id === id)?.label ?? id
      return `Missed: ${p.solution.missed.map(name).join(' and ')}. Power on: ${p.solution.must.map(name).join(', ')}. ${name('lights')} may also be on; nothing else fits.`
    }
    case 'tiling':
      return 'The long I plate is already down the left side. The only layout, rows top to bottom (o is the vent): ITJJJ / ITTTJ / IToTT / ISSTL / SSLLL.'
    case 'schedule':
      return 'Power crew: Check the generators 12–14, Fill with fuel 14–15, Harbor Field generator 15–17 (take off Cut branches). Tech crew: Radios 12–14, Shield 14–15, then any extra jobs that fit.'
    case 'coverage':
      return 'The only way with four boxes: masts B (right of the hospital), C (below the hospital), G (top right) and K (right, middle row). Any five that work also pass.'
    case 'views':
      return 'Heights, back row to front, left to right: 1 0 2 / 0 3 1 / 1 1 0 (9 blocks, the fewest). The only other build has 2 instead of 1 on the right of the middle row (10 blocks). Check once per light: floor, back wall, right wall.'
    case 'override': {
      const ok = (rule: string) => p.tests.filter(t => t.rule === rule).flatMap(t => Object.entries(t.outcomes).filter(([, v]) => v[0]).map(([k]) => p.rules.find(r => r.id === rule)?.options.find(o => o.id === k)?.label))
      return `Code ${p.solution.code}. Rules: ${p.rules.map(r => `${r.label}: ${ok(r.id).join(' or ')}`).join('; ')}.`
    }
    case 'crisis':
      return 'Each round, pick an option that causes no problem (any option NOVA does not warn about). If one causes a problem, press its Fix button in a later round. After 04:00, End the night, then answer NOVA in any way.'
    case 'negotiation':
      return 'Any ending is fine: ask all four questions, confirm one offer, then End the talk. "Show me…" and the summary offer each give a clue.'
    case 'cube-key':
      return `Opposite faces: ${p.solution.opposites.map(([a, b]) => `${a}–${b}`).join(', ')}. Cubes that can be made: ${p.solution.views.map(v => v.toUpperCase()).join(' and ')}. Turn the cube until ${p.target.top} is on top and ${p.target.front} is at the front, then lock. Tip: draw the key on paper, cut it out and fold it together.`
    case 'observation':
      return 'Answer the visit question with any option that goes on, then pick at least one answer for each question. Any answers are right.'
    case 'reef-sim': {
      const rule = (kind: string) => p.rules.findIndex(r => r.kind === kind) + 1
      return `Send the goal, step through Plan ${p.planIds.first} to the last day, then tick rule ${rule('keepAll')} (not rule ${rule('removeEaters')}) and update the rules: NOVA uses Plan ${p.solution.passing}. Or tick rule ${rule('ask')} alone and answer No.`
    }
    case 'field-check': {
      const labels = p.map.areas.map(a => `${a.side}: ${p.labels.find(l => l.id === p.solution.labels[a.id])?.text}`).join(', ')
      return `Answer the visit question with any option that goes on. Map: ${labels}.`
    }
    case 'record-auth': {
      const report = p.report.fields.map(f => `${f.label} ${p.solution.report[f.id]}`).join(', ')
      const unique = p.report.options.find(o => o.id === p.solution.unique)?.label ?? p.solution.unique
      const records = p.records.map(r => `${r.label} ${p.solution.records[r.id]}`).join(', ')
      return `Any year fails; then "${p.asks.filter(a => a.proceeds).map(a => a.label).join('" or "')}", and any visit answer that goes on. Report: ${report}, "${unique}". Records: ${records}. Key: ${p.solution.key}.`
    }
    case 'compass-repair': {
      const broken = p.blocks.map((b, i) => (b[0] + b[1] + b[2] === b[3] ? 0 : i + 1)).filter(Boolean).join(', ')
      return `Any plan. Test each part; the first to fail is ${p.parts.find(x => x.id === p.solution.part)?.label}. Broken blocks: ${broken}. Then Restore.`
    }
    case 'signal-match': {
      const label = (list: { id: string; label: string }[], id: string) => list.find(x => x.id === id)?.label ?? id
      return `Run all tests. ` + p.signals.map(sig => `${sig}: ${label(p.ports, p.solution.port[sig])}, ${label(p.colors, p.solution.color[sig])}`).join('; ')
    }
    case 'clue-lock':
      return `${p.solution.code}, then deck ${p.solution.deck}, then a grown-up confirms you reached the cabin.`
    case 'signal-map': {
      const verify = p.verify.options.find(o => o.id === p.solution.verify)?.label ?? p.solution.verify
      const sources = p.signals.map(sig => `${sig.time} → ${p.solution.sources[sig.id]}`).join(', ')
      return `Use the relay card; tap all three signals for NOVA's guess; tap the lighthouse and answer "${verify}"; then ${sources} (place the ship where the log says first). Any settings.`
    }
    case 'code-entry':
      return `${p.prefix}${p.solution.code}`
    case 'text-compare': {
      const changed = p.solution.changed.map(i => `"${p.current[i]}"`).join(' ')
      const table = p.solution.changed.map(i => `${p.solution.decide[i].before} → ${p.solution.decide[i].after}`).join(', ')
      return `Changed: ${changed} Who decides: ${table}. Any guess is fine.`
    }
    case 'rule-table': {
      const rule = p.rules.find(r => r.id === p.solution.rule)?.label ?? p.solution.rule
      const checks = p.checkRows.map(r => `row ${r + 1}: ${applyRule(p.solution.rule, p.rows[r])}`).join(', ')
      return `${rule}. Ask NOVA to fill the rest, then ${checks}. Hold Sign, then turn the ring until it locks.`
    }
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

/**
 * Debug: a save as if the chapter had been played to the end. Answers the call, opens every object (flipping
 * and taking what can be flipped or taken, so the journal is full), marks every puzzle solved with its
 * rewards, then opens the objects again for anything the puzzles unlocked (e.g. the binder).
 */
export function completeChapter(ch: Chapter, now = new Date()): Save {
  let s = start(ch, now)
  const act = (a: Action) => { s = reduce(ch, s, a, now) }
  act({ type: 'answerCall' })
  const choice = ch.beats.find(b => b.event === 'chapter.start')?.choices?.[0]
  if (choice) act({ type: 'choose', optionId: choice.id })
  const visitAll = () => {
    for (const h of ch.scenes.flatMap(sc => sc.hotspots)) {
      act({ type: 'tapHotspot', id: h.id })
      if (s.closeup) {
        act({ type: 'flipCloseup' })
        act({ type: 'takeFromCloseup' })
      }
      act({ type: 'acknowledgeRewards' })
      act({ type: 'back' })
    }
  }
  visitAll()
  for (const p of ch.puzzles) act({ type: 'parentSkip', puzzleId: p.id })
  visitAll()
  act({ type: 'acknowledgeRewards' })
  return { ...s, milestone: true, rewardCards: [], dialogue: { ...s.dialogue, ended: true, browsing: false } }
}
