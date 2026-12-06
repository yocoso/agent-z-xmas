/**
 * Chapter engine: a pure state machine. `start` creates a save, `reduce` applies one Action and returns a
 * new save. Story reactions (dialogue beats) are found by event name in the chapter data; the engine never
 * contains story text.
 */
import type { Beat, Chapter, Condition, Hotspot, HotspotState, Puzzle, Reward, RoutePuzzle } from '../contracts/chapter'
import type { Action, Drafts } from '../contracts/view'
import { canSubmit, check, emptyDraft, routeCost } from './puzzles'
import { emptySave, type DialogueLine, type Save } from './save'

const FULL_SCREEN_EVENTS = /^(chapter\.start|choice:b\.open:)/

// ---------- lookups ----------

export const findPuzzle = (ch: Chapter, id: string) => ch.puzzles.find(p => p.id === id)
const allHotspots = (ch: Chapter) => ch.scenes.flatMap(s => s.hotspots)

export function holds(c: Condition | undefined, s: Save): boolean {
  if (!c) return true
  if ('solved' in c) return s.solved.includes(c.solved)
  if ('notSolved' in c) return !s.solved.includes(c.notSolved)
  if ('hasEvidence' in c) return s.evidence.includes(c.hasEvidence)
  if ('hasItem' in c) return s.items.includes(c.hasItem)
  if ('lacksItem' in c) return !s.items.includes(c.lacksItem)
  if ('flag' in c) return s.flags.includes(c.flag)
  if ('notFlag' in c) return !s.flags.includes(c.notFlag)
  if ('seenHotspots' in c) return s.seenHotspots.length >= c.seenHotspots
  if ('all' in c) return c.all.every(x => holds(x, s))
  if ('any' in c) return c.any.some(x => holds(x, s))
  return false
}

export function hotspotState(h: Hotspot, s: Save): { state: HotspotState; index: number } {
  const index = h.states.findIndex(st => holds(st.when, s))
  return { state: h.states[index], index }
}

