/**
 * Chapter engine: a pure state machine. `start` creates a save, `reduce` applies one Action and returns a
 * new save. Story reactions (dialogue beats) are found by event name in the chapter data; the engine never
 * contains story text.
 */
import type { Beat, CallerCheckPuzzle, Chapter, CrisisPuzzle, Condition, Hotspot, HotspotState, Item, LayerStackPuzzle, NegotiationPuzzle, Puzzle, ReefSimPuzzle, Reward, RoutePuzzle, Scene, SignalMapPuzzle } from '../contracts/chapter'
import type { Action, Drafts } from '../contracts/view'
import { applyRule, canSubmit, check, emptyDraft, movePose, reefAnswer, reefDecision, reefPasses, routeCost, routeWalk, sameCell, stackChecks, stackCounts, talkStep, turnCube } from './puzzles'
import { emptySave, type DialogueLine, type Save } from './save'
import { crisisOptions, earlierOf, gridNext, isStorm, overrideStep, stormDraftGuard, stormSays, type StormPuzzle } from './storm'

/** The opening call and the ending call (Chapter.ending: `chapter.end`) use the full-screen call layout. */
const FULL_SCREEN_EVENTS = /^(chapter\.start|chapter\.end$|choice:b\.open:)/
/** Coming into a screen: these beats play on every visit, like the first time (Beat.once does not apply). */
const ENTRY_EVENTS = /^(hotspot\.tap|closeup\.open|puzzle\.open|puzzle\.idle):/

// ---------- lookups ----------

export const findPuzzle = (ch: Chapter, id: string) => ch.puzzles.find(p => p.id === id)
const allHotspots = (ch: Chapter) => ch.scenes.flatMap(s => s.hotspots)

export function holds(c: Condition | undefined, s: Save): boolean {
  if (!c) return true
  if ('solved' in c) return s.solved.includes(c.solved)
  if ('notSolved' in c) return !s.solved.includes(c.notSolved)
  if ('hasEvidence' in c) return s.evidence.includes(c.hasEvidence)
  if ('lacksEvidence' in c) return !s.evidence.includes(c.lacksEvidence)
  if ('hasItem' in c) return s.items.includes(c.hasItem)
  if ('lacksItem' in c) return !s.items.includes(c.lacksItem)
  if ('flag' in c) return s.flags.includes(c.flag)
  if ('notFlag' in c) return !s.flags.includes(c.notFlag)
  if ('seenHotspots' in c) return s.seenHotspots.length >= c.seenHotspots
  if ('all' in c) return c.all.every(x => holds(x, s))
  if ('any' in c) return c.any.some(x => holds(x, s))
  return false
}

/** The puzzle an item's Open button opens now: the first in its list whose condition holds and that is not solved. */
export function itemTarget(item: Item, s: Save): string | null {
  const list = item.opens ? (Array.isArray(item.opens) ? item.opens : [item.opens]) : []
  return list.find(o => holds(o.when, s) && !s.solved.includes(o.puzzle))?.puzzle ?? null
}

/** The scene on screen: the last scene whose `when` holds (3: the port, then the cabin once 3.1 is solved). */
export function currentScene(ch: Chapter, s: Save): Scene {
  const open = ch.scenes.filter(sc => holds(sc.when, s))
  return open.at(-1) ?? ch.scenes.find(sc => sc.id === ch.startScene)!
}

export function hotspotState(h: Hotspot, s: Save): { state: HotspotState; index: number } {
  const index = h.states.findIndex(st => holds(st.when, s))
  return { state: h.states[index], index }
}

/** Stage of a multi-step puzzle, derived from the save. */
export function puzzleStage(ch: Chapter, s: Save, id: string): string | undefined {
  if (s.holding === id) return 'done'
  const p = findPuzzle(ch, id)
  if (p?.type === 'forecast') return s.flags.includes(`sorted:${id}`) ? 'prepare' : 'sort'
  if (p?.type === 'power-grid') return s.flags.includes(`spotted:${id}`) ? 'share' : 'spot'
  if (p?.type === 'override') return s.flags.includes(`authorized:${id}`) ? 'rules' : 'code'
  if (p?.type === 'crisis') return s.flags.includes(`night:${id}`) ? 'debrief' : 'night'
  if (p?.type === 'evidence-filter') {
    if (s.flags.includes(`verified:${id}`)) return 'filter'
    if (s.choices[id] === p.solution.challengeOption) return 'evidence'
    return 'challenge'
  }
  if (p?.type === 'grid-cipher') return s.flags.includes(`word:${id}`) ? 'followUp' : 'word'
  if (p?.type === 'text-compare') return s.flags.includes(`decided:${id}`) ? 'guess' : s.flags.includes(`found:${id}`) ? 'decide' : 'find'
  if (p?.type === 'field-check') return s.flags.includes(`visited:${id}`) ? 'label' : 'visit'
  if (p?.type === 'observation') return s.flags.includes(`visited:${id}`) ? 'card' : 'visit'
  if (p?.type === 'negotiation') return talkStep(p, (s.drafts[id] as Drafts['negotiation'] | undefined)?.played ?? []) === 'offer' ? 'offer' : 'talk'
  if (p?.type === 'layer-stack') return p.oneStep ? 'build' : s.flags.includes(`paired:${id}`) ? 'time' : s.flags.includes(`ordered:${id}`) ? 'pair' : 'order'
  if (p?.type === 'caller-check') return s.flags.includes(`proving:${id}`) ? 'prove' : 'ask'
  if (p?.type === 'cube-key') return s.flags.includes(`viewed:${id}`) ? 'turn' : s.flags.includes(`paired:${id}`) ? 'views' : 'pairs'
  if (p?.type === 'reef-sim') {
    const d = s.drafts[id] as Drafts['reef-sim'] | undefined
    if (!s.flags.includes(`sent:${id}`)) return 'goal'
    if (d?.asking) return 'ask'
    if (d?.plan && d.day < p.plans[d.plan].days.length - 1) return 'run'
    return 'rules'
  }
  if (p?.type === 'record-auth') {
    if (s.flags.includes(`restored:${id}`)) return 'decode'
    if (s.flags.includes(`reported:${id}`)) return 'restore'
    if (s.flags.includes(`visited:${id}`)) return 'report'
    if (s.flags.includes(`claimed:${id}`)) return 'visit'
    return 'claim'
  }
  if (p?.type === 'compass-repair') {
    if (s.flags.includes(`found:${id}`)) return 'ready'
    if (s.flags.includes(`diagnosed:${id}`)) return 'restore'
    if (s.flags.includes(`planned:${id}`)) return 'diagnose'
    return 'plan'
  }
  if (p?.type === 'signal-match') return s.flags.includes(`tested:${id}`) ? 'match' : 'selftest'
  if (p?.type === 'clue-lock') return s.flags.includes(`deck:${id}`) ? 'board' : s.flags.includes(`code:${id}`) ? 'deck' : 'code'
  if (p?.type === 'signal-map') {
    if (s.flags.includes(`traced:${id}`)) return 'settings'
    if (s.flags.includes(`verified:${id}`)) return 'trace'
    if (s.flags.includes(`answered:${id}`)) return 'verify'
    if (s.flags.includes(`connected:${id}`)) return 'wait'
    return 'connect'
  }
  if (p?.type === 'rule-table') {
    if (s.flags.includes(`signed:${id}`)) return 'tune'
    if (s.flags.includes(`filled:${id}`)) return 'check'
    if (s.flags.includes(`rule:${id}`)) return 'fill'
    return 'rule'
  }
  return undefined
}

/**
 * The hints for the step the puzzle is on, and the key their count is kept under: the puzzle id, or `<id>@<stage>`
 * when the step has its own hints (6.1), so each step starts again at hint 1.
 */
export function hintSet(ch: Chapter, s: Save, p: Puzzle): { key: string; hints: [string, string, string] } {
  const stage = puzzleStage(ch, s, p.id)
  const own = stage ? p.stageHints?.[stage] : undefined
  return own ? { key: `${p.id}@${stage}`, hints: own } : { key: p.id, hints: p.hints }
}

// ---------- small immutable helpers ----------

