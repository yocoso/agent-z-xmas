/**
 * Saved game state for the chapter engine. Plain JSON, safe to store in localStorage or to move between
 * devices. Everything the UI needs is derived from this by view.ts.
 */
import type { Line, PlayMode } from '../contracts/chapter'

export const SAVE_VERSION = 1

/** One line in the dialogue area, with the extras the view needs. */
export interface DialogueLine extends Line {
  beat: string
  choices?: { id: string; label: string }[]
  hintLevel?: 1 | 2 | 3
  fullScreen?: boolean
}

export interface Save {
  version: typeof SAVE_VERSION
  chapterId: string
  updatedAt: string
  mode: PlayMode
  solved: string[]
  evidence: string[]
  items: string[]
  flags: string[]
  /** Hotspots the player has tapped at least once. */
  seenHotspots: string[]
  /** Hotspot states already opened, as "<hotspot>#<state index>", so rewards are given once. */
  openedStates: string[]
  firedBeats: string[]
  firedEvents: string[]
  openPuzzle: string | null
  closeup: { hotspot: string; asset: string; flipped: boolean } | null
  /** Close-up cards already turned over, by hotspot id. */
  cardsTurned?: Record<string, number[]>
  /** Hotspot whose solved-puzzle recap is open. */
  review?: string | null
  /** The close-up (e.g. the archive terminal) that the open file or puzzle came from; Back returns there. */
  within?: string | null
  drafts: Record<string, unknown>
  hintsUsed: Record<string, number>
  fails: Record<string, number>
  /** Choice made in a dialogue, by context (puzzle id or beat id). */
  choices: Record<string, string>
  /** Last Listen result per tuner puzzle. */
  /** Draft that failed its last check, by puzzle id (cleared on solve). */
  rejected?: Record<string, unknown>
  cues?: Record<string, { sound: 'music' | 'weather' | 'static' | 'network'; count: number }>
  dialogue: { lines: DialogueLine[]; index: number; browsing: boolean; ended: boolean }
  rewardCards: { title: string; text: string; asset?: string }[]
  journalSeen: number
  milestone: boolean
  /** The player closed the chapter-end page. */
  milestoneClosed?: boolean
  /** A puzzle with holdOnSolve that is solved and still on screen until Continue. */
  holding?: string | null
  /** The held puzzle's reward cards, shown only when the player presses its button after the story (Chapter 7). */
  heldCards?: { title: string; text: string; asset?: string }[]
  /** The held cards are on screen; closing them moves on. */
  releasing?: boolean
}

export function emptySave(chapterId: string): Save {
  return {
    version: SAVE_VERSION,
    chapterId,
    updatedAt: new Date(0).toISOString(),
    mode: 'look',
    solved: [], evidence: [], items: [], flags: [],
    seenHotspots: [], openedStates: [], firedBeats: [], firedEvents: [],
    openPuzzle: null, closeup: null,
    drafts: {}, hintsUsed: {}, fails: {}, choices: {},
    dialogue: { lines: [], index: 0, browsing: false, ended: true },
    rewardCards: [], journalSeen: 0, milestone: false,
  }
}
