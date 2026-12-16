/**
 * Turns a save into the ViewModel the UI renders (src/contracts/view.ts). Answers never leave this file:
 * puzzles are passed through `toPublic`, which drops `solution`, `hints`, `reward`, `next` and `requires`.
 */
import type { Chapter, Item, Puzzle } from '../contracts/chapter'
import type { Drafts, HotspotView, PublicPuzzle, PuzzleContext, ViewModel } from '../contracts/view'
import { currentScene, findPuzzle, hasEnding, hintSet, holds, hotspotState, itemTarget, puzzleStage, ringing } from './game'
import { applyRule, canSubmit, clueFits, emptyDraft, fillPattern, matchFits, poseCells, reefBelow, routeWalk, sameCell, stackChecks, stackMisses, stackProblems, stackTarget, talkStep, traceLine } from './puzzles'
import type { Save } from './save'
import { earlierOf, isStorm, overrideStep, stormContext } from './storm'

const SUBMIT_LABEL: Record<Puzzle['type'], string> = {
  'code-entry': 'Open', 'text-compare': 'Check', 'rule-table': 'Use this rule',
  sort: 'Check', 'pin-deduction': 'Unlock', 'evidence-filter': 'Open folder', 'graph-route': 'Send scout',
  sequence: 'Check', 'dial-lock': 'Open', tuner: 'Tune in', 'lookup-fill': 'Check', 'grid-cipher': 'Check',
  'clue-lock': 'Check', 'signal-map': 'Check', 'compass-repair': 'Check', 'signal-match': 'Check', 'field-check': 'Check',
  'record-auth': 'Check', observation: 'Send to the Star Compass', 'reef-sim': 'Update rules', negotiation: 'End the talk', 'cube-key': 'Check', 'layer-stack': 'Check', 'caller-check': 'Check',
  forecast: 'Check', 'power-grid': 'Check', tiling: 'Check', schedule: 'Check', coverage: 'Check', views: 'Check', override: 'Run the test', crisis: 'End the night',
}

/** Why the button cannot be pressed yet, when the reason is not obvious (7.1: which questions still need an answer). */
function submitNote(p: Puzzle, draft: unknown, stage: string | undefined): { note?: string } {
  if (canSubmit(p, draft, stage)) return {}
  if (p.type === 'cube-key' && stage === 'pairs') return { note: 'Pair up all six faces first.' }
  if (p.type === 'cube-key' && stage === 'views') return { note: 'Pick at least one cube.' }
  if (p.type === 'negotiation' && stage === 'offer') return { note: 'Pick one offer first.' }
  if (p.type === 'layer-stack' && (stage === 'order' || stage === 'build')) return { note: 'Put a layer in every slot first.' }
  if (p.type === 'forecast' && stage === 'sort') return { note: 'Put every card in the right box first.' }
  if (p.type === 'forecast' && stage === 'prepare') return { note: 'Decide every idea first.' }
  if (p.type === 'power-grid') return { note: stage === 'spot' ? 'Find every missing place first.' : 'Give power to the places that need it first.' }
  if (p.type !== 'observation' || stage !== 'card') return {}
  const picks = (draft as Drafts['observation']).picks
  const missing = p.questions.filter(q => !(picks[q.id]?.length)).map(q => q.label)
  return { note: `Pick an answer for: ${missing.join(' / ')}` }
}