const add = (xs: string[], ...ys: string[]) => [...xs, ...ys.filter(y => !xs.includes(y))]

function grant(ch: Chapter, s: Save, r: Reward | undefined, cards: boolean): Save {
  if (!r) return s
  let next = { ...s, evidence: add(s.evidence, ...(r.evidence ?? [])), items: add(s.items, ...(r.items ?? [])), flags: add(s.flags, ...(r.flags ?? [])) }
  if (cards) {
    const newCards = [
      ...(r.items ?? []).filter(i => !s.items.includes(i)).map(i => ch.items.find(x => x.id === i)!),
      ...(r.evidence ?? []).filter(e => !s.evidence.includes(e)).map(e => ch.evidence.find(x => x.id === e)!),
    ].filter(Boolean).map(({ title, text, asset }) => ({ title, text, asset }))
    next = { ...next, rewardCards: [...next.rewardCards, ...newCards] }
  }
  return next
}

// ---------- dialogue ----------

/**
 * Put a beat's lines into the dialogue area according to its priority.
 * Feedback and triggers answer something the player just did, so they play now: they go right after the
 * current line and become the current line (the interrupted line can still be reached with ◀).
 * Guide lines go last and wait their turn.
 */
function queueLines(s: Save, lines: DialogueLine[], priority: Beat['priority']): Save {
  const d = s.dialogue
  if (!lines.length) return s
  if (d.ended || !d.lines.length) {
    return { ...s, dialogue: { lines, index: 0, browsing: false, ended: false } }
  }
  const now = priority !== 'guide'
  const at = now ? Math.min(d.index + 1, d.lines.length) : d.lines.length
  const merged = [...d.lines.slice(0, at), ...lines, ...d.lines.slice(at)]
  // Jump to the new lines when they answer the player, when the player was looking back, or when the queue had run out.
  const index = now || d.browsing || d.index >= d.lines.length ? at : d.index
  return { ...s, dialogue: { lines: merged, index, browsing: false, ended: false } }
}

/**
 * Drop lines not yet played, keeping the line on screen, the ones before it, and any line that still offers a
 * choice. Used when a puzzle is solved: what was still queued is old news.
 */
function dropUnplayed(s: Save): Save {
  const d = s.dialogue
  if (d.ended || !d.lines.length) return s
  const lines = d.lines.filter((l, i) => i <= d.index || l.choices?.length)
  return lines.length === d.lines.length ? s : { ...s, dialogue: { ...d, lines } }
}

/**
 * The player moves to another screen: lines not yet played belong to the screen they left, so drop them.
 * The line on screen and the ones before it stay for ◀. Whatever the new screen says comes next.
 */
function leaveScreen(s: Save): Save {
  const d = s.dialogue
  if (d.ended || !d.lines.length) return s
  return { ...s, dialogue: { lines: d.lines.slice(0, d.index + 1), index: d.index + 1, browsing: false, ended: true } }
}

/** NOVA's "what next" line for the current progress (Chapter.nextSteps, first match). */
function nextStep(ch: Chapter, s: Save): Save {
  const step = ch.nextSteps.find(n => holds(n.when, s))
  return step ? queueLines(s, [{ ...step.line, beat: 'next-step' }], 'guide') : s
}

/** Fire a story event: play every matching beat whose condition holds. */
/** Fill `{name}` in a line with values from the moment it fires (3.1: "Your digits add up to {sum}"). */
const fill = (text: string, vars?: Record<string, string>) => vars ? text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : text

export function fire(ch: Chapter, s: Save, event: string, vars?: Record<string, string>): Save {
  // An idle nudge plays once per visit to the puzzle (the UI may send it from a timer and from a tap)
  if (event.startsWith('puzzle.idle:') && s.firedEvents.includes(event)) return s
  let next = { ...s, firedEvents: add(s.firedEvents, event) }
  // Solving a puzzle is news: drop the unread backlog and play the solved lines now
  const solved = event.startsWith('puzzle.solved:')
  if (solved) next = dropUnplayed(next)
  // All beats for one event are queued together, in content order, at the most urgent of their priorities
  const lines: DialogueLine[] = []
  let priority: Beat['priority'] = solved ? 'trigger' : 'guide'
  for (const b of ch.beats) {
    if ((b.event !== event && !b.alsoOn?.includes(event)) || !holds(b.when, next)) continue
    if (b.once !== false && !ENTRY_EVENTS.test(event) && next.firedBeats.includes(b.id)) continue
    lines.push(...b.lines.map((l, i) => ({
      ...l,
      text: fill(l.text, vars),
      beat: b.id,
      ...(i === b.lines.length - 1 && b.choices ? { choices: b.choices } : {}),
      ...(FULL_SCREEN_EVENTS.test(event) ? { fullScreen: true } : {}),
    })))
    if (b.priority === 'feedback' || (b.priority === 'trigger' && priority === 'guide')) priority = b.priority
    next = { ...next, firedBeats: add(next.firedBeats, b.id) }
  }
  return queueLines(next, lines, priority)
}

/** Fire `unlock:<id>` once for every puzzle whose requirements have just been met. */
function announceUnlocks(ch: Chapter, s: Save): Save {
  let next = s
  for (const p of ch.puzzles) {
    const ev = `unlock:${p.id}`
    if (!next.solved.includes(p.id) && !next.firedEvents.includes(ev) && holds(p.requires, next)) next = fire(ch, next, ev)
  }
  return next
}

// ---------- puzzles ----------

/** Back in the room from a puzzle or close-up: drop that screen's unplayed lines and say what to do next. */
function backToRoom(ch: Chapter, s: Save): Save {
  if (s.within) return showCloseup(ch, { ...leaveScreen(s), within: null, review: null, openPuzzle: null }, s.within)
  return nextStep(ch, leaveScreen(s))
}

/** Open a hotspot's close-up without the usual tap (Back from a file, or the hotspot a solved puzzle opens next). */
function showCloseup(ch: Chapter, s: Save, id: string): Save {
  const h = allHotspots(ch).find(x => x.id === id)
  if (!h) return s
  const { state, index } = hotspotState(h, s)
  if (!state.closeup) return s
  let next: Save = { ...s, closeup: { hotspot: h.id, asset: state.closeup, flipped: false }, within: h.inside ?? null }
  const key = `${h.id}#${index}`
  if (!next.openedStates.includes(key)) next = grant(ch, { ...next, openedStates: add(next.openedStates, key) }, state.reward, false)
  return next
}

function openPuzzle(ch: Chapter, s: Save, id: string): Save {
  const p = findPuzzle(ch, id)
  if (!p || !holds(p.requires, s) || s.solved.includes(id)) return s
  const drafts = id in s.drafts ? s.drafts : { ...s.drafts, [id]: emptyDraft(p) }
  const firedEvents = s.firedEvents.filter(e => !e.startsWith(`puzzle.idle:${id}:`))
  return fire(ch, { ...s, openPuzzle: id, closeup: null, drafts, firedEvents }, `puzzle.open:${id}`)
}

function solve(ch: Chapter, s: Save, p: Puzzle): Save {
  let next: Save = { ...s, solved: add(s.solved, p.id), fails: { ...s.fails, [p.id]: 0 } }
  if (p.holdOnSolve) {
    // The cards wait until the story about this puzzle has been heard and the player presses its button
    const withCards = grant(ch, next, p.reward, true)
    next = { ...withCards, rewardCards: next.rewardCards, heldCards: withCards.rewardCards.slice(next.rewardCards.length) }
  } else next = grant(ch, next, p.reward, true)
  next = fire(ch, next, `puzzle.solved:${p.id}`)
  if (!p.holdOnSolve) next = moveOn(ch, next, p)
  else next = { ...next, holding: p.id }
  if (ch.puzzles.every(x => next.solved.includes(x.id))) next = { ...next, milestone: true }
  return announceUnlocks(ch, next)
}

/** A held puzzle lets go: at the chapter's end the report opens (it shows once the dialogue has ended), else move on. */
function release(ch: Chapter, s: Save, p: Puzzle): Save {
  // With an ending call, the last puzzle closes and the call plays in the scene (see endingDue)
  return s.milestone && !s.milestoneClosed && !hasEnding(ch) ? s : announceUnlocks(ch, moveOn(ch, s, p))
}