/** Stage of a multi-step puzzle, derived from the save. */
export function puzzleStage(ch: Chapter, s: Save, id: string): string | undefined {
  const p = findPuzzle(ch, id)
  if (p?.type === 'evidence-filter') {
    if (s.flags.includes(`verified:${id}`)) return 'filter'
    if (s.choices[id] === p.solution.challengeOption) return 'evidence'
    return 'challenge'
  }
  if (p?.type === 'grid-cipher') return s.flags.includes(`word:${id}`) ? 'followUp' : 'word'
  return undefined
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

/** Put a beat's lines into the dialogue area according to its priority. */
function queueLines(s: Save, lines: DialogueLine[], priority: Beat['priority']): Save {
  const d = s.dialogue
  if (!lines.length) return s
  if (d.ended || !d.lines.length) {
    return { ...s, dialogue: { lines, index: 0, browsing: false, ended: false } }
  }
  // Never cut a line in half: feedback and triggers go right after the line being played; guide lines go last.
  const at = priority === 'guide' ? d.lines.length : d.index + 1
  const merged = [...d.lines.slice(0, at), ...lines, ...d.lines.slice(at)]
  // A player looking back at old lines is brought to the new ones.
  const index = d.browsing ? at : d.index
  return { ...s, dialogue: { lines: merged, index, browsing: false, ended: false } }
}

/** Fire a story event: play every matching beat whose condition holds. */
export function fire(ch: Chapter, s: Save, event: string): Save {
  let next = { ...s, firedEvents: add(s.firedEvents, event) }
  for (const b of ch.beats) {
    if (b.event !== event || !holds(b.when, next)) continue
    if (b.once !== false && next.firedBeats.includes(b.id)) continue
    const lines: DialogueLine[] = b.lines.map((l, i) => ({
      ...l,
      beat: b.id,
      ...(i === b.lines.length - 1 && b.choices ? { choices: b.choices } : {}),
      ...(FULL_SCREEN_EVENTS.test(event) ? { fullScreen: true } : {}),
    }))
    next = queueLines({ ...next, firedBeats: add(next.firedBeats, b.id) }, lines, b.priority)
  }
  return next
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

function openPuzzle(ch: Chapter, s: Save, id: string): Save {
  const p = findPuzzle(ch, id)
  if (!p || !holds(p.requires, s) || s.solved.includes(id)) return s
  const drafts = id in s.drafts ? s.drafts : { ...s.drafts, [id]: emptyDraft(p) }
  return fire(ch, { ...s, openPuzzle: id, closeup: null, drafts }, `puzzle.open:${id}`)
}

function solve(ch: Chapter, s: Save, p: Puzzle): Save {
  let next: Save = { ...s, solved: add(s.solved, p.id), fails: { ...s.fails, [p.id]: 0 } }
  next = grant(ch, next, p.reward, true)
  next = fire(ch, next, `puzzle.solved:${p.id}`)
  const follow = p.next === 'scene' ? undefined : p.next.find(n => holds(n.when, next))
  next = follow ? openPuzzle(ch, { ...next, openPuzzle: null }, follow.puzzle) : { ...next, openPuzzle: null }
  if (ch.puzzles.every(x => next.solved.includes(x.id))) next = { ...next, milestone: true }
  return announceUnlocks(ch, next)
}

function fail(ch: Chapter, s: Save, p: Puzzle, reason?: string): Save {
  const count = (s.fails[p.id] ?? 0) + 1
  let next: Save = { ...s, fails: { ...s.fails, [p.id]: count } }
  const specific = reason ? `p.${p.id}.${reason}` : null
  next = fire(ch, next, specific && ch.beats.some(b => b.event === specific) ? specific : `puzzle.fail:${p.id}`)
  if (count === 3) next = fire(ch, next, `puzzle.fail3:${p.id}`)
  return next
}

/** Story events that come from looking at a draft while the player works. */
function draftEvents(ch: Chapter, s: Save, p: Puzzle, draft: unknown): Save {
  let next = s
  if (p.type === 'pin-deduction') {
    const marks = (draft as Drafts['pin-deduction']).marks
    if (marks['0'] === 'out' && marks['9'] === 'out') next = fire(ch, next, `p.${p.id}.excluded-0-9`)
  }
  if (p.type === 'graph-route') {
    const walk = draft as Drafts['graph-route']
    const q = p as RoutePuzzle
    const cost = routeCost(q, walk) ?? 0
    const remaining = q.energy - cost
    // A required stop reached before the stop that must come first.
    q.requiredOrder.forEach((stop, k) => {
      const at = walk.indexOf(stop)
      if (k > 0 && at >= 0 && !walk.slice(0, at).includes(q.requiredOrder[k - 1])) next = fire(ch, next, `p.${p.id}.order:${stop}`)
    })
    if (remaining < 5 && walk.at(-1) !== q.finish) next = fire(ch, next, `p.${p.id}.low-energy`)
    if (walk.at(-1) === q.finish && remaining < q.minimumRemaining) next = fire(ch, next, `p.${p.id}.exit-short`)
  }
  return next
}

/** Events the UI sends from inside a widget. */
function widgetEvent(ch: Chapter, s: Save, name: string): Save {
  const id = s.openPuzzle
  const p = id ? findPuzzle(ch, id) : undefined
  if (p?.type === 'evidence-filter' && name === `p.${p.id}.verify`) {
    const slots = (s.drafts[p.id] as Drafts['evidence-filter']).slots
    const wanted = p.solution.evidence
    if (slots.some(e => !e || !wanted.some(w => w.id === e))) return fire(ch, s, `p.${p.id}.verify:irrelevant`)
    if (wanted.some(w => w.needsFlag && !s.flags.includes(w.needsFlag))) return fire(ch, s, `p.${p.id}.verify:photo-unflipped`)
    return fire(ch, { ...s, flags: add(s.flags, `verified:${p.id}`) }, `p.${p.id}.verify:ok`)
  }
  if (p?.type === 'tuner' && name === `p.${p.id}.listen`) {
    const f = s.drafts[p.id] as number
    const station = p.stations.find(st => Math.abs(st.frequency - f) < 0.05)
    const sound = station ? station.sound : Math.abs(f - p.solution.frequency) < 0.05 ? 'network' : 'static'
    const cues = s.cues ?? {}
    const next: Save = { ...s, cues: { ...cues, [p.id]: { sound, count: (cues[p.id]?.count ?? 0) + 1 } } }
    if (station) return fire(ch, next, `p.${p.id}.tune:${station.sound}`)
    if (sound === 'network') return next
    // Pushing the dial to the top usually means the player is trying to go past it.
    return fire(ch, next, f >= p.max - 0.05 ? `p.${p.id}.tune:max` : `p.${p.id}.tune:static`)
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
  if (ch.puzzles.every(x => next.solved.includes(x.id))) next = { ...next, milestone: true }
  return announceUnlocks(ch, next)
}

function parentReset(ch: Chapter, s: Save, id: string): Save {
  const ids = withDependents(ch, id)
  const touches = (event: string) => ids.some(pid =>
    event === `puzzle.open:${pid}` || event === `puzzle.solved:${pid}` || event === `unlock:${pid}` ||
    event.startsWith(`p.${pid}.`) || event.startsWith(`choice:${pid}:`) || event.startsWith(`puzzle.fail`) && event.endsWith(`:${pid}`) ||
    event.startsWith(`puzzle.idle:${pid}:`))
  const rewards = ids.map(pid => findPuzzle(ch, pid)!.reward)
  const drop = (xs: string[], key: 'evidence' | 'items' | 'flags') => xs.filter(x => !rewards.some(r => (r[key] ?? []).includes(x)))
  const omit = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !ids.includes(k)))
  let next: Save = {
    ...s,
    solved: s.solved.filter(x => !ids.includes(x)),
    evidence: drop(s.evidence, 'evidence'),
    items: drop(s.items, 'items'),
    flags: drop(s.flags, 'flags').filter(f => !ids.some(pid => f === `verified:${pid}` || f === `word:${pid}`)),
    drafts: omit(s.drafts), hintsUsed: omit(s.hintsUsed), fails: omit(s.fails), choices: omit(s.choices),
    firedBeats: s.firedBeats.filter(b => !ch.beats.some(x => x.id === b && touches(x.event))),
    firedEvents: s.firedEvents.filter(e => !touches(e)),
    openPuzzle: s.openPuzzle && ids.includes(s.openPuzzle) ? null : s.openPuzzle,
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
  return { ...emptySave(ch.id), updatedAt: now.toISOString() }
}

/** True until the player answers the opening call. */
export function ringing(s: Save): boolean {
  return !s.firedEvents.includes('chapter.start')
}

export function reduce(ch: Chapter, s: Save, a: Action, now = new Date()): Save {
  const next = apply(ch, s, a)
  return next === s ? s : { ...next, updatedAt: now.toISOString() }
}

function apply(ch: Chapter, s: Save, a: Action): Save {
  switch (a.type) {
    case 'tapHotspot': {
      const h = allHotspots(ch).find(x => x.id === a.id)
      if (!h) return s
      const { state, index } = hotspotState(h, s)
      if (state.status === 'hidden') return s
      let next: Save = { ...s, seenHotspots: h.id === 'summary' ? s.seenHotspots : add(s.seenHotspots, h.id) }
      const key = `${h.id}#${index}`
      if (!next.openedStates.includes(key)) next = grant(ch, { ...next, openedStates: add(next.openedStates, key) }, state.reward, false)
      next = fire(ch, next, `hotspot.tap:${h.id}`)
      if (state.puzzle) next = openPuzzle(ch, next, state.puzzle)
      else if (state.closeup) {
        next = { ...next, closeup: { hotspot: h.id, asset: state.closeup, flipped: false } }
        next = fire(ch, next, `closeup.open:${h.id}`)
      }
      return announceUnlocks(ch, next)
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
      return s.closeup ? { ...s, closeup: null } : s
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
      if (s.closeup) return { ...s, closeup: null }
      if (s.openPuzzle) return { ...s, openPuzzle: null }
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
      if (context === 'b.open') next = fire(ch, next, `scene.enter:${ch.startScene}`)
      return next
    }
    case 'hint': {
      const id = s.openPuzzle
      const p = id ? findPuzzle(ch, id) : undefined
      if (!p) return s
      const used = s.hintsUsed[p.id] ?? 0
      if (used >= 3) return s
      const level = (used + 1) as 1 | 2 | 3
      const line: DialogueLine = { id: `hint.${p.id}.${level}`, beat: `hint.${p.id}`, speaker: 'NOVA', text: p.hints[used], hintLevel: level }
      return queueLines({ ...s, hintsUsed: { ...s.hintsUsed, [p.id]: level } }, [line], 'feedback')
    }
    case 'draft': {
      const p = findPuzzle(ch, a.puzzleId)
      if (!p || s.openPuzzle !== p.id) return s
      return draftEvents(ch, { ...s, drafts: { ...s.drafts, [p.id]: a.draft } }, p, a.draft)
    }
    case 'submit': {
      const p = findPuzzle(ch, a.puzzleId)
      if (!p || s.openPuzzle !== p.id) return s
      const stage = puzzleStage(ch, s, p.id)
      const draft = s.drafts[p.id]
      if (!canSubmit(p, draft, stage)) return s
      const result = check(p, draft, stage)
      if (!result.ok) return fail(ch, s, p, result.reason)
      if (p.type === 'grid-cipher' && stage === 'word') {
        return fire(ch, { ...s, flags: add(s.flags, `word:${p.id}`) }, `p.${p.id}.word-solved`)
      }
      return solve(ch, s, p)
    }
    case 'acknowledgeRewards':
      return s.rewardCards.length ? { ...s, rewardCards: [] } : s
    case 'openJournal':
      return { ...s, journalSeen: s.evidence.length + s.items.length }
    case 'setMode':
      return s.mode === a.mode ? s : { ...s, mode: a.mode }
    case 'event':
      return widgetEvent(ch, s, a.name)
    case 'answerCall':
      return ringing(s) ? fire(ch, s, 'chapter.start') : s
    case 'parentSkip':
      return parentSkip(ch, s, a.puzzleId)
    case 'parentReset':
      return parentReset(ch, s, a.puzzleId)
  }
}