function submitLabel(p: Puzzle, stage: string | undefined, draft?: unknown): string {
  if (stage === 'done') return 'Continue'
  if (p.type === 'code-entry') return p.submitLabel
  if (stage === 'followUp' || stage === 'guess') return 'Choose'
  if (p.type === 'rule-table') return stage === 'check' ? 'Sign' : 'Use this rule'
  if (p.type === 'clue-lock') return stage === 'deck' ? 'This deck' : stage === 'board' ? p.board.button : 'Check'
  if (p.type === 'signal-map') return stage === 'settings' ? 'Save' : 'Check'
  if (p.type === 'forecast' && stage === 'sort') return 'Continue'
  if (p.type === 'power-grid' && stage === 'spot') return 'Continue'
  if (p.type === 'compass-repair') return stage === 'plan' ? 'Choose' : stage === 'diagnose' ? 'This one' : stage === 'ready' ? 'Restore from backup' : 'Check'
  if (p.type === 'graph-route' && p.chargers) return 'Send probe'
  if (p.type === 'reef-sim') return stage === 'goal' ? 'Send to NOVA' : 'Update rules'
  if (p.type === 'negotiation' && stage === 'offer') return 'Confirm offer'
  if (p.type === 'layer-stack' && stage === 'order') return 'Check order'
  if (p.type === 'cube-key') return stage === 'pairs' ? 'Check pairs' : stage === 'turn' ? 'Lock the key' : 'Check'
  if (p.type === 'override' && stage === 'code') return 'Enter'
  if (p.type === 'override' && draft) { const step = overrideStep(p, draft as Drafts['override']); return step.passed ? (step.last ? 'Finish' : 'Next rule') : 'Test this rule' }
  if (p.type === 'crisis' && stage === 'debrief') return 'Send to NOVA'
  if (p.type === 'record-auth') return { claim: 'Try this year', report: 'Send report', restore: 'Restore records', decode: 'Unlock TIME crystal' }[stage ?? ''] ?? 'Check'
  return SUBMIT_LABEL[p.type]
}

export function toPublic<T extends Puzzle>(p: T): PublicPuzzle<T> {
  const { solution: _s, hints: _h, reward: _r, next: _n, requires: _q, recap: _c, ...rest } = p
  return rest
}

function evidenceText(ch: Chapter, s: Save, id: string) {
  const e = ch.evidence.find(x => x.id === id)!
  const extra = (e.upgrades ?? []).filter(u => s.flags.includes(u.flag)).map(u => u.text)
  return { id: e.id, title: e.title, text: [e.text, ...extra].join(' '), asset: e.asset }
}

/** True while the puzzle's opening lines (its `puzzle.open` beats) are still ahead of the line being shown. */
function openingAhead(ch: Chapter, s: Save, puzzleId: string): boolean {
  const open = new Set(ch.beats.filter(b => b.event === `puzzle.open:${puzzleId}`).map(b => b.id))
  const d = s.dialogue
  let last = -1
  d.lines.forEach((l, i) => { if (l.beat && open.has(l.beat)) last = i })
  return d.index < last
}