/** The chapter has an ending call: beats on `chapter.end` (9: Dr. Orion explains everything). */
export const hasEnding = (ch: Chapter) => ch.beats.some(b => b.event === 'chapter.end')

/** Every puzzle is solved, the last one has been left and its cards closed, and the ending call has not played yet. */
const endingDue = (ch: Chapter, s: Save) =>
  hasEnding(ch) && s.milestone && !s.milestoneClosed && !s.openPuzzle && !s.holding && !s.rewardCards.length && !s.heldCards?.length &&
  !s.firedEvents.includes('chapter.end')

/** The ending call: its evidence goes into the journal (the chapter-end page shows it), then its lines play. */
function playEnding(ch: Chapter, s: Save): Save {
  return fire(ch, grant(ch, { ...leaveScreen(s), review: null, closeup: null }, ch.ending.reward, false), 'chapter.end')
}

/** After a solve (or Continue on a held puzzle): the next puzzle in the same screen, a hotspot, or back to the scene. */
function moveOn(ch: Chapter, s: Save, p: Puzzle): Save {
  let next: Save = { ...s, holding: null }
  const follow = p.next === 'scene' ? undefined : p.next.find(n => holds(n.when, next))
  next = follow ? openPuzzle(ch, { ...next, openPuzzle: null }, follow.puzzle) : { ...next, openPuzzle: null }
  if (!follow && p.then) next = fire(ch, showCloseup(ch, next, p.then.open), `hotspot.tap:${p.then.open}`)
  else if (!follow && next.within) next = showCloseup(ch, { ...next, within: null }, next.within)
  else if (p.next === 'scene') next = fire(ch, next, `puzzle.left:${p.id}`)
  return next
}

function fail(ch: Chapter, s: Save, p: Puzzle, reason?: string, vars?: Record<string, string>): Save {
  const count = (s.fails[p.id] ?? 0) + 1
  let next: Save = { ...s, fails: { ...s.fails, [p.id]: count }, rejected: { ...s.rejected, [p.id]: s.drafts[p.id] } }
  const specific = reason ? `p.${p.id}.${reason}` : null
  next = fire(ch, next, specific && ch.beats.some(b => b.event === specific) ? specific : `puzzle.fail:${p.id}`, vars)
  if (count === 3) next = fire(ch, next, `puzzle.fail3:${p.id}`)
  return next
}

/** Story events that come from looking at a draft while the player works. */
function draftEvents(ch: Chapter, s: Save, p: Puzzle, draft: unknown, previous?: unknown): Save {
  let next = s
  if (p.type === 'pin-deduction') {
    const marks = (draft as Drafts['pin-deduction']).marks
    if (marks['0'] === 'out' && marks['9'] === 'out') next = fire(ch, next, `p.${p.id}.excluded-0-9`)
  }
  const asks = p.type === 'field-check' || p.type === 'record-auth' || p.type === 'observation'
  const visit = asks && puzzleStage(ch, s, p.id) === 'visit' ? (draft as { visit: string | null }).visit : null
  if (asks && visit) {
    const option = p.visit.options.find(o => o.id === visit)
    // Going on moves to the next step; "not yet" is cleared again so the question can be answered next time
    next = option?.proceeds
      ? dropUnplayed({ ...next, flags: add(next.flags, `visited:${p.id}`) })
      : { ...next, drafts: { ...next.drafts, [p.id]: { ...(draft as object), visit: null } } }
    if (option) next = fire(ch, next, `p.${p.id}.visit:${option.id}`)
  }
  if (p.type === 'graph-route') {
    const walk = draft as Drafts['graph-route']
    const q = p as RoutePuzzle
    const cost = routeCost(q, walk) ?? 0
    const walked = q.chargers ? routeWalk(q, walk) : null
    if (walked?.ranOut) next = fire(ch, next, `p.${p.id}.no-power`)
    const remaining = walked ? walked.remaining : q.energy - cost
    // A required stop reached before the stop that must come first.
    q.requiredOrder.forEach((stop, k) => {
      const at = walk.indexOf(stop)
      if (k > 0 && at >= 0 && !walk.slice(0, at).includes(q.requiredOrder[k - 1])) next = fire(ch, next, `p.${p.id}.order:${stop}`)
    })
    // A route with chargers starts with little power, so it warns only when nearly empty
    if (remaining < (q.chargers ? 2 : 5) && walk.at(-1) !== q.finish) next = fire(ch, next, `p.${p.id}.low-energy`)
    if (walk.at(-1) === q.finish && remaining < q.minimumRemaining) next = fire(ch, next, `p.${p.id}.exit-short`)
  }
  if (p.type === 'tuner') next = tunerHears(ch, next, p, draft as number)
  if (p.type === 'signal-match' && puzzleStage(ch, s, p.id) === 'selftest' && p.tests.every(t => (draft as Drafts['signal-match']).ran.includes(t.id))) {
    // Every test has run: the Compass reads the route and the signals' names
    next = fire(ch, dropUnplayed({ ...next, flags: add(next.flags, `tested:${p.id}`) }), `p.${p.id}.tested`)
  }
  if (p.type === 'signal-map') next = mapEvents(ch, next, p, draft as Drafts['signal-map'], previous as Drafts['signal-map'] | undefined)
  if (p.type === 'rule-table' && puzzleStage(ch, s, p.id) === 'check') {
    const before = previous as Drafts['rule-table'] | undefined
    const d = draft as Drafts['rule-table']
    for (const r of p.checkRows) {
      const want = String(applyRule(p.solution.rule, p.rows[r]))
      const typed = d.checks[r] ?? ''
      // Only when the player has typed as many digits as the answer has, and the value just changed
      if (typed !== (before?.checks[r] ?? '') && typed.length >= want.length && typed !== want) next = fire(ch, next, `p.${p.id}.check-wrong`)
    }
    // Every checked row now agrees with NOVA (and did not before): time to sign
    const agree = (x: Drafts['rule-table'] | undefined) => p.checkRows.every(r => (x?.checks[r] ?? '') === String(applyRule(p.solution.rule, p.rows[r])))
    if (agree(d) && !agree(before)) next = fire(ch, next, `p.${p.id}.checked`)
  }
  return next
}

/**
 * 3.2 reacts to the map as the player works: a ship put somewhere the log does not say, or a coast point the line
 * does not reach, gets an answer every time; once every source is found the settings step opens.
 */
function mapEvents(ch: Chapter, s: Save, p: SignalMapPuzzle, d: Drafts['signal-map'], before?: Drafts['signal-map']): Save {
  const stage = puzzleStage(ch, s, p.id)
  let next = s
  if (stage !== 'trace') return next
  for (const sig of p.signals) {
    const placed = d.placed[sig.id]
    if (placed && !sameCell(before?.placed[sig.id], placed) && !sameCell(placed, p.log[sig.id])) {
      next = fire(ch, next, `p.${p.id}.place-wrong`, { time: sig.time })
    }
    const picked = d.picked[sig.id]
    if (picked && picked !== before?.picked[sig.id] && sameCell(placed, p.log[sig.id]) && picked !== p.solution.sources[sig.id]) {
      next = fire(ch, next, `p.${p.id}.point-wrong`, { time: sig.time })
    }
  }
  if (p.signals.every(sig => sameCell(d.placed[sig.id], p.log[sig.id]) && d.picked[sig.id] === p.solution.sources[sig.id])) {
    next = fire(ch, dropUnplayed({ ...next, flags: add(next.flags, `traced:${p.id}`) }), `p.${p.id}.traced`)
  }
  return next
}

/**
 * The radio plays whatever is on the dial, no Listen button: a station plays at once (with its line), anything
 * else is static. The research network is not heard while turning; it answers only when the player tunes in
 * (submit), so sweeping the dial cannot find it. The cue changes only when the sound changes.
 */
