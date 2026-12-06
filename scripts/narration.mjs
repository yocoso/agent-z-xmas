import { readFileSync, mkdirSync, mkdtempSync, rmSync, renameSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const read = file => JSON.parse(readFileSync(new URL('../content/' + file, import.meta.url)))
const chapter = read('day1-slice.json')
const evidence = read('day1-evidence.json')
const lines = {
  briefing: chapter.briefing,
  'incoming-call': 'Agent Z, this is Headquarters. Do you copy?',
  ending: chapter.ending,
  'office-intro': chapter.officeIntro,
  ...Object.fromEntries(chapter.objects.filter(object => object.description).map(object => [object.id, object.description])),
  ...Object.fromEntries(evidence.map(item => [item.id, item.text])),
}
for (const puzzle of chapter.puzzles) {
  lines[puzzle.id] = puzzle.prompt
  lines[puzzle.reward.id] = puzzle.reward.text
  puzzle.hints.forEach((hint, index) => { lines[`${puzzle.id}-hint-${index + 1}`] = hint })
}
lines['pin-record'] = chapter.puzzles[0].attempts.map(({guess, exact, misplaced}) =>
  `${[...guess].join(', ')}. ${exact} in the right position. ${misplaced} in the wrong position.`).join(' ')
for (const route of chapter.puzzles.filter(puzzle => puzzle.type === 'graph-route')) {
  const roomNames = new Map(route.nodes.map(node => [node.id, node.label]))
  lines[route.pickups ? 'supply-paths' : 'scout-paths'] = route.edges.map(([a, b, cost]) =>
    `${roomNames.get(a)} to ${roomNames.get(b)} costs ${cost}.`).join(' ')
}
const signalFile = chapter.puzzles.find(puzzle => puzzle.type === 'logic-grid')
lines['signal-clues'] = signalFile.clues.map(clue => clue.text).join(' ')
lines['radio-signal'] = chapter.puzzles[2].message.map(pair => [...String(pair)].join(', ')).join('. ')
lines['cipher-grid'] = chapter.puzzles[2].grid.map((row, index) =>
  `Row ${index + 1}. ${row.join(', ').replace('I/J', 'I or J')}.`).join(' ')
const temporary = mkdtempSync(join(tmpdir(), 'agent-z-audio-'))
try {
  for (const [id, line] of Object.entries(lines)) {
    const source = join(temporary, id + '.aiff')
    const target = join(temporary, id + '.wav')
    execFileSync('say', ['-v', 'Samantha', '-r', '152', '-o', source, line])
    execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@16000', source, target])
    const wav = readFileSync(target)
    let hasAudio = false
    for (let offset = 12; offset + 8 <= wav.length;) {
      const size = wav.readUInt32LE(offset + 4)
      if (wav.toString('ascii', offset, offset + 4) === 'data') {
        hasAudio = size > 0 && wav.subarray(offset + 8, offset + 8 + size).some(byte => byte !== 0)
        break
      }
      offset += 8 + size + (size % 2)
    }
    if (!hasAudio) throw new Error('The system voice produced an empty recording for ' + id)
  }
  mkdirSync('src/recordings', { recursive: true })
  for (const id of Object.keys(lines)) {
    renameSync(join(temporary, id + '.wav'), 'src/recordings/' + id + '.wav')
  }
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