function context(ch: Chapter, s: Save, p: Puzzle, now: Date): PuzzleContext {
  const c: PuzzleContext = { stage: puzzleStage(ch, s, p.id) }
  if (c.stage === 'done' && p.recap) c.recap = p.recap
  if (p.type === 'clue-lock' && c.stage === 'board' && p.board.notBefore && now < new Date(p.board.notBefore)) c.waitUntil = p.board.notBefore
  if (p.type === 'tuner' && s.cues?.[p.id]) c.cue = s.cues[p.id]
  if (p.type === 'text-compare' && c.stage !== 'find') c.changed = [...p.solution.changed]
  if (p.type === 'negotiation') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['negotiation']
    const learned = p.cards.filter(x => x.learn && s.evidence.includes(x.learn)).map(x => evidenceText(ch, s, x.learn!))
    c.talk = {
      played: d.played, learned: learned.map(({ id, title, text }) => ({ id, title, text })),
      given: [...new Set(p.cards.filter(x => x.give && d.played.includes(x.id)).map(x => x.give!))],
      answers: Object.fromEntries(p.questions.map(q => [q.id, p.cards.some(x => x.answers === q.id && d.played.includes(x.id)) ? q.answer : null])),
      briefing: d.played.length === 0 && openingAhead(ch, s, p.id),
      step: talkStep(p, d.played),
    }
  }
  if (p.type === 'layer-stack') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['layer-stack']
    const one = Boolean(p.oneStep)
    const fixed = !one && c.stage !== 'order' && c.stage !== undefined
    const slots: (string | null)[] = fixed ? [...p.solution.order] : [...d.order]
    const stacked = slots.filter((x): x is string => Boolean(x))
    const movable = one ? (c.stage === 'done' ? [] : p.layers.map(l => l.id)) : (c.stage === 'pair' ? slots.slice(p.topFixed ? 1 : 0, 2) : c.stage === 'time' ? slots.slice(2) : []).filter((x): x is string => Boolean(x))
    // Layers not yet in a slot are listed after the stack, in the puzzle's order, so every layer can be drawn
    const shown = [...slots.filter((x): x is string => Boolean(x)), ...p.layers.map(l => l.id).filter(id => !slots.includes(id))]
    const cells = Object.fromEntries(shown.map(id => [id, poseCells(p.layers.find(l => l.id === id)!.cells, d.poses[id], p.size)]))
    const checks = c.stage === 'pair' || c.stage === 'time' || c.stage === 'done' ? stackChecks(c.stage === 'pair') : []
    const count = c.stage === 'pair' ? 2 : 3
    const misses = !d.checked ? null
      : one ? (stacked.length === p.layers.length ? stackMisses(p, d.poses, stacked.length, stacked) : null)
      : checks.length ? stackMisses(p, d.poses, count) : null
    const checklist = p.miss ? (misses ? [{ id: 'match', text: misses.length ? p.miss.bad : p.miss.ok, count: misses.length || null }] : null) : d.checked && checks.length ? checks.map(id => {
      const def = p.checks.find(x => x.id === id)!
      const problems = stackProblems(id, { overlaps: 0, branches: 0, blocked: 0, loose: 0, pieces: 1, ...d.checked })
      return { id, text: problems ? def.bad : def.ok, count: problems || null }
    }) : null
    const target = one || c.stage === 'pair' || c.stage === 'time' || c.stage === 'done' ? stackTarget(p, d.poses[p.solution.order[0]]) : null
    const card = p.orderClue && (c.stage === 'order' || c.stage === 'build') ? ch.evidence.find(e => e.id === p.orderClue!.evidence) : undefined
    const clue = card ? { title: card.title, text: card.text, found: p.orderClue!.found } : null
    c.stack = { slots, movable, cells, checklist, target, misses: p.miss ? misses : null, canFlip: p.flip !== false, clue }
  }
  if (isStorm(p)) Object.assign(c, stormContext(p, s, s.drafts[p.id] ?? emptyDraft(p), c.stage, earlierOf(ch)))
  if (p.type === 'caller-check') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['caller-check']
    const proving = c.stage === 'prove' || c.stage === 'done'
    c.calls = { asked: [...d.asked], proving }
  }
  if (p.type === 'reef-sim') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['reef-sim']
    const plan = d.plan ?? p.planIds.first
    const day = d.plan ? d.day : 0
    c.reef = {
      plan: d.plan, day, last: p.plans[plan].days.length - 1, counts: p.plans[plan].days[day], below: d.plan ? reefBelow(p, plan, day) : [],
      rulesOpen: s.flags.includes(`failed:${p.id}`), asking: d.asking,
    }
  }
  if (p.type === 'record-auth' && c.stage === 'decode') {
    const d = s.drafts[p.id] as Drafts['record-auth'] | undefined
    c.years = Object.fromEntries(p.records.map(r => [r.id, fillPattern(r.pattern, d?.digits[r.id])]))
  }
  if (p.type === 'rule-table') {
    const d = (s.drafts[p.id] ?? { trials: [], rule: null, checks: {} }) as Drafts['rule-table']
    const filled = s.flags.includes(`filled:${p.id}`)
    const signed = s.flags.includes(`signed:${p.id}`)
    c.ruleTable = {
      // While the rule is being chosen only Dr. Orion's given days are on screen; once it is chosen, all 25 days
      // appear with empty results for NOVA to fill
      rows: p.rows.slice(0, c.stage === 'rule' ? p.given : p.rows.length).map((values, i) => {
        const checking = p.checkRows.includes(i)
        // Given rows always show; after NOVA fills, every row shows except the ones the player must check (until signed)
        const visible = i < p.given || (filled && (!checking || signed))
        const typed = d.checks[i]
        const want = applyRule(p.solution.rule, values)
        const check = filled && checking && !signed ? (typed && typed.length >= String(want).length ? (Number(typed) === want ? 'ok' : 'wrong') : null) : undefined
        return { values, result: visible ? applyRule(p.solution.rule, values) : null, ...(check !== undefined ? { check } : {}) }
      }),
      // Rule tests on the given rows: the value the card gives and whether it matches Dr. Orion's result
      trials: d.trials.filter(t => t.row < p.given).map(t => {
        const value = applyRule(t.rule, p.rows[t.row])
        return { rule: t.rule, row: t.row, value, ok: value === applyRule(p.solution.rule, p.rows[t.row]) }
      }),
    }
  }
  if (s.rejected && p.id in s.rejected) {
    // Only the answer part counts: in 1.2 the notepad marks change freely without clearing "wrong"
    const answer = (d: unknown) => JSON.stringify(p.type === 'pin-deduction' ? (d as { code?: string } | undefined)?.code : d)
    if (answer(s.rejected[p.id]) === answer(s.drafts[p.id])) c.rejected = true
  }
  if (p.type === 'clue-lock' && c.rejected && c.stage === 'code') {
    const code = (s.drafts[p.id] as Drafts['clue-lock']).code
    c.clueMarks = p.clues.map(cl => clueFits(cl.test, code))
  }
  if (p.type === 'graph-route' && p.chargers) {
    const walk = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['graph-route']
    const w = routeWalk(p, walk)
    const at = walk.at(-1)!
    const reachable = p.edges.filter(([a, b]) => a === at || b === at).filter(([, , cost]) => w.remaining - cost >= 0).map(([a, b]) => (a === at ? b : a))
    c.route = { remaining: w.remaining, capacity: p.capacity ?? p.energy, used: w.used, reachable }
  }
  if (p.type === 'compass-repair') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['compass-repair']
    const results = Object.fromEntries(p.parts.filter(x => d.tested.includes(x.id)).map(x => [x.id, { ok: x.ok, detail: x.detail }]))
    c.repair = { results, plan: s.choices[`${p.id}:plan`] ?? null, found: s.flags.includes(`found:${p.id}`) }
  }
  if (p.type === 'signal-match') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['signal-match']
    c.ran = Object.fromEntries(p.tests.filter(t => d.ran.includes(t.id)).map(t => [t.id, t.result]))
    if (c.rejected) c.clueMarks = p.clues.map(cl => matchFits(p, cl.test, d.port, d.color))
  }
  if (p.type === 'signal-map') {
    const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['signal-map']
    const later = c.stage === 'verify' || c.stage === 'trace' || c.stage === 'settings'
    const traces: NonNullable<PuzzleContext['signalMap']>['traces'] = []
    let ship: [number, number] | null = null
    const found = p.signals.filter(sig => sameCell(d.placed[sig.id], p.log[sig.id]) && d.picked[sig.id] === p.solution.sources[sig.id]).map(sig => sig.id)
    const current = c.stage === 'trace' ? p.signals.find(sig => !found.includes(sig.id))?.id ?? null : null
    if (c.stage === 'trace' || c.stage === 'settings') {
      // A line is drawn only for a source already found: the player follows the arrow alone to find it
      for (const sig of p.signals) if (found.includes(sig.id)) traces.push({ signal: sig.id, from: p.log[sig.id], ...traceLine(p, p.log[sig.id], sig) })
      if (current && d.placed[current]) ship = d.placed[current]
    }
    const shipOk = Boolean(current && sameCell(d.placed[current], p.log[current]))
    c.signalMap = { ship, traces, log: later ? { ...p.log } : null, program: later ? [...p.program] : null, found, current, ...(shipOk ? { shipOk } : {}) }
  }
  if (p.type === 'evidence-filter') c.evidence = s.evidence.map(id => evidenceText(ch, s, id))
  if (p.type === 'grid-cipher') {
    c.items = [...s.items]
    const from = ch.puzzles.find(x => x.next !== 'scene' && x.next.some(n => n.puzzle === p.id))
    if (from && s.solved.includes(from.id) && from.type === 'lookup-fill') c.carried = from.solution.values
  }
  return c
}

