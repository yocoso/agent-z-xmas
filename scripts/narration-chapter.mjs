import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const preset = {
  HQ: { voice: 'Daniel', rate: 147 },
  NOVA: { voice: 'Samantha', rate: 153 },
  COMPASS: { voice: 'Reed (English (UK))', rate: 134 },
  RADIO: { voice: 'Karen', rate: 141 },
  NAVIGATOR: { voice: 'Fred', rate: 142 },
}
const { positionals, values: voices } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(Object.keys(preset).map(role => [role, { type: 'string' }])),
})
const [chapterId = 'ch01'] = positionals
if (positionals.length > 1 || !/^ch\d{2}$/.test(chapterId)) throw new Error('Pass a chapter ID such as ch02.')
const chapter = JSON.parse(readFileSync(new URL(`../content/${chapterId}/chapter.json`, import.meta.url), 'utf8'))
const log = chapter.puzzles.find(puzzle => puzzle.type === 'sequence' && puzzle.id === '6.2')
const authoredLines = [
  { id: `${chapterId}-incoming-call`, speaker: 'HQ', text: chapter.opening.greeting },
  ...chapter.lines,
  ...chapter.beats.flatMap(beat => beat.lines),
  ...chapter.nextSteps.map(step => step.line),
  ...(log?.pieces.map(piece => ({ ...piece, id: `log.${piece.id}`, speaker: 'NOVA' })) ?? []),
  ...chapter.puzzles.flatMap(puzzle => puzzle.hints.map((text, index) =>
    ({ id: `hint.${puzzle.id}.${index + 1}`, speaker: 'NOVA', text }))),
]
// Record the possible spoken variants of each runtime dialogue template.
const lock = chapter.puzzles.find(puzzle => puzzle.type === 'clue-lock')
const map = chapter.puzzles.find(puzzle => puzzle.type === 'signal-map')
const repair = chapter.puzzles.find(puzzle => puzzle.type === 'compass-repair')
const match = chapter.puzzles.find(puzzle => puzzle.type === 'signal-match')
const valuesByVariable = {
  sum: lock && Array.from({ length: lock.dials * 9 + 1 }, (_, sum) => sum),
  deck: lock?.decks,
  time: map?.signals.map(signal => signal.time),
  block: repair?.blocks.map((_, index) => index + 1),
  clue: match?.clues.map((_, index) => index + 1),
}
const numberedLines = new Map()
for (const beat of chapter.beats) {
  const puzzle = chapter.puzzles.find(p => beat.event === `p.${p.id}.strict` || beat.event === `p.${p.id}.misplaced`)
  const entries = puzzle?.type === 'history-check' ? puzzle.notes : puzzle?.type === 'sequence' ? puzzle.pieces : undefined
  if (entries) for (const line of beat.lines) numberedLines.set(line.id, entries.map((_, index) => index + 1))
}
const variants = {}
const lines = authoredLines.flatMap(line => {
  const variables = [...new Set(Array.from(line.text.matchAll(/\{(\w+)\}/g), match => match[1]))]
  if (!variables.length) return [line]
  if (variables.length !== 1) throw new Error(`Specify narration variants for ${line.id}.`)
  const [variable] = variables
  const values = variable === 'n' ? numberedLines.get(line.id) : valuesByVariable[variable]
  if (!values?.length) throw new Error(`No narration values for ${variable} on ${line.id}.`)
  const byText = variants[line.id] = {}
  return values.map((value, index) => {
    const text = line.text.replaceAll(`{${variable}}`, String(value))
    const id = `${line.id}--${index}`
    byText[text] = id
    return { ...line, text, id }
  })
})
const temp = mkdtempSync(join(tmpdir(), `agent-z-${chapterId}-voices-`))
const output = new URL(`../src/assets/${chapterId}/voice/`, import.meta.url)

try {
  for (const { id, speaker, text } of lines) {
    const setting = preset[speaker]
    if (!setting) throw new Error(`Choose a voice for ${speaker} before generating ${id}.`)
    const input = join(temp, `${id}.aiff`)
    const target = join(temp, `${id}.m4a`)
    execFileSync('say', ['-v', voices[speaker] ?? setting.voice, '-r', String(setting.rate), '-o', input, text])
    const details = execFileSync('afinfo', [input], { encoding: 'utf8' })
    if (!/audio bytes:\s*[1-9]\d*/.test(details)) throw new Error(`No recorded audio for ${id} (${speaker}).`)
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '40000', input, target])
  }
  mkdirSync(output, { recursive: true })
  for (const { id } of lines) copyFileSync(join(temp, `${id}.m4a`), new URL(`${id}.m4a`, output))
  if (Object.keys(variants).length) {
    writeFileSync(new URL('variants.json', output), JSON.stringify(variants, null, 2) + '\n')
  }
  console.log(`Generated ${lines.length} ${chapterId} narration clips.`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
