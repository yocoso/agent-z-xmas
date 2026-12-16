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
/** A puzzle as the UI sees it: no answer, hints, rewards, unlock rules or recap (the recap is the answer in words). */
export type PublicPuzzle<T extends Puzzle = Puzzle> = Omit<T, 'solution' | 'hints' | 'reward' | 'next' | 'requires' | 'recap'>

export interface HotspotView {
  id: string
  label: string
  status: HotspotStatus
  /** Asset id; position and size come from content/assets.json. */
  asset: string
  /** True when something new is available here (show the dot). */
  attention: boolean
  /** While `attention` is on, for a spot that opens puzzle after puzzle (the Crisis board): the puzzle it opens now, so the board can say what is new. */
  task?: { id: string; title: string; n: number; total: number }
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
  /** The last line of the chapter: the chapter-end page opens when the player finishes it. */
  opensReport?: boolean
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
  /** `note`: why the button cannot be pressed yet, shown next to it (a solved puzzle waiting for NOVA's last line). */
  submit: { label: string; enabled: boolean; note?: string }
  /** NOVA is still explaining this puzzle or its next step: show a "listen first" card instead of the widget. */
  listening?: boolean
}

export interface PuzzleContext {
  /**
   * 8.1: the board. `learned`: clue cards found; `given`: what the player handed over; `answers`: question id →
   * NAVIGATOR's answer, or null if not asked yet; `briefing`: the opening lines are still playing and no card has been played yet; the cards stay hidden until NOVA's last opening line. `step`: what to show.
   * 'ask': NAVIGATOR's offer and the question cards. 'offer' (every question asked; puzzle stage 'offer'): a summary of the
   * answers instead of the question cards, and the offer cards to pick one (draft `pick`) and Confirm with the submit button.
   * 'end' (an offer made): the board and the end card.
   */
  talk?: { played: string[]; learned: { id: string; title: string; text: string }[]; given: string[]; answers: Record<string, string | null>; briefing: boolean; step: 'ask' | 'offer' | 'end' }
  /**
   * 9.1: the stack as drawn now. `slots`: layer id per slot, top first (null when empty), from the draft until the order
   * is accepted, then fixed. `movable`: layers whose Turn and Flip buttons work on this step. `cells`: each layer's
   * cells in its current pose (same format as StackLayer.cells), top first; draw the bottom first, blocks are opaque.
   * `checklist`: the step's checks after the last Check (null before the first Check on this step): `count` is null
   * when the check passed.
   */
  stack?: {
    slots: (string | null)[]; movable: string[]; cells: Record<string, Record<string, string>>
    checklist: { id: string; text: string; count: number | null }[] | null
    /** Steps 2 and 3: the loop the light has to make, drawn dotted under the layers (cell -> sides, like a layer's lines). */
    target: Record<string, string> | null
    /** After a Check (until the next move): squares ("rc") whose lines do not match the dotted loop, to mark. */
    misses: string[] | null
    /** False: draw no Flip buttons. */
    canFlip: boolean
    /** Step 1 only: the card that gives the order (title and text from the journal) and the order the crystals were found in. */
    clue: { title: string; text: string; found: string[] } | null
  }
  /**
   * 9.2: `asked`: question ids in the order asked. `canChallenge`: the challenge card can be played. `challenged`: the
   * Compass's challenge is out, so the key, the two pick rows and Check are shown.
   */
  /** 9.2. asked: question ids asked so far. proving: answers can be picked. */
  calls?: { asked: string[]; proving: boolean }
  /**
   * 10.1 'sort': `current` is the card to sort now (null when all are done), `right` the cards already in the right
   * bucket, `tried` the wrong bucket the current card is in (null if none).
   */
  sorting?: { current: string | null; right: string[]; tried: string | null }
  /** 10.1 'prepare': the action to decide now (null when all are decided), the ones decided right, and a wrong answer on the current one. */
  deciding?: { current: string | null; done: string[]; tried: 'do' | 'skip' | null }
  /** 10.1 and 10.2: the step the child is on (an id from the puzzle's `steps`). */
  step?: string
  /** 10.2: this sharing step is complete; the widget offers Next. */
  stepDone?: boolean
  /**
   * 10.1 'prepare': what happens with the picked actions if the storm is weak or strong. `checks`: the strong-storm
   * checklist, one line per thing that must be ready, with the text for its state.
   */
  forecast?: { weak: string[]; strong: string[]; ready: boolean; checks: { id: string; ok: boolean; text: string }[] }
  /** 10.2 'share': units used and left, and places whose needed place has no power. */
  grid?: { used: number; spare: number; unmet: string[] }
  /**
   * 10.3: square "rc" → pieces on it; overlap: squares with two pieces; open: squares (not the vent) still uncovered;
   * clash: plates on another plate or on the vent (drawn red).
   */
  tiles?: { cells: Record<string, string[]>; overlap: string[]; open: number; clash: string[] }
  /** 10.4: job → what is wrong with it now. */
  jobs?: Record<string, 'clash' | 'order' | 'late' | null>
  /** 10.5: place → how many boxes reach it; reach: spot → places it reaches. */
  cover?: { counts: Record<string, number>; reach: Record<string, string[]> }
  /** 10.6: the views of what is built now, and how many blocks. */
  built?: { top: number[][]; front: number[]; side: number[]; blocks: number }
  /** 10.7 'rules': the last test run, or null before the first. */
  tests?: { id: string; label: string; ok: boolean; text: string }[] | null
  /**
   * 10.8: the current round (null before the night starts) with the options offered now; picked: this round's pick;
   * open: problems not fixed yet; board: the Crisis board lines; last: every round has been played.
   */
  crisis?: {
    round: { id: string; time: string; title: string; about: string; options: { id: string; label: string }[] } | null
    index: number; total: number; picked: string | null; open: string[]; board: { label: string; value: string }[]; last: boolean
  }
  /** Stage 'done' (a puzzle with holdOnSolve, just solved): what was found, shown above the puzzle. */
  recap?: string
  /**
   * 7.2: the reef now. `plan`: NOVA's current plan (null before the goal is sent). `day`: the day shown, 0 to `last`.
   * `counts`: each species on that day (same order as the puzzle's species). `below`: species ids under their safe
   * line that day. `rulesOpen`: the rule cards are shown (after the first failed run). `asking`: NOVA is waiting for
   * a yes or no.
   */
  reef?: { plan: string | null; day: number; last: number; counts: number[]; below: string[]; rulesOpen: boolean; asking: boolean }
  /** 6.1 decode step: each backup record's year as the player restored it (record id → year). */
  years?: Record<string, string>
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
  /**
   * The last check failed and the draft has not changed since. Widgets can mark the answer as wrong
   * (1.2: red PIN box); it clears as soon as the player edits the draft.
   */
  rejected?: boolean
  /** 2.2 after the changes are found: indexes of the changed sentences in `current`, for the Before / After table. */
  changed?: number[]
  /** 2.3: the table as it stands (results only where the player may see them) and every rule test so far. */
  ruleTable?: {
    rows: { values: [number, number, number]; result: number | null; check?: 'ok' | 'wrong' | null }[]
    trials: { rule: string; row: number; value: number; ok: boolean }[]
  }
  /** 3.1 boarding step before boarding time: the button unlocks at this local time; refresh the view then. */
  waitUntil?: string
  /** 3.1 after a wrong code, 4.2 after a wrong match: for each clue, whether the rejected answer fits it. Cleared on any change. */
  clueMarks?: boolean[]
  /** 4.1: test results for the parts tested so far; the chosen plan; whether the broken blocks have been found (then restore). */
  repair?: { results: Record<string, { ok: boolean; detail: string }>; plan: string | null; found: boolean }
  /** 4.2: results of the tests run so far. */
  ran?: Record<string, string>
  /**
   * 5.2 (a route with chargers): power left after the walk so far, the most it can hold, chargers already used, and
   * the next stops the probe has enough power to reach.
   */
  route?: { remaining: number; capacity: number; used: string[]; reachable: string[] }
  /**
   * 3.2: what to draw on the map. `ship`: where the player has put the ship for the current signal.
   * `traces`: lines worked out by the engine, from a cell along a signal's arrow until a coast point or the edge;
   * `hit` is the coast point reached, or null when the line leaves the map. A signal's line is drawn only once its
   * source has been picked correctly: placing the ship does not draw it, the player follows the arrow alone. `log` and `program` appear from the
   * 'verify' step on. `found`: signal ids whose source has been picked correctly.
   */
  signalMap?: {
    ship: [number, number] | null
    traces: { signal: string; from: [number, number]; cells: [number, number][]; hit: string | null }[]
    log: Record<string, [number, number]> | null
    program: string[] | null
    found: string[]
    /** The signal the player is working on in the 'trace' step (the first not yet found). */
    current: string | null
    /** 'trace' step: the ship for the current signal is where the log says (now the player follows the arrow alone). */
    shipOk?: boolean
    /** 'wait' step and no line is playing: the UI starts the new-connection pop-up timer. */
    quiet?: boolean
  }
}

