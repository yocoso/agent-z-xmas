/**
 * Moving progress between devices without a server (plan B: QR code; the same text also works as a file).
 *
 * A transfer code looks like `AZ1.<base64url of deflate-raw JSON>.<checksum>`. The dialogue history and
 * unseen reward cards are not transferred; the receiving device starts with a quiet dialogue area.
 * Uses CompressionStream, available in Safari 16.4+, current Chrome and Node 18+.
 */
import type { Chapter } from '../contracts/chapter'
import { SAVE_VERSION, type Save } from './save'

const PREFIX = 'AZ1'

export class TransferError extends Error {
  constructor(public kind: 'format' | 'checksum' | 'version' | 'chapter', message: string) {
    super(message)
  }
}

/** FNV-1a, 32 bit, as 8 hex digits. Detects damaged or mistyped codes; not a security measure. */
function checksum(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

/** The part of a save worth moving. */
function lean(save: Save): Save {
  return { ...save, dialogue: { lines: [], index: 0, browsing: false, ended: true }, rewardCards: [] }
}

export async function encodeTransfer(save: Save): Promise<string> {
  const json = JSON.stringify(lean(save))
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))
  return `${PREFIX}.${toBase64Url(packed)}.${checksum(json)}`
}

export async function decodeTransfer(code: string, chapterId?: string): Promise<Save> {
  const [prefix, body, sum, ...rest] = code.trim().split('.')
  if (prefix !== PREFIX || !body || !sum || rest.length) throw new TransferError('format', 'This is not an Agent Z progress code.')
  let json: string
  try {
    json = new TextDecoder().decode(await pipe(fromBase64Url(body), new DecompressionStream('deflate-raw')))
  } catch {
    throw new TransferError('format', 'The code could not be read. Try scanning it again.')
  }
  if (checksum(json) !== sum) throw new TransferError('checksum', 'The code is damaged. Try scanning it again.')
  const save = JSON.parse(json) as Save
  if (save.version !== SAVE_VERSION) throw new TransferError('version', 'This code comes from a different version of the game. Update both devices first.')
  if (chapterId && save.chapterId !== chapterId) throw new TransferError('chapter', 'This code is for a different chapter.')
  return save
}

/** What the parent sees before choosing to overwrite: "Chapter 1, 6 of 9 done, saved 14:20". */
export function summarize(ch: Chapter, save: Save) {
  return {
    chapter: ch.title,
    solved: save.solved.filter(id => ch.puzzles.some(p => p.id === id)).length,
    total: ch.puzzles.length,
    savedAt: save.updatedAt,
    finished: save.milestone,
  }
}

/**
 * Importing never loses the current progress: the caller stores `backup` and can restore it with one tap.
 */
export function importSave(current: Save, incoming: Save): { save: Save; backup: Save } {
  return { save: lean(incoming), backup: current }
}
