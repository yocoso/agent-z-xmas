// Builds content/ch01/fixtures/views.json: sample ViewModels (src/contracts/view.ts) for every
// Chapter 1 screen, so the UI can be built and reviewed before the engine produces real ones.
// Run: npm run fixtures:ch01
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const ch = JSON.parse(readFileSync(new URL('../content/ch01/chapter.json', import.meta.url), 'utf8'))
const scene = ch.scenes[0]
const beat = id => ch.beats.find(b => b.id === id)
const evidence = id => ch.evidence.find(e => e.id === id)

const strip = p => {
  const { solution, hints, reward, next, requires, ...pub } = p
  return pub
}
const emptyDraft = p => ({
  sort: Object.fromEntries((p.items ?? []).map(i => [i.id, null])),
  'pin-deduction': { code: '', marks: {}, positions: {} },
  'evidence-filter': { challenge: null, slots: Array(p.slots ?? 0).fill(null), greyed: [], pick: null },
  'graph-route': [p.start],
  sequence: Array((p.pieces ?? []).length).fill(null),
  'dial-lock': '0000',
  tuner: 88.0,
  'lookup-fill': Array((p.groups ?? []).length).fill(null),
  'grid-cipher': { letters: Array((p.message ?? []).length).fill(null), followUp: null },
})[p.type]
const submitLabel = {
  sort: 'Check', 'pin-deduction': 'Unlock', 'evidence-filter': 'Open folder', 'graph-route': 'Send scout',
  sequence: 'Check', 'dial-lock': 'Open', tuner: 'Tune in', 'lookup-fill': 'Check', 'grid-cipher': 'Check',
}

const statusAt = (hotspotId, solved, extra = {}) => {
  const h = scene.hotspots.find(x => x.id === hotspotId)
  const has = c => {
    if (!c) return true
    if (c.solved) return solved.includes(c.solved)
    if (c.notSolved) return !solved.includes(c.notSolved)
    if (c.hasItem) return (extra.items ?? []).includes(c.hasItem)
    if (c.seenHotspots) return (extra.seen ?? 0) >= c.seenHotspots
    return false
  }
  return h.states.find(s => has(s.when)).status
}
const hotspots = (solved, extra = {}) => scene.hotspots.map(h => {
  const status = statusAt(h.id, solved, extra)
  return { id: h.id, label: h.label, status, asset: h.asset, attention: status === 'available' && !(extra.visited ?? []).includes(h.id) }
})
const dialogue = (line, index = 1, total = 1, extra = {}) => ({
  current: line ?? null, index, total, canBack: index > 1, canForward: index < total, browsing: false,
  choices: [], fullScreen: false, ...extra,
})
const base = (name, solved, extra = {}) => ({
  name,
  view: {
    chapterId: ch.id,
    topBar: { title: ch.title, place: scene.title, journalNew: 0, mode: 'look' },
    scene: { id: scene.id, art: scene.art, hotspots: hotspots(solved, extra) },
    puzzle: null, closeup: null, dialogue: dialogue(null), bottomBar: { hint: true },
    rewardCards: [], milestone: null,
  },
})
const owned = ['ev.photo', 'ev.calendar', 'ev.plaque', 'ev.coffee', 'ev.bookshelf', 'ev.safe', 'ev.radio']
const solvedBefore = id => ch.puzzles.slice(0, ch.puzzles.findIndex(p => p.id === id)).map(p => p.id)

