/**
 * View contract between the engine (logic side, Claude) and the React UI (Codex).
 *
 * The engine turns saved state into a ViewModel. The UI renders the ViewModel and sends Actions back.
 * The UI never decides what a line says, whether an answer is right, or what unlocks next.
 * Sample ViewModels for every Chapter 1 screen are in content/ch01/fixtures/views.json, so the UI can be
 * built before the engine is finished.
 */
import type { HotspotStatus, Line, PlayMode, Puzzle } from './chapter'

/** A puzzle as the UI sees it: everything except the answer. */
export type PublicPuzzle<T extends Puzzle = Puzzle> = Omit<T, 'solution' | 'hints' | 'reward' | 'next' | 'requires'>

export interface HotspotView {
  id: string
  label: string
  status: HotspotStatus
  /** Asset id; position and size come from content/assets.json. */
  asset: string
  /** True when something new is available here (show the dot). */
  attention: boolean
}

export interface DialogueView {
  /** Line currently shown and spoken, or null when the area is idle. */
  current: (Line & { audio?: string }) | null
  /** Position inside the current conversation, for the "3 / 5" counter. */
  index: number
  total: number
  canBack: boolean
  canForward: boolean
  /** True while auto-advance is paused because the player went back. */
  browsing: boolean
  /** Buttons under the line, if the player must choose before the story continues. */
  choices: { id: string; label: string }[]
  /** Small tag shown before a hint line: 1, 2 or 3. */
  hintLevel?: 1 | 2 | 3
  /** Full-screen call layout (opening call). */
  fullScreen: boolean
}

export interface PuzzleView<T extends Puzzle = Puzzle> {
  puzzle: PublicPuzzle<T>
  /** Saved draft in the shape the puzzle's widget expects (see Drafts). */
  draft: unknown
  /** Hints already opened (0 to 3). */
  hintsUsed: number
  /** Extra state the widget needs, e.g. which evidence cards the player owns. */
  context: PuzzleContext
  /** Primary button in the bottom bar. */
  submit: { label: string; enabled: boolean }
}

export interface PuzzleContext {
  /** Evidence cards the player has, for evidence slots (1.3). */
  evidence?: { id: string; title: string; text: string; asset?: string }[]
  /** Items the player holds (1.9 needs the binder). */
  items?: string[]
  /** Values handed on from the previous puzzle (1.9 receives 1.8's numbers). */
  carried?: unknown
  /** Result of the last Listen in a tuner puzzle; `count` changes on every press so the UI can replay it. */
  cue?: { sound: 'music' | 'weather' | 'static' | 'network'; count: number }
  /**
   * Step inside a multi-step puzzle. 1.3: 'challenge' | 'evidence' | 'filter'. 1.9: 'word' | 'followUp'.
   * Widgets show only the controls for the current step.
   */
  stage?: string
}

export interface ViewModel {
  chapterId: string
  topBar: { title: string; place: string; journalNew: number; mode: PlayMode }
  scene: { id: string; art: string; hotspots: HotspotView[] }
  /** While set, show the ringing incoming-call screen with an Answer button that sends `answerCall`. */
  incomingCall: { caller: string; greeting: string } | null
  /** When set, the main area shows this puzzle instead of the scene art. */
  puzzle: PuzzleView | null
  /** When set, the main area shows a close-up card (photo, binder…). */
  closeup: {
    asset: string
    title: string
    canFlip: boolean
    flipped: boolean
    /** Text the UI draws over or under the picture (names, dates, notes). */
    text?: string
    /** Letter table to draw as HTML (the binder). */
    grid?: string[][]
    /** Button such as "Take the binder"; send `takeFromCloseup`. */
    take?: { label: string }
  } | null
  /** Everything the player has collected, for the Journal and Items panels. Newest last. */
  journal: { evidence: JournalCard[]; items: JournalCard[] }
  dialogue: DialogueView
  bottomBar: { hint: boolean }
  /** Shown once after a solve: reward cards to acknowledge. */
  rewardCards: { title: string; text: string; asset?: string }[]
  /** Chapter-end milestone card: what was found today and the next mission. Null until the chapter ends. */
  milestone: { title: string; evidence: { title: string; asset?: string }[]; nextMission: string } | null
}

export interface JournalCard { id: string; title: string; text: string; asset?: string }

/** Everything the UI can tell the engine. */
export type Action =
  | { type: 'tapHotspot'; id: string }
  | { type: 'back' }
  | { type: 'flipCloseup' }
  | { type: 'closeCloseup' }
  | { type: 'takeFromCloseup' }
  | { type: 'answerCall' }
  | { type: 'dialogueBack' }
  | { type: 'dialogueForward' }
  | { type: 'dialogueReplay' }
  | { type: 'dialogueEnded'; lineId: string }
  | { type: 'choose'; optionId: string }
  | { type: 'hint' }
  | { type: 'draft'; puzzleId: string; draft: unknown }
  | { type: 'submit'; puzzleId: string }
  | { type: 'acknowledgeRewards' }
  | { type: 'openJournal' }
  | { type: 'setMode'; mode: PlayMode }
  /** Parent panel only: mark a puzzle solved (and anything it needs), giving its rewards. */
  | { type: 'parentSkip'; puzzleId: string }
  /** Parent panel only: undo a puzzle and everything that depends on it. */
  | { type: 'parentReset'; puzzleId: string }
  /** Widget-level events the story reacts to, e.g. 'p.1.7.listen' (see the Events list in the UI spec). */
  | { type: 'event'; name: string }

/** Props every puzzle widget receives. */
export interface PuzzleWidgetProps<T extends Puzzle = Puzzle> {
  view: PuzzleView<T>
  onDraft: (draft: unknown) => void
  onSubmit: () => void
  onEvent: (name: string) => void
}

/**
 * Draft shapes per puzzle type. The widget owns the draft while the player works; the engine saves it
 * and checks it on submit.
 */
export interface Drafts {
  sort: Record<string, string | null>
  'pin-deduction': { code: string; marks: Record<string, 'unknown' | 'out' | 'in'>; positions: Record<number, string[]> }
  'evidence-filter': { challenge: string | null; slots: (string | null)[]; greyed: string[]; pick: string | null }
  'graph-route': string[]
  sequence: (string | null)[]
  'dial-lock': string
  tuner: number
  'lookup-fill': (string | null)[]
  'grid-cipher': { letters: (string | null)[]; followUp: string | null }
}

/** Parent panel data. Never shown to the child; answers are fetched on demand with `session.revealAnswer`. */
export interface ParentView {
  chapterId: string
  chapterTitle: string
  puzzles: {
    id: string
    title: string
    status: 'locked' | 'available' | 'solved'
    hintsUsed: number
    fails: number
  }[]
  hasBackup: boolean
}