/** Words and tables shown with a close-up picture, taken from the evidence or item that uses the same picture. */
/** Recap card for a finished object: only puzzles already solved, so no answer is shown early. */
function reviewCard(ch: Chapter, s: Save): ViewModel['review'] {
  if (!s.review) return null
  const h = ch.scenes.flatMap(x => x.hotspots).find(x => x.id === s.review)
  if (!h) return null
  const { state } = hotspotState(h, s)
  const items = (state.review ?? []).filter(id => s.solved.includes(id)).flatMap(id => {
    const p = ch.puzzles.find(x => x.id === id)
    return p?.recap ? [{ puzzleId: id, title: p.title, recap: p.recap }] : []
  })
  return items.length ? { title: h.label, items } : null
}

/** The item's Open button is shown: it opens a puzzle that is not solved yet, and its condition holds. */
const canOpen = (item: Item, s: Save) => s.items.includes(item.id) && itemTarget(item, s) !== null

/** An item's picture and text as they stand now (the Compass changes once it wakes up). */
function itemNow(item: Item, s: Save): { asset?: string; text: string } {
  const state = item.states?.find(x => holds(x.when, s))
  return state ? { asset: state.asset ?? item.asset, text: state.text } : { asset: item.asset, text: item.text }
}

function closeupCopy(ch: Chapter, s: Save, asset: string, flipped: boolean): { text?: string; grid?: string[][] } {
  const e = ch.evidence.find(x => x.asset === asset)
  if (e && flipped) return { text: (e.upgrades ?? []).filter(u => s.flags.includes(u.flag)).map(u => u.text).join(' ') || undefined }
  if (e) return { text: e.text }
  const item = ch.items.find(x => x.asset === asset)
  const cipher = ch.puzzles.find(p => p.type === 'grid-cipher')
  if (item && cipher?.type === 'grid-cipher' && cipher.needsItem === item.id) return { text: item.text, grid: cipher.grid }
  if (item) return { text: itemNow(item, s).text }
  const lock = ch.puzzles.find(p => p.type === 'dial-lock')
  if (lock?.type === 'dial-lock' && asset.startsWith('art.safe')) return { text: lock.note }
  return {}
}