const views = []
{
  const v = base('opening-call', [])
  const open = beat('b.open')
  v.view.dialogue = dialogue(open.lines[3], 4, 4, { fullScreen: true, choices: open.choices })
  views.push(v)
}
{
  const v = base('office-start', [])
  v.view.dialogue = dialogue(beat('b.1.1.intro').lines[0], 1, 3)
  views.push(v)
}
{
  const v = base('closeup-photo-front', [], { seen: 2 })
  v.view.closeup = { asset: 'art.photo.front', title: 'Team photo', canFlip: true, flipped: false }
  v.view.dialogue = dialogue(beat('b.1.1.photo.back').lines[0])
  views.push(v)
}
{
  const v = base('closeup-photo-back', [], { seen: 2 })
  v.view.closeup = { asset: 'art.photo.back', title: 'Team photo', canFlip: true, flipped: true }
  v.view.dialogue = dialogue(beat('b.1.1.photo.flip').lines[0])
  views.push(v)
}
{
  const v = base('office-summary-ready', [], { seen: 6 })
  v.view.topBar.journalNew = 6
  v.view.dialogue = dialogue(beat('b.1.1.summary').lines[0])
  views.push(v)
}
for (const p of ch.puzzles) {
  const solved = solvedBefore(p.id)
  const v = base(`puzzle-${p.id}`, solved, { seen: 8, items: p.id === '1.9' ? ['binder', 'compass'] : [] })
  const openBeat = ch.beats.find(b => b.event === `puzzle.open:${p.id}` && (!b.when || b.when.hasItem))
  const context = {}
  if (p.type === 'evidence-filter') context.evidence = owned.map(evidence).map(({ id, title, text, asset }) => ({ id, title, text, asset }))
  if (p.type === 'grid-cipher') { context.items = ['binder', 'compass']; context.carried = ch.puzzles.find(x => x.id === '1.8').solution.values }
  v.view.puzzle = { puzzle: strip(p), draft: emptyDraft(p), hintsUsed: 0, context, submit: { label: submitLabel[p.type], enabled: false } }
  v.view.topBar.mode = p.modes.includes('listen') ? 'listen' : 'look'
  v.view.dialogue = dialogue(openBeat.lines[0], 1, openBeat.lines.length)
  views.push(v)
}
{
  const v = base('puzzle-1.3-choice', solvedBefore('1.3'), { seen: 8 })
  const p = ch.puzzles.find(x => x.id === '1.3')
  const pick = beat('b.1.3.pick')
  v.view.puzzle = { puzzle: strip(p), draft: emptyDraft(p), hintsUsed: 0, context: {}, submit: { label: 'Open folder', enabled: false } }
  v.view.dialogue = dialogue(pick.lines[1], 2, 2, { choices: pick.choices })
  views.push(v)
}
{
  const v = base('hint-level-2', solvedBefore('1.6'), { seen: 8 })
  const p = ch.puzzles.find(x => x.id === '1.6')
  v.view.puzzle = { puzzle: strip(p), draft: '4692', hintsUsed: 2, context: {}, submit: { label: 'Open', enabled: true } }
  v.view.dialogue = dialogue({ id: 'hint.1.6.2', speaker: 'NOVA', text: p.hints[1] }, 1, 1, { hintLevel: 2 })
  views.push(v)
}
{
  const v = base('reward-1.6', [...solvedBefore('1.6'), '1.6'], { seen: 8 })
  v.view.rewardCards = [
    { title: 'Brass instrument', text: 'Three empty sockets. The screen says NO RELAY SIGNAL.', asset: 'art.compass' },
    { title: "Dr. Orion's card", text: evidence('ev.card').text, asset: 'art.card' },
  ]
  v.view.dialogue = dialogue(beat('b.1.6.done').lines[2], 3, 4)
  views.push(v)
}
{
  const v = base('office-after-1.3', solvedBefore('1.4'), { seen: 8 })
  v.view.dialogue = dialogue(beat('b.1.3.done').lines.at(-1), 5, 5)
  views.push(v)
}
{
  const v = base('chapter-complete', ch.puzzles.map(p => p.id), { seen: 10, items: ['binder', 'compass'] })
  v.view.milestone = { title: ch.ending.milestone, evidence: ch.ending.keyEvidence.map(evidence).map(({ title, asset }) => ({ title, asset })), nextMission: ch.ending.nextMission }
  v.view.dialogue = dialogue(beat('b.1.9.done').lines.at(-1), 3, 3)
  views.push(v)
}

mkdirSync(new URL('../content/ch01/fixtures/', import.meta.url), { recursive: true })
writeFileSync(new URL('../content/ch01/fixtures/views.json', import.meta.url), JSON.stringify(views, null, 1) + '\n')
console.log(`Wrote ${views.length} views`)