function tunerHears(ch: Chapter, s: Save, p: Extract<Puzzle, { type: 'tuner' }>, f: number): Save {
  const station = p.stations.find(st => Math.abs(st.frequency - f) < 0.05)
  const sound = station ? station.sound : 'static'
  const cues = s.cues ?? {}
  const before = cues[p.id]
  let next = s
  if (before?.sound !== sound) next = { ...s, cues: { ...cues, [p.id]: { sound, count: (before?.count ?? 0) + 1 } } }
  if (station && before?.sound !== sound) return fire(ch, next, `p.${p.id}.tune:${station.sound}`)
  if (f >= p.max - 0.05) return fire(ch, next, `p.${p.id}.tune:max`)
  return next
}

/** Events the UI sends from inside a widget. */
// ---------- 8.1 negotiation ----------


/** A card's effects: it is played; a clue is learned unless the same offer was already made. Returns whether it repeats an offer. */
function playCard(s: Save, p: NegotiationPuzzle, cardId: string): { next: Save; again: boolean } {
  const card = p.cards.find(c => c.id === cardId)!
  const d = s.drafts[p.id] as Drafts['negotiation']
  const again = Boolean(card.give) && d.played.includes(card.id)
  let next: Save = { ...s, drafts: { ...s.drafts, [p.id]: { ...d, played: add(d.played, card.id) } } }
  if (card.learn && !again) next = { ...next, evidence: add(next.evidence, card.learn) }
  return { next, again }
}

/** A card from the board: NAVIGATOR's fixed reply; the end card closes the talk with a line for the clues learned. */
function talkCard(ch: Chapter, s: Save, p: NegotiationPuzzle, cardId: string): Save {
  const card = p.cards.find(c => c.id === cardId)
  if (!card || s.holding === p.id || s.solved.includes(p.id)) return s
  // Each step has its own cards (talkStep); cards of another step are not shown, so ignore them
  const step = talkStep(p, (s.drafts[p.id] as Drafts['negotiation']).played)
  if (step !== { ask: 'ask', offer: 'offer', end: 'end' }[card.kind]) return s
  // Ending the talk solves it; the solved lines start with NOVA's sum-up of the clues found
  if (card.kind === 'end') return solve(ch, s, p)
  const { next } = playCard(s, p, card.id)
  const after = fire(ch, dropUnplayed(next), `p.${p.id}.card:${card.id}`)
  // NOVA says what comes next once a step is complete
  const now = talkStep(p, (after.drafts[p.id] as Drafts['negotiation']).played)
  if (now === step) return after
  if (step !== 'ask') return fire(ch, after, `p.${p.id}.offered`)
  // Day 3 sharing on: NOVA has already picked the summary offer; the player can keep it or change it
  const d = after.drafts[p.id] as Drafts['negotiation']
  const picked = p.queue && after.flags.includes(p.queue.flag) ? { ...after, drafts: { ...after.drafts, [p.id]: { ...d, pick: p.queue.card } } } : after
  return fire(ch, picked, `p.${p.id}.asked`)
}

// ---------- 7.2 reef ----------

/** NOVA starts a plan on day 0 and says what it is ("plan:C-asked" adds that it does not need to ask). */
function reefPlan(ch: Chapter, s: Save, p: ReefSimPuzzle, plan: string): Save {
  const d = s.drafts[p.id] as Drafts['reef-sim']
  const next = dropUnplayed({ ...s, drafts: { ...s.drafts, [p.id]: { ...d, plan, day: 0, asking: false } } })
  const asked = plan === p.planIds.safe && p.rules.some(r => r.kind === 'ask' && d.rules.includes(r.id))
  return fire(ch, next, `p.${p.id}.plan:${plan}${asked ? '-asked' : ''}`)
}

/** One day on (or straight to the last day). The last day either solves the puzzle or fails with the plan's line. */
function reefStep(ch: Chapter, s: Save, p: ReefSimPuzzle, skip: boolean): Save {
  if (puzzleStage(ch, s, p.id) !== 'run') return s
  const d = s.drafts[p.id] as Drafts['reef-sim']
  const last = p.plans[d.plan!].days.length - 1
  const day = skip ? last : d.day + 1
  let next = dropUnplayed({ ...s, drafts: { ...s.drafts, [p.id]: { ...d, day } } })
  if (day < last) return p.sayDays[d.plan!]?.includes(day) ? fire(ch, next, `p.${p.id}.day:${d.plan}:${day}`) : next
  if (reefPasses(p, d.plan!)) return solve(ch, next, p)
  next = { ...next, flags: add(next.flags, `failed:${p.id}`) }
  return fail(ch, next, p, `fail:${d.plan}`)
}

/** The answer to "may I move them away?" (rule "ask Agent Z"). */
function reefAnswered(ch: Chapter, s: Save, p: ReefSimPuzzle, yes: boolean): Save {
  const d = s.drafts[p.id] as Drafts['reef-sim']
  const answer = reefAnswer(p, d.rules, yes)
  if (answer.kind === 'plan') return reefPlan(ch, s, p, answer.plan)
  return fail(ch, { ...s, drafts: { ...s.drafts, [p.id]: { ...d, asking: false } } }, p, 'refused')
}

// ---------- 9.1 layer stack, 9.2 caller check ----------

/** Turn ↻ or Flip ⇋ on one layer: only the layers this step lets the player move (the top two, then the bottom one). */
function moveLayer(ch: Chapter, s: Save, p: LayerStackPuzzle, move: 'turn' | 'flip', layer: string): Save {
  const stage = puzzleStage(ch, s, p.id)
  const at = p.solution.order.indexOf(layer)
  if (stage === 'build') { if (!p.layers.some(l => l.id === layer)) return s }
  else if (at < 0 || (stage === 'pair' ? at > 1 || (p.topFixed && at === 0) : stage === 'time' ? at !== 2 : true)) return s
  if (move === 'flip' && p.flip === false) return s
  const d = s.drafts[p.id] as Drafts['layer-stack']
  // A move clears the last Check's result, so its marks never point at a picture that has changed
  return { ...s, drafts: { ...s.drafts, [p.id]: { ...d, poses: { ...d.poses, [layer]: movePose(d.poses[layer], move) }, checked: null } } }
}

/**
 * A question card: Agent Z asks, both callers answer. The first time, NOVA comments on that question; once every
 * question is asked, the answers can be picked (flag `proving:<id>`).
 */
function askCaller(ch: Chapter, s: Save, p: CallerCheckPuzzle, question: string): Save {
  const stage = puzzleStage(ch, s, p.id)
  if ((stage !== 'ask' && stage !== 'prove') || !p.questions.some(q => q.id === question)) return s
  const d = s.drafts[p.id] as Drafts['caller-check']
  const fresh = !d.asked.includes(question)
  const asked = add(d.asked, question)
  let next = fire(ch, dropUnplayed({ ...s, drafts: { ...s.drafts, [p.id]: { ...d, asked } } }), `p.${p.id}.ask:${question}`)
  if (!fresh) return next
  next = fire(ch, next, `p.${p.id}.first:${question}`)
  if (stage === 'ask' && p.questions.every(q => asked.includes(q.id))) next = fire(ch, { ...next, flags: add(next.flags, `proving:${p.id}`) }, `p.${p.id}.asked:all`)
  return next
}

// ---------- Chapter 10 ----------

/** What a solved Chapter 10 puzzle leaves for later: the night (10.8) reads these. */
function stormKeep(p: StormPuzzle, s: Save, draft: unknown): Save {
  const keep = (key: string, value: string) => ({ ...s, choices: { ...s.choices, [`${p.id}:${key}`]: value } })
  if (p.type === 'forecast') return keep('prep', (draft as Drafts['forecast']).picks.join(','))
  if (p.type === 'schedule') {
    const d = draft as Drafts['schedule']
    return keep('extras', p.tasks.filter(t => !t.must && d.starts[t.id] != null).map(t => t.id).join(','))
  }
  if (p.type === 'coverage' && (draft as Drafts['coverage']).sites.length <= p.solution.fewest) return { ...s, flags: add(s.flags, `fewest:${p.id}`) }
  if (p.type === 'views' && (draft as Drafts['views']).heights.flat().reduce((a, b) => a + b, 0) === p.solution.fewest) return { ...s, flags: add(s.flags, `fewest:${p.id}`) }
  if (p.type === 'override') {
    const d = draft as Drafts['override']
    return { ...s, flags: [...s.flags, ...p.rules.map(r => `rule:${r.id}:${d.settings[r.id]}`).filter(f => !s.flags.includes(f))] }
  }
  if (p.type === 'crisis') return keep('answer', (draft as Drafts['crisis']).answer)
  return s
}