export interface ViewModel {
  chapterId: string
  /** `progress`: puzzles solved in this chapter, for the mission button and the mission list. */
  /** `itemsAlert`: an item can be opened (show a dot on the Items button). */
  topBar: { title: string; place: string; journalNew: number; mode: PlayMode; progress: { solved: number; total: number }; itemsAlert?: boolean
    /** The story clock (10), e.g. time "11:20", text "NAVIGATOR takes control at 18:00 · 6 h 40 min left". */
    clock?: { time: string; text: string; tone?: 'urgent' | 'calm' } }
  scene: { id: string; art: string; hotspots: HotspotView[] }
  /** While set, show the ringing incoming-call screen with an Answer button that sends `answerCall`. */
  incomingCall: { caller: string; greeting: string } | null
  /** When set, the main area shows this puzzle instead of the scene art. */
  puzzle: PuzzleView | null
  /** When set, the main area shows a close-up card (photo, binder…). */
  /** Recap of solved puzzles, shown when the player taps a finished object (e.g. the unlocked computer). */
  review: { title: string; items: { puzzleId: string; title: string; recap: string }[] } | null
  closeup: {
    asset: string
    title: string
    canFlip: boolean
    flipped: boolean
    /** Text the UI draws over or under the picture (names, dates, notes). */
    text?: string
    /** Letter table to draw as HTML (the binder). */
    grid?: string[][]
    /** Paragraphs or timeline entries to draw as HTML (2.1 timeline). */
    lines?: string[]
    /** Cards to turn over one at a time with `flipCard` (2.1 badge wall). `back` is null until the card is turned. */
    cards?: { front: string; back: string | null; note?: string | null }[]
    /** Files on this close-up (the archive terminal). Tapping one sends `tapHotspot` with its id. */
    files?: { id: string; label: string; about?: string; status: HotspotStatus; attention: boolean }[]
    /** Button such as "Take the binder"; send `takeFromCloseup`. */
    take?: { label: string }
  } | null
  /** Everything the player has collected, for the Journal and Items panels. Newest last. */
  journal: { evidence: JournalCard[]; items: JournalCard[] }
  dialogue: DialogueView
  bottomBar: { hint: boolean }
  /** Shown once after a solve: reward cards to acknowledge. */
  rewardCards: { title: string; text: string; asset?: string }[]
  /**
   * Chapter-end page: what happened today, what was found, the next mission. Null until the chapter ends and its
   * last lines have played, and again after the player closes it with `closeMilestone` (back to the room).
   */
  milestone: { title: string; summary: string; evidence: { title: string; text: string; asset?: string }[]; nextMission: string; returnLabel?: string } | null
}