/**
 * A line's words as the chapter says them now. Saves keep the text of queued lines, so a line reworded after it was
 * queued would otherwise show its old words. Lines with filled-in values ({sum}) keep the saved text.
 */
function currentText(ch: Chapter, id: string, saved: string): string {
  const now = ch.beats.flatMap(b => b.lines).find(l => l.id === id) ?? ch.nextSteps.map(n => n.line).find(l => l.id === id)
  return now && !/\{\w+\}/.test(now.text) ? now.text : saved
}

export function buildView(ch: Chapter, s: Save, now = new Date()): ViewModel {
  const scene = currentScene(ch, s)
  const hotspotView = (h: Chapter['scenes'][number]['hotspots'][number]): HotspotView => {
    const { state, index } = hotspotState(h, s)
    const attention = state.status === 'available' && !s.openedStates.includes(`${h.id}#${index}`)
    // Only for a spot that opens puzzle after puzzle (the Crisis board)
    const task = attention && state.puzzle && h.states.filter(x => x.puzzle).length > 1 ? ch.puzzles.findIndex(x => x.id === state.puzzle) : -1
    return {
      id: h.id, label: h.label, status: state.status, asset: h.asset, attention,
      ...(task >= 0 ? { task: { id: ch.puzzles[task].id, title: ch.puzzles[task].title, n: task + 1, total: ch.puzzles.length } } : {}),
    }
  }
  const hotspots = scene.hotspots.filter(h => !h.inside).map(hotspotView)

  const p = s.openPuzzle ? findPuzzle(ch, s.openPuzzle) : undefined
  const stage = p ? puzzleStage(ch, s, p.id) : undefined
  const draft = p ? (s.drafts[p.id] ?? emptyDraft(p)) : undefined

  let closeup: ViewModel['closeup'] = null
  if (s.closeup) {
    const h = scene.hotspots.find(x => x.id === s.closeup!.hotspot)!
    const { state, index } = hotspotState(h, s)
    const flipped = s.closeup.flipped && Boolean(state.flip)
    const asset = flipped ? state.flip!.asset : s.closeup.asset
    closeup = { asset, title: h.label, canFlip: Boolean(state.flip), flipped, ...closeupCopy(ch, s, s.closeup.asset, flipped) }
    if (state.lines) closeup.lines = [...state.lines]
    if (state.cards) {
      const turned = s.cardsTurned?.[h.id] ?? []
      closeup.cards = state.cards.map((c, i) => turned.includes(i)
        ? { front: c.front, back: c.back, ...(c.note ? { note: c.note } : {}) }
        : { front: c.front, back: null })
    }
    if (state.take && !s.openedStates.includes(`${h.id}#${index}#take`)) closeup.take = { label: state.take.label }
    if (state.files) closeup.files = state.files.map(id => scene.hotspots.find(x => x.id === id)).filter(x => x !== undefined)
      .map(f => ({ ...hotspotView(f), about: f.about })).filter(f => f.status !== 'hidden')
      .map(({ id, label, about, status, attention }) => ({ id, label, ...(about ? { about } : {}), status, attention }))
  }

  const puzzleContext = p ? context(ch, s, p, now) : undefined
  const waiting = Boolean(puzzleContext?.waitUntil)
  const d0 = s.dialogue
  const idle = d0.ended && !d0.lines[d0.index]?.choices
  if (puzzleContext?.signalMap && puzzleContext.stage === 'wait' && idle) puzzleContext.signalMap.quiet = true

  const d = s.dialogue
  const line = d.ended && !d.lines[d.index]?.choices ? null : d.lines[d.index] ?? null
  // NOVA is still explaining the puzzle or its next step: the widget waits for her last line
  const listening = Boolean(p) && stage !== 'done' && !d.ended &&
    d.lines.slice(d.index).some(l => ch.beats.find(b => b.id === l.beat)?.brief)

  return {
    chapterId: ch.id,
    topBar: {
      title: ch.title, place: scene.title, journalNew: Math.max(0, s.evidence.length + s.items.length - s.journalSeen), mode: s.mode,
      progress: { solved: ch.puzzles.filter(p => s.solved.includes(p.id)).length, total: ch.puzzles.length },
      ...(ch.items.some(item => canOpen(item, s)) ? { itemsAlert: true } : {}),
      ...(() => { const c = ch.clock?.find(x => holds(x.when, s)); return c ? { clock: { time: c.time, text: c.text, ...(c.tone ? { tone: c.tone } : {}) } } : {} })(),
    },
    scene: { id: scene.id, art: scene.art, hotspots },
    incomingCall: ringing(s) ? { ...ch.opening } : null,
    puzzle: p ? {
      puzzle: toPublic(p),
      draft,
      hintsUsed: s.hintsUsed[hintSet(ch, s, p).key] ?? 0,
      context: puzzleContext!,
      submit: waiting
        ? { label: submitLabel(p, stage, draft), enabled: false }
        : stage === 'done'
          // Continue waits for the last line of what NOVA is saying about this puzzle
          ? {
              // With an ending call (9), the call comes first and its last line opens the report
              label: s.milestone && !s.milestoneClosed && !(hasEnding(ch) && !s.firedEvents.includes('chapter.end')) ? 'See the mission report' : 'Continue',
              ...(d0.ended || d0.index >= d0.lines.length - 1 ? { enabled: true } : { enabled: false, note: 'Listen to the rest first. Tap › to go on.' }),
            }
          : listening
            ? { label: submitLabel(p, stage, draft), enabled: false }
            : { label: submitLabel(p, stage, draft), enabled: canSubmit(p, draft, stage), ...submitNote(p, draft, stage) },
      ...(listening ? { listening: true } : {}),
    } : null,
    review: reviewCard(ch, s),
    closeup,
    dialogue: {
      current: line ? { id: line.id, speaker: line.speaker, text: currentText(ch, line.id, line.text) } : null,
      index: line ? d.index + 1 : 0,
      total: d.lines.length,
      canBack: d.index > 0,
      canForward: d.index < d.lines.length - 1,
      browsing: d.browsing,
      choices: line?.choices ?? [],
      ...(line?.hintLevel ? { hintLevel: line.hintLevel } : {}),
      fullScreen: Boolean(line?.fullScreen),
      ...(line && !line.choices && d.index === d.lines.length - 1 && s.milestone && !s.milestoneClosed && !s.holding ? { opensReport: true } : {}),
    },
    bottomBar: { hint: Boolean(p) && s.holding !== p!.id && (s.hintsUsed[hintSet(ch, s, p!).key] ?? 0) < 3 },
    rewardCards: s.rewardCards,
    journal: {
      evidence: s.evidence.map(id => evidenceText(ch, s, id)),
      items: s.items.map(id => ch.items.find(x => x.id === id)!).filter(Boolean).map(item => {
        const now = itemNow(item, s)
        return { id: item.id, title: item.title, text: now.text, asset: now.asset, ...(canOpen(item, s) ? { opens: true } : {}) }
      }),
    },
    // The chapter-end page waits until the last lines (the final reveal) have been played
    milestone: s.milestone && !s.milestoneClosed && !line && !s.heldCards?.length && !s.releasing ? {
      title: ch.ending.milestone,
      summary: ch.ending.summary,
      evidence: ch.ending.keyEvidence.map(id => evidenceText(ch, s, id)).map(({ title, text, asset }) => ({ title, text, asset })),
      nextMission: ch.ending.nextMission,
      ...(ch.ending.returnLabel ? { returnLabel: ch.ending.returnLabel } : {}),
    } : null,
  }
}