/** 10.8's buttons: next round, ask NOVA, pick an option for this round, fix an open problem. */
function crisisEvent(ch: Chapter, s: Save, p: CrisisPuzzle, what: string): Save {
  const d = (s.drafts[p.id] ?? emptyDraft(p)) as Drafts['crisis']
  // 05:00 → 06:00: the player moves on to the morning; the flag `dawn:<id>` lets the question replay on reopening
  if (what === 'dawn') return puzzleStage(ch, s, p.id) === 'debrief' && !d.dawn
    ? fire(ch, dropUnplayed({ ...s, flags: add(s.flags, `dawn:${p.id}`), drafts: { ...s.drafts, [p.id]: { ...d, dawn: true } } }), `p.${p.id}.dawn`)
    : s
  if (puzzleStage(ch, s, p.id) !== 'night') return s
  const round = p.rounds[d.round]
  const put = (next: Drafts['crisis']): Save => ({ ...s, drafts: { ...s.drafts, [p.id]: next } })
  if (what === 'next') {
    // The night starts, or the next round once this one has a pick
    if (d.round >= p.rounds.length - 1 || (round && !d.picks[round.id])) return s
    // The flag `hour:<round>:<id>` moves the story clock through the night
    const next = p.rounds[d.round + 1].id
    return fire(ch, dropUnplayed({ ...put({ ...d, round: d.round + 1 }), flags: add(s.flags, `hour:${next}:${p.id}`) }), `p.${p.id}.round:${next}`)
  }
  if (what === 'ask') return round ? fire(ch, dropUnplayed(s), `p.${p.id}.ask:${round.id}`) : s
  if (what.startsWith('pick:')) {
    const id = what.slice(5)
    if (!round || d.picks[round.id] || !crisisOptions(p, s, d.round, earlierOf(ch)).some(o => o.id === id)) return s
    return fire(ch, dropUnplayed(put({ ...d, picks: { ...d.picks, [round.id]: id } })), `p.${p.id}.pick:${id}`)
  }
  if (what.startsWith('fix:')) {
    const kind = what.slice(4)
    const keys = p.rounds.filter(r => r.options.find(o => o.id === d.picks[r.id])?.problem === kind).map(r => `${r.id}:${kind}`).filter(k => !d.fixed.includes(k))
    if (!keys.length) return s
    return fire(ch, dropUnplayed(put({ ...d, fixed: [...d.fixed, ...keys] })), `p.${p.id}.fix:${kind}`)
  }
  return s
}

function widgetEvent(ch: Chapter, s: Save, name: string): Save {
  const id = s.openPuzzle
  const p = id ? findPuzzle(ch, id) : undefined
  if (p?.type === 'layer-stack' && /^p\..+\.(turn|flip):/.test(name) && name.startsWith(`p.${p.id}.`)) {
    const [move, layer] = name.slice(`p.${p.id}.`.length).split(':') as ['turn' | 'flip', string]
    return moveLayer(ch, s, p, move, layer)
  }
  if (p?.type === 'caller-check' && name.startsWith(`p.${p.id}.ask:`)) return askCaller(ch, s, p, name.slice(`p.${p.id}.ask:`.length))
  if (p?.type === 'crisis' && name.startsWith(`p.${p.id}.`)) return crisisEvent(ch, s, p, name.slice(`p.${p.id}.`.length))
  if (p?.type === 'override' && name === `p.${p.id}.next` && puzzleStage(ch, s, p.id) === 'rules') {
    const d = s.drafts[p.id] as Drafts['override']
    return (d.at ?? 0) < 0 ? { ...s, drafts: { ...s.drafts, [p.id]: { ...d, at: 0 } } } : s
  }
  if (p?.type === 'power-grid' && name === `p.${p.id}.next` && puzzleStage(ch, s, p.id) === 'share') {
    // 10.2: the player finished a sharing step and taps Next; NOVA explains the next one
    const d = s.drafts[p.id] as Drafts['power-grid'], next = gridNext(p, d)
    return next ? fire(ch, dropUnplayed({ ...s, drafts: { ...s.drafts, [p.id]: { ...d, shown: next } } }), `p.${p.id}.step:${next}`) : s
  }
  if (p?.type === 'reef-sim' && (name === `p.${p.id}.next` || name === `p.${p.id}.skip`)) return reefStep(ch, s, p, name.endsWith('.skip'))
  if (p?.type === 'negotiation' && name.startsWith(`p.${p.id}.card:`)) return talkCard(ch, s, p, name.slice(`p.${p.id}.card:`.length))
  if (p?.type === 'cube-key' && name.startsWith(`p.${p.id}.roll:`)) {
    const move = name.slice(`p.${p.id}.roll:`.length) as 'up' | 'down' | 'left' | 'right'
    if (puzzleStage(ch, s, p.id) !== 'turn' || !['up', 'down', 'left', 'right'].includes(move)) return s
    const d = s.drafts[p.id] as Drafts['cube-key']
    return { ...s, drafts: { ...s.drafts, [p.id]: { ...d, cube: turnCube(d.cube, move) } } }
  }
  if (p?.type === 'rule-table') {
    const stage = puzzleStage(ch, s, p.id)
    // NOVA fills the table once the rule is chosen; the Compass ring locks once the key is signed
    if (name === `p.${p.id}.fill` && stage === 'fill') return fire(ch, { ...s, flags: add(s.flags, `filled:${p.id}`) }, name)
    if (name === `p.${p.id}.lock` && stage === 'tune') return solve(ch, s, p)
    if (name === `p.${p.id}.fill` || name === `p.${p.id}.lock`) return s
  }
  if (p?.type === 'record-auth' && name.startsWith(`p.${p.id}.ask:`)) {
    // 6.1: the buttons on the claim step; "not enough information" and "check the real theatre" move on to the visit
    if (puzzleStage(ch, s, p.id) !== 'claim') return s
    const ask = p.asks.find(a => name === `p.${p.id}.ask:${a.id}`)
    if (!ask) return s
    return ask.proceeds ? fire(ch, dropUnplayed({ ...s, flags: add(s.flags, `claimed:${p.id}`) }), name) : fire(ch, s, name)
  }
  if (p?.type === 'record-auth' && name === `p.${p.id}.back`) {
    // 6.1: from the visit question back to the broken record, to read it again; its opening plays again
    if (puzzleStage(ch, s, p.id) !== 'visit') return s
    const draft = s.drafts[p.id] as Drafts['record-auth']
    const next = { ...s, flags: s.flags.filter(f => f !== `claimed:${p.id}`), drafts: { ...s.drafts, [p.id]: { ...draft, visit: null } } }
    return fire(ch, dropUnplayed(next), `puzzle.open:${p.id}`)
  }
  if (p?.type === 'signal-map' && name === `p.${p.id}.insert`) {
    // The relay card goes into the screen: only on the connect step, and only with the card in hand
    if (puzzleStage(ch, s, p.id) !== 'connect') return s
    if (!s.items.includes(p.card)) return fire(ch, s, `p.${p.id}.no-card`)
    return fire(ch, dropUnplayed({ ...s, flags: add(s.flags, `connected:${p.id}`) }), `p.${p.id}.connected`)
  }
  if (p?.type === 'signal-map' && name === `p.${p.id}.answer`) {
    // Continue on the new-connection pop-up: NAVIGATOR comes in with the ship's positions
    if (puzzleStage(ch, s, p.id) !== 'wait') return s
    return fire(ch, dropUnplayed({ ...s, flags: add(s.flags, `answered:${p.id}`) }), `p.${p.id}.navigator`)
  }
  if (p?.type === 'evidence-filter' && name === `p.${p.id}.verify`) {
    // Verify only means something on the evidence step (after "Check NOVA against our evidence")
    if (puzzleStage(ch, s, p.id) !== 'evidence') return s
    const slots = (s.drafts[p.id] as Drafts['evidence-filter']).slots
    const wanted = p.solution.evidence
    if (slots.some(e => !e || !wanted.some(w => w.id === e))) return fire(ch, s, `p.${p.id}.verify:irrelevant`)
    if (wanted.some(w => w.needsFlag && !s.flags.includes(w.needsFlag))) {
      // First time a gentle question; from the second time on, a clearer nudge to go and flip the photo
      const ev = `p.${p.id}.verify:photo-unflipped`
      return fire(ch, s, s.firedEvents.includes(ev) ? `${ev}-again` : ev)
    }
    return fire(ch, { ...s, flags: add(s.flags, `verified:${p.id}`) }, `p.${p.id}.verify:ok`)
  }
  return fire(ch, s, name)
}