/** `opens`: the item's card shows an Open button that sends `useItem` (3.1: the Compass has a message). */
export interface JournalCard { id: string; title: string; text: string; asset?: string; opens?: boolean }

/** Everything the UI can tell the engine. */
export type Action =
  | { type: 'tapHotspot'; id: string }
  | { type: 'back' }
  | { type: 'flipCloseup' }
  /** Turn over one card on the open close-up (2.1 badge wall). Turned cards stay turned. */
  | { type: 'flipCard'; index: number }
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
  /** Close the chapter-end page and go back to the room. */
  | { type: 'closeMilestone' }
  /** Show the chapter-end page again (from the mission list). */
  | { type: 'openMilestone' }
  | { type: 'openJournal' }
  | { type: 'setMode'; mode: PlayMode }
  /** Parent panel only: mark a puzzle solved (and anything it needs), giving its rewards. */
  | { type: 'parentSkip'; puzzleId: string }
  /** Parent panel only: undo a puzzle and everything that depends on it. */
  | { type: 'parentReset'; puzzleId: string }
  /** Widget-level events the story reacts to, e.g. 'p.1.7.listen' (see the Events list in the UI spec). */
  | { type: 'event'; name: string }
  /** Open button on an item card (Items panel): opens the item's puzzle. */
  | { type: 'useItem'; id: string }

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
  /**
   * 9.1. order: layer id per slot, top first (the widget changes it on the 'order' step only). pick: the layer tapped
   * before a slot. poses and checked are the engine's: the layers' poses (turn/flip events), and the counts from the
   * last Check on this step (check id → count).
   */
  'layer-stack': { order: (string | null)[]; pick: string | null; poses: Record<string, { turn: number; flip: boolean }>; checked: Record<string, number> | null }
  /** 9.2. asked is the engine's (ask events). pick: the caller picked as Dr. Orion (the widget submits right after). */
  'caller-check': { asked: string[]; pick: string | null }
  /** 10.1. sort: card → bucket. picks: actions done now; skip: actions left for later. */
  forecast: { sort: Record<string, string | null>; picks: string[]; skip: string[] }
  /** 10.2. missed: places found missing from the old plan. on: places with power. tried: the last tap the step did not allow, or null. */
  /** 10.2. shown: the sharing step on screen (engine's; 'must' when missing). It moves on only with the event `p.<id>.next`. */
  'power-grid': { missed: string[]; on: string[]; tried: string | null; shown?: 'must' | 'needs' | 'spare' }
  /** 10.3. placed: piece → where its first cell is and its turn. turns: each piece's turn in the tray. pick: the piece picked. */
  tiling: { placed: Record<string, { r: number; c: number; turn: number } | null>; turns: Record<string, number>; pick: string | null }
  /** 10.4. starts: job → start hour, or null when not on the plan. pick: the job picked. */
  schedule: { starts: Record<string, number | null>; pick: string | null }
  /** 10.5. sites: spots with a radio box. */
  coverage: { sites: string[] }
  /** 10.6. heights: rows back to front, columns left to right. */
  views: { heights: number[][] }
  /** 10.7. code typed; settings: rule → option; ran: the settings of the last test run (the engine sets it on Check). */
  /** 10.7. at: the rule shown now (engine's; -1 right after the code, until `p.<id>.next`); ran: rule → the option last tested for it (engine's). Only the shown rule's setting can change. */
  override: { code: string; settings: Record<string, string>; ran: Record<string, string> | null; at: number }
  /** 10.8. round: index of the current round (-1 before the night starts). picks: round → option. fixed: problem keys fixed. answer: the debrief. All but answer are the engine's. */
  crisis: { round: number; picks: Record<string, string>; fixed: string[]; answer: string; /** Morning has come (06:00): set by `p.<id>.dawn` after 05:00 (engine's). */ dawn?: boolean }
  /** played: card ids in the order played (the engine sets this on card events). */
  /** 8.1: cards played so far; `pick`: the offer chosen in step 'offer', sent with the Confirm button. */
  negotiation: { played: string[]; pick?: string | null }
  /** pairs: opposite faces paired so far. pick: the face picked first for the next pair. views: cube picture ids chosen. cube: the face on each side (the engine turns it). */
  'cube-key': { pairs: [string, string][]; pick: string | null; views: string[]; cube: Record<'top' | 'bottom' | 'front' | 'back' | 'left' | 'right', string> }
  /** visit: as in field-check. picks: question id → the option ids chosen. */
  observation: { visit: string | null; picks: Record<string, string[]> }
  /**
   * rules: the rule ids ticked (the widget changes only this). plan / day: NOVA's plan and the day shown; asking: NOVA
   * waits for a yes or no. The engine sets these three on the goal, update, next-day and answer events.
   */
  'reef-sim': { rules: string[]; plan: string | null; day: number; asking: boolean }
  /** noted: features tapped. claim: the sentence picked as wrong. fix: the chosen fix. labels: sea area id → label id. */
  'field-check': { visit: string | null; labels: Record<string, string | null> }
  /**
   * year: the year typed on the 'claim' step. visit: as in field-check. backup: the backup file is open. report: field
   * id → year typed; unique: the yes/no answer. digits: record id → the missing digits typed, in order. cells: matrix
   * cells the player has marked ("row,col"). key: the access key typed.
   */
  'record-auth': {
    year: string; visit: string | null; backup: boolean; report: Record<string, string>; unique: string | null
    digits: Record<string, string>; cells: string[]; key: string
  }
  /** plan: the chosen plan. tested: parts tested so far. pick: the part picked as first to fail. flagged: memory blocks marked (0-based). */
  'compass-repair': { plan: string | null; tested: string[]; pick: string | null; flagged: number[] }
  /** ran: tests run so far. port / color: per signal, the chosen port and colour ids. */
  'signal-match': { ran: string[]; port: Record<string, string | null>; color: Record<string, string | null> }
  'clue-lock': { code: string; deck: number | null }
  /**
   * lighthouse: the lighthouse has been tapped. verify: the chosen answer. placed / picked: per signal id, the cell
   * where the player put the ship and the coast point picked. settings: NOVA's switches.
   */
  'signal-map': {
    lighthouse: boolean; verify: string | null
    placed: Record<string, [number, number]>; picked: Record<string, string>; settings: Record<string, boolean>
  }
  'code-entry': string
  'text-compare': { selected: number[]; table: Record<string, { before: string | null; after: string | null }>; guess: string | null }
  'rule-table': { trials: { rule: string; row: number }[]; rule: string | null; checks: Record<string, string> }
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
