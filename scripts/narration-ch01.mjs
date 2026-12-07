import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const chapter = JSON.parse(readFileSync(new URL('../content/ch01/chapter.json', import.meta.url), 'utf8'))
const preset = {
  HQ: { voice: 'Daniel', rate: 147 },
  NOVA: { voice: 'Samantha', rate: 153 },
  COMPASS: { voice: 'Reed (English (UK))', rate: 134 },
  RADIO: { voice: 'Karen', rate: 141 },
}
const { values: voices } = parseArgs({
  options: Object.fromEntries(Object.keys(preset).map(role => [role, { type: 'string' }])),
})
const lines = [
  { id: 'ch01-incoming-call', speaker: 'HQ', text: chapter.opening.greeting },
  ...chapter.lines,
  ...chapter.beats.flatMap(beat => beat.lines),
  ...chapter.nextSteps.map(step => step.line),
  ...chapter.puzzles.flatMap(puzzle => puzzle.hints.map((text, index) =>
    ({ id: `hint.${puzzle.id}.${index + 1}`, speaker: 'NOVA', text }))),
]
const temp = mkdtempSync(join(tmpdir(), 'agent-z-ch01-voices-'))
const output = new URL('../src/assets/ch01/voice/', import.meta.url)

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
  console.log(`Generated ${lines.length} Chapter 1 narration clips.`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