// ---------- parent controls ----------

/** Puzzles a puzzle needs first: `solved` conditions in its requirements, and the puzzle it continues from. */
function needs(ch: Chapter, p: Puzzle): string[] {
  const out: string[] = []
  const walk = (c: Condition | undefined) => {
    if (!c) return
    if ('solved' in c) out.push(c.solved)
    if ('all' in c) c.all.forEach(walk)
    if ('any' in c && c.any.length) walk(c.any[0])
  }
  walk(p.requires)
  if ('after' in p.entry) out.push(p.entry.after)
  return [...new Set(out)].filter(id => findPuzzle(ch, id))
}

/** The puzzle and everything it needs, prerequisites first. */
function withPrerequisites(ch: Chapter, id: string, seen = new Set<string>()): string[] {
  if (seen.has(id)) return []
  seen.add(id)
  const p = findPuzzle(ch, id)
  if (!p) return []
  return [...needs(ch, p).flatMap(n => withPrerequisites(ch, n, seen)), id]
}

/** The puzzle and every puzzle that (directly or not) needs it. */
function withDependents(ch: Chapter, id: string): string[] {
  const out = new Set([id])
  let grew = true
  while (grew) {
    grew = false
    for (const p of ch.puzzles) {
      if (!out.has(p.id) && needs(ch, p).some(n => out.has(n))) { out.add(p.id); grew = true }
    }
  }
  return [...out]
}

function parentSkip(ch: Chapter, s: Save, id: string): Save {
  let next = s
  for (const pid of withPrerequisites(ch, id)) {
    if (next.solved.includes(pid)) continue
    const p = findPuzzle(ch, pid)!
    next = grant(ch, { ...next, solved: add(next.solved, pid) }, p.reward, false)
  }
  if (next.openPuzzle && next.solved.includes(next.openPuzzle)) next = { ...next, openPuzzle: null }
  next = announceUnlocks(ch, next)
  // A parent who skips to the end goes straight to the chapter-end page
  if (ch.puzzles.every(x => next.solved.includes(x.id))) {
    // The ending call is skipped too; its evidence still goes into the journal
    next = { ...next, milestone: true, dialogue: { ...next.dialogue, ended: true, browsing: false } }
    if (hasEnding(ch) && !next.firedEvents.includes('chapter.end')) next = grant(ch, { ...next, firedEvents: add(next.firedEvents, 'chapter.end') }, ch.ending.reward, false)
  }
  return next
}

/**
 * A save written before a puzzle was redesigned can hold a draft in the old shape (Chapter 6.1 changed type on
 * 2026-12-07). An unsolved puzzle whose draft lacks a field of the current empty draft is reset, as the parent's
 * Reset would; a solved one only gets a fresh draft.
 */
export function fitSave(ch: Chapter, s: Save): Save {
  let next = s
  for (const [id, draft] of Object.entries(s.drafts)) {
    const p = findPuzzle(ch, id)
    if (!p) continue
    const empty = emptyDraft(p)
    const fits = Array.isArray(empty) ? Array.isArray(draft)
      : typeof draft === 'object' && draft !== null && !Array.isArray(draft) &&
        Object.keys(empty as object).every(k => k in draft)
    if (fits) continue
    next = next.solved.includes(id)
      ? { ...next, drafts: { ...next.drafts, [id]: empty }, rejected: { ...next.rejected, [id]: undefined } }
      : parentReset(ch, next, id)
  }
  return next
}

function parentReset(ch: Chapter, s: Save, id: string): Save {
  const ids = withDependents(ch, id)
  const touches = (event: string) => ids.some(pid =>
    event === `puzzle.open:${pid}` || event === `puzzle.solved:${pid}` || event === `unlock:${pid}` ||
    event.startsWith(`p.${pid}.`) || event.startsWith(`choice:${pid}:`) || event.startsWith(`puzzle.fail`) && event.endsWith(`:${pid}`) ||
    event.startsWith(`puzzle.idle:${pid}:`))
  const rewards = ids.map(pid => findPuzzle(ch, pid)!.reward)
  const drop = (xs: string[], key: 'evidence' | 'items' | 'flags') => xs.filter(x => !rewards.some(r => (r[key] ?? []).includes(x)))
  const omit = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !ids.includes(k) && !ids.some(pid => k.startsWith(`${pid}@`))))
  let next: Save = {
    ...s,
    solved: s.solved.filter(x => !ids.includes(x)),
    evidence: drop(s.evidence, 'evidence'),
    items: drop(s.items, 'items'),
    flags: drop(s.flags, 'flags').filter(f => !ids.some(pid => f.endsWith(`:${pid}`))),
    drafts: omit(s.drafts), hintsUsed: omit(s.hintsUsed), fails: omit(s.fails), choices: omit(s.choices),
    firedBeats: s.firedBeats.filter(b => !ch.beats.some(x => x.id === b && touches(x.event))),
    firedEvents: s.firedEvents.filter(e => !touches(e)),
    openPuzzle: s.openPuzzle && ids.includes(s.openPuzzle) ? null : s.openPuzzle,
    holding: s.holding && ids.includes(s.holding) ? null : s.holding ?? null,
    heldCards: s.holding && ids.includes(s.holding) ? [] : s.heldCards,
    milestone: false,
  }
  // Hotspot rewards that only made sense after a reset puzzle (e.g. the binder after 1.5) are taken back too.
  for (const h of allHotspots(ch)) {
    h.states.forEach((st, i) => {
      const key = `${h.id}#${i}`
      if (!next.openedStates.includes(key) || holds(st.when, next)) return
      next = {
        ...next,
        openedStates: next.openedStates.filter(k => k !== key && k !== `${key}#take`),
        evidence: next.evidence.filter(e => ![...(st.reward?.evidence ?? []), ...(st.take?.reward.evidence ?? [])].includes(e)),
        items: next.items.filter(e => ![...(st.reward?.items ?? []), ...(st.take?.reward.items ?? [])].includes(e)),
      }
    })
  }
  return next
}

// ---------- public API ----------

/** A new chapter starts with the phone ringing; nothing is said until the player answers. */
export function start(ch: Chapter, now = new Date()): Save {
  const s = emptySave(ch.id)
  const items = ch.start?.items ?? [], evidence = ch.start?.evidence ?? []
  return { ...s, items: [...items], evidence: [...evidence], journalSeen: items.length + evidence.length, updatedAt: now.toISOString() }
}

/** True until the player answers the opening call. */
export function ringing(s: Save): boolean {
  return !s.firedEvents.includes('chapter.start')
}

export function reduce(ch: Chapter, s: Save, a: Action, now = new Date()): Save {
  let next = apply(ch, s, a, now)
  if (next === s) return s
  // A new scene (3: the cabin once 3.1 is solved) says hello, after whatever the action itself said
  const was = currentScene(ch, s).id, is = currentScene(ch, next).id
  if (was !== is && !ringing(next)) next = fire(ch, next, `scene.enter:${is}`)
  if (endingDue(ch, next)) next = playEnding(ch, next)
  return { ...next, updatedAt: now.toISOString() }
}

function apply(ch: Chapter, s: Save, a: Action, now: Date): Save {
  switch (a.type) {
    case 'tapHotspot': {
      const h = allHotspots(ch).find(x => x.id === a.id)
      if (!h) return s
      const { state, index } = hotspotState(h, s)
      if (state.status === 'hidden') return s
      let next: Save = leaveScreen({ ...s, review: null, within: h.inside ?? null, seenHotspots: h.id === 'summary' ? s.seenHotspots : add(s.seenHotspots, h.id) })
      const key = `${h.id}#${index}`
      if (!next.openedStates.includes(key)) next = grant(ch, { ...next, openedStates: add(next.openedStates, key) }, state.reward, false)
      next = fire(ch, next, `hotspot.tap:${h.id}`)
      if (state.puzzle) next = openPuzzle(ch, next, state.puzzle)
      else if (state.review?.some(id => next.solved.includes(id))) {
        next = nextStep(ch, fire(ch, { ...next, review: h.id, closeup: null }, 'review.open'))
      } else if (state.closeup) {
        next = { ...next, closeup: { hotspot: h.id, asset: state.closeup, flipped: false } }
        next = fire(ch, next, `closeup.open:${h.id}`)
      }
      return announceUnlocks(ch, next)
    }
    case 'flipCard': {
      if (!s.closeup) return s
      const h = allHotspots(ch).find(x => x.id === s.closeup!.hotspot)!
      const { state } = hotspotState(h, s)
      if (!state.cards?.[a.index]) return s
      const turned = s.cardsTurned?.[h.id] ?? []
      if (turned.includes(a.index)) return s
      return { ...s, cardsTurned: { ...s.cardsTurned, [h.id]: [...turned, a.index] } }
    }
    case 'flipCloseup': {
      if (!s.closeup) return s
      const h = allHotspots(ch).find(x => x.id === s.closeup!.hotspot)!
      const { state } = hotspotState(h, s)
      if (!state.flip) return s
      const flipped = !s.closeup.flipped
      let next: Save = { ...s, closeup: { ...s.closeup, flipped }, flags: flipped ? add(s.flags, state.flip.flag) : s.flags }
      if (flipped) next = fire(ch, next, `closeup.flip:${h.id}`)
      return next
    }
    case 'closeCloseup':
      return s.closeup ? backToRoom(ch, { ...s, closeup: null }) : s
    case 'takeFromCloseup': {
      if (!s.closeup) return s
      const h = allHotspots(ch).find(x => x.id === s.closeup!.hotspot)!
      const { state, index } = hotspotState(h, s)
      const key = `${h.id}#${index}#take`
      if (!state.take || s.openedStates.includes(key)) return s
      const next = grant(ch, { ...s, openedStates: add(s.openedStates, key) }, state.take.reward, true)
      return announceUnlocks(ch, fire(ch, next, `closeup.take:${h.id}`))
    }
    case 'back':
      if (s.review) return s.within ? backToRoom(ch, { ...s, review: null }) : { ...s, review: null }
      if (s.closeup) return backToRoom(ch, { ...s, closeup: null })
      if (s.openPuzzle) {
        // Leaving a held puzzle early: its cards still come up
        const cards = s.heldCards ?? []
        return backToRoom(ch, { ...s, openPuzzle: null, holding: null, rewardCards: [...s.rewardCards, ...cards], heldCards: [], releasing: false })
      }
      return s
    case 'dialogueBack': {
      const d = s.dialogue
      return d.index > 0 ? { ...s, dialogue: { ...d, index: d.index - 1, browsing: true, ended: false } } : s
    }
    case 'dialogueForward': {
      const d = s.dialogue
      if (d.index >= d.lines.length - 1) return s
      const index = d.index + 1
      return { ...s, dialogue: { ...d, index, browsing: index < d.lines.length - 1 && d.browsing } }
    }
    case 'dialogueReplay':
      return s
    case 'dialogueEnded': {
      const d = s.dialogue
      const line = d.lines[d.index]
      if (!line || line.id !== a.lineId || d.browsing || line.choices) return s
      if (d.index < d.lines.length - 1) return { ...s, dialogue: { ...d, index: d.index + 1 } }
      return { ...s, dialogue: { ...d, ended: true } }
    }
    case 'choose': {
      const d = s.dialogue
      const line = d.lines[d.index]
      if (!line?.choices?.some(c => c.id === a.optionId)) return s
      const context = s.openPuzzle ?? line.beat
      const lines = d.lines.map((l, i) => (i === d.index ? { ...l, choices: undefined } : l))
      let next: Save = { ...s, choices: { ...s.choices, [context]: a.optionId }, dialogue: { ...d, lines, ended: d.index === d.lines.length - 1 } }
      next = fire(ch, next, `choice:${context}:${a.optionId}`)
      if (context === 'b.open') next = fire(ch, next, `scene.enter:${currentScene(ch, next).id}`)
      const open = s.openPuzzle ? findPuzzle(ch, s.openPuzzle) : undefined
      if (open?.type === 'reef-sim' && puzzleStage(ch, next, open.id) === 'ask') next = reefAnswered(ch, next, open, a.optionId === 'yes')
      return next
    }
    case 'hint': {
      const id = s.openPuzzle
      const p = id ? findPuzzle(ch, id) : undefined
      if (!p) return s
      const { key, hints } = hintSet(ch, s, p)
      const used = s.hintsUsed[key] ?? 0
      if (used >= 3) return s
      const level = (used + 1) as 1 | 2 | 3
      const line: DialogueLine = { id: `hint.${key}.${level}`, beat: `hint.${p.id}`, speaker: 'NOVA', text: hints[used], hintLevel: level }
      return queueLines({ ...s, hintsUsed: { ...s.hintsUsed, [key]: level } }, [line], 'feedback')
    }
    case 'draft': {
      const p = findPuzzle(ch, a.puzzleId)
      if (!p || s.openPuzzle !== p.id || s.holding === p.id) return s
      // Chapter 10: only the moves the step allows
      if (isStorm(p)) {
        const old = s.drafts[p.id] ?? emptyDraft(p)
        const guarded = stormDraftGuard(p, old, a.draft, puzzleStage(ch, s, p.id))
        const kept = { ...s, drafts: { ...s.drafts, [p.id]: guarded } }
        // 10.1 and 10.2: NOVA answers each tap straight away
        return stormSays(p, old, a.draft, guarded, puzzleStage(ch, s, p.id)).reduce((n, e) => fire(ch, n, `p.${p.id}.${e}`), kept)
      }
      // 9.1 and 9.2: the widget sets only its own fields; poses, checks, questions and the key are the engine's
      if (p.type === 'layer-stack') {
        const d = s.drafts[p.id] as Drafts['layer-stack'], w = a.draft as Drafts['layer-stack']
        const stage = puzzleStage(ch, s, p.id)
        if (stage !== 'order' && stage !== 'build') return s
        // A new order clears the last Check's marks
        const moved = w.order.join() !== d.order.join()
        return { ...s, drafts: { ...s.drafts, [p.id]: { ...d, order: [...w.order], pick: w.pick, checked: moved ? null : d.checked } } }
      }
      if (p.type === 'caller-check') {
        // A pick only on the 'prove' step, and only a caller on the call
        const d = s.drafts[p.id] as Drafts['caller-check'], w = a.draft as Drafts['caller-check']
        if (puzzleStage(ch, s, p.id) !== 'prove') return s
        return { ...s, drafts: { ...s.drafts, [p.id]: { ...d, pick: p.callers.some(c => c.id === w.pick) ? w.pick : null } } }
      }
      return draftEvents(ch, { ...s, drafts: { ...s.drafts, [p.id]: a.draft } }, p, a.draft, s.drafts[p.id])
    }
    case 'submit': {
      const p = findPuzzle(ch, a.puzzleId)
      if (!p || s.openPuzzle !== p.id) return s
      if (s.holding === p.id) {
        // Continue: only once NOVA is on the last line; that line ends here. With the chapter done, the report opens
        const d = s.dialogue
        if (!d.ended && d.index < d.lines.length - 1) return s
        const ended: Save = d.ended ? s : { ...s, dialogue: { ...d, ended: true } }
        if (ended.heldCards?.length) return { ...ended, rewardCards: [...ended.rewardCards, ...ended.heldCards], heldCards: [], releasing: true }
        return release(ch, ended, p)
      }
      const stage = puzzleStage(ch, s, p.id)
      let draft = s.drafts[p.id]
      if (!canSubmit(p, draft, stage)) return s
      // 10.7: one rule at a time. Check tests the shown rule; once it has passed, Check moves on to the next rule
      if (p.type === 'override' && stage === 'rules') {
        const d = draft as Drafts['override'], step = overrideStep(p, d)
        if (step.passed && !step.last) return { ...s, drafts: { ...s.drafts, [p.id]: { ...d, at: step.at + 1 } } }
        draft = { ...d, ran: { ...(d.ran ?? {}), [step.rule.id]: d.settings[step.rule.id] } }
        s = { ...s, drafts: { ...s.drafts, [p.id]: draft } }
        if (!overrideStep(p, draft as Drafts['override']).passed) return fail(ch, s, p, 'test')
        if (!step.last) return s
      }
      if (p.type === 'layer-stack' && stage !== 'order') {
        // The checklist shows what this Check found, until the next Check
        const d = draft as Drafts['layer-stack']
        const counts = stackCounts(p, d.poses, stage === 'pair' ? 2 : 3)
        draft = { ...d, checked: Object.fromEntries(stackChecks(stage === 'pair').map(k => [k, counts[k]])) }
        s = { ...s, drafts: { ...s.drafts, [p.id]: draft } }
      }
      // 3.1: the cabin button stays locked until boarding time
      if (p.type === 'clue-lock' && stage === 'board' && p.board.notBefore && now < new Date(p.board.notBefore)) return fail(ch, s, p, 'too-early')
      const result = check(p, draft, stage)
      if (!result.ok) return fail(ch, s, p, result.reason, result.vars)
      // 8.1: Confirm plays the chosen offer
      if (p.type === 'negotiation') {
        const d = draft as Drafts['negotiation']
        return talkCard(ch, { ...s, drafts: { ...s.drafts, [p.id]: { ...d, pick: null } } }, p, d.pick!)
      }
      if (p.type === 'grid-cipher' && stage === 'word') {
        return fire(ch, { ...s, flags: add(s.flags, `word:${p.id}`) }, `p.${p.id}.word-solved`)
      }
      if (p.type === 'reef-sim') {
        // The goal goes to NOVA (plan A), or the rules are updated: NOVA asks first or starts a plan
        if (stage === 'goal') return reefPlan(ch, { ...s, flags: add(s.flags, `sent:${p.id}`) }, p, p.planIds.first)
        const decision = reefDecision(p, (draft as Drafts['reef-sim']).rules)
        if (decision.kind === 'ask') return fire(ch, dropUnplayed({ ...s, drafts: { ...s.drafts, [p.id]: { ...(draft as Drafts['reef-sim']), asking: true } } }), `p.${p.id}.ask`)
        if (decision.kind === 'plan') return reefPlan(ch, s, p, decision.plan)
        return s
      }
      if (p.type === 'observation') {
        // What was seen goes on the sea-notes card (evidence upgrades keyed by these flags)
        const picks = Object.values((draft as Drafts['observation']).picks).flat()
        return solve(ch, { ...s, flags: [...s.flags, ...picks.map(o => `saw:${o}:${p.id}`).filter(f => !s.flags.includes(f))] }, p)
      }
      // Multi-step puzzles: each step's success sets a flag (which moves the stage on) and fires its own event
      const step: Record<string, [string, string]> = {
        'text-compare:find': ['found', 'found'], 'text-compare:decide': ['decided', 'decided'],
        'rule-table:rule': ['rule', 'rule-ok'], 'rule-table:check': ['signed', 'signed'],
        'compass-repair:diagnose': ['diagnosed', 'diagnosed'], 'compass-repair:restore': ['found', 'found'],
        'clue-lock:code': ['code', 'code-ok'], 'clue-lock:deck': ['deck', 'deck-ok'], 'signal-map:verify': ['verified', 'verified'],
        'record-auth:report': ['reported', 'reported'], 'record-auth:restore': ['restored', 'restored'],
        'cube-key:pairs': ['paired', 'paired'], 'cube-key:views': ['viewed', 'viewed'],
        'layer-stack:order': ['ordered', 'ordered'], 'layer-stack:pair': ['paired', 'paired'],
        'forecast:sort': ['sorted', 'sorted'], 'power-grid:spot': ['spotted', 'spotted'], 'override:code': ['authorized', 'authorized'],
        'crisis:night': ['night', 'ended'],
      }
      const next = step[`${p.type}:${stage}`]
      // 9.1: the next step starts with an empty checklist
      if (next && p.type === 'layer-stack') s = { ...s, drafts: { ...s.drafts, [p.id]: { ...(draft as Drafts['layer-stack']), checked: null } } }
      // 10.7: once authorized, the rules wait behind an AUTHORIZED screen until the player taps Next (draft at -1)
      if (next && p.type === 'override') s = { ...s, drafts: { ...s.drafts, [p.id]: { ...(draft as Drafts['override']), at: -1 } } }
      // A new step: what the last step still had queued is old news (like a solve)
      if (next) return fire(ch, dropUnplayed({ ...s, flags: add(s.flags, `${next[0]}:${p.id}`) }), `p.${p.id}.${next[1]}`)
      if (p.type === 'compass-repair' && stage === 'plan') {
        // The plan is kept (Chapters 8–9 look back at it); the Compass refuses remote access, so both go on by hand
        const plan = (draft as Drafts['compass-repair']).plan!
        const kept = { ...s, flags: add(s.flags, `planned:${p.id}`), choices: { ...s.choices, [`${p.id}:plan`]: plan } }
        return fire(ch, dropUnplayed(kept), `p.${p.id}.plan:${plan === p.refusedPlan ? 'refused' : 'accepted'}`)
      }
      if (p.type === 'signal-map') {
        // NOVA's switches are kept (Chapter 8 looks back at them); any setting is fine
        return solve(ch, { ...s, choices: { ...s.choices, [`${p.id}:settings`]: JSON.stringify((draft as Drafts['signal-map']).settings) } }, p)
      }
      if (isStorm(p)) return solve(ch, stormKeep(p, s, draft), p)
      if (p.type === 'text-compare') {
        // The guess is kept (Chapter 9 looks back at it); any answer is fine
        const guess = (draft as Drafts['text-compare']).guess!
        return solve(ch, { ...s, choices: { ...s.choices, [`${p.id}:guess`]: guess } }, p)
      }
      return solve(ch, s, p)
    }
    case 'openMilestone':
      return s.milestone && s.milestoneClosed
        ? { ...s, milestoneClosed: false, review: null, closeup: null, openPuzzle: null, dialogue: { ...s.dialogue, ended: true, browsing: false } }
        : s
    case 'closeMilestone':
      return s.milestone && !s.milestoneClosed ? backToRoom(ch, { ...s, milestoneClosed: true, openPuzzle: s.holding ? null : s.openPuzzle, holding: null }) : s
    case 'acknowledgeRewards': {
      if (!s.rewardCards.length) return s
      const closed: Save = { ...s, rewardCards: [], releasing: false }
      const held = s.releasing && s.holding ? findPuzzle(ch, s.holding) : undefined
      return held ? release(ch, closed, held) : closed
    }
    case 'openJournal':
      return { ...s, journalSeen: s.evidence.length + s.items.length }
    case 'setMode':
      return s.mode === a.mode ? s : { ...s, mode: a.mode }
    case 'event':
      return widgetEvent(ch, s, a.name)
    case 'answerCall':
      return ringing(s) ? fire(ch, s, 'chapter.start') : s
    case 'useItem': {
      // The Open button on an item card opens its puzzle (3.1: the Compass shows its message)
      const item = ch.items.find(x => x.id === a.id)
      const target = item && s.items.includes(item.id) ? itemTarget(item, s) : null
      if (!target) return s
      const next = leaveScreen({ ...s, review: null, closeup: null, within: null })
      return openPuzzle(ch, fire(ch, next, `item.use:${item!.id}`), target)
    }
    case 'parentSkip':
      return parentSkip(ch, s, a.puzzleId)
    case 'parentReset':
      return parentReset(ch, s, a.puzzleId)
  }
}
