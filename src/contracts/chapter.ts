/**
 * Chapter content contract.
 *
 * Owned by the logic side (Claude). The UI side (Codex) reads these types but does not change them;
 * request changes in docs/handoff.md. Content files live in content/<chapter>/ and must satisfy these
 * types. Every puzzle keeps its answer under `solution`; the engine strips `solution` before anything
 * reaches the UI (see PublicPuzzle in view.ts).
 */

/** 'CALLER 1' and 'CALLER 2': the two callers in 9.2 who both say they are Dr. Orion (same voice, same face). */
export type Speaker = 'HQ' | 'NOVA' | 'NAVIGATOR' | 'ORION' | 'COMPASS' | 'RADIO' | 'Z' | 'CALLER 1' | 'CALLER 2'
export type PlayMode = 'listen' | 'look'
/** hidden: not drawn; locked: grey, tap plays a line; available: glows; done: check mark. */
export type HotspotStatus = 'hidden' | 'locked' | 'available' | 'done'

/** State checks used by hotspots, dialogue and unlocks. */
export type Condition =
  | { solved: string }
  | { notSolved: string }
  | { hasEvidence: string }
  | { lacksEvidence: string }
  | { hasItem: string }
  | { lacksItem: string }
  | { flag: string }
  | { notFlag: string }
  | { seenHotspots: number }
  | { all: Condition[] }
  | { any: Condition[] }

/** What a solved puzzle or an inspected object gives the player. */
export interface Reward {
  evidence?: string[]
  items?: string[]
  flags?: string[]
}

// ---------- scenes and hotspots ----------

export interface HotspotState {
  /** First state whose `when` holds is shown; the last state has no `when`. */
  when?: Condition
  status: HotspotStatus
  /** Line id (dialogue.json) played when the hotspot is tapped in this state. */
  line?: string
  /** Puzzle opened by tapping in this state. */
  puzzle?: string
  /** Close-up shown by tapping in this state (asset id). */
  closeup?: string
  /** The close-up can be flipped to `asset`; the first flip sets `flag`. */
  flip?: { asset: string; flag: string }
  /** A button on the close-up that gives `reward` when pressed (e.g. "Take the binder"). */
  take?: { label: string; reward: Reward }
  /** Granted the first time this state is opened. */
  reward?: Reward
  /** Solved puzzles recapped when the hotspot is tapped in this state (a "done" computer shows its answers). */
  review?: string[]
  /** Hotspots listed as files on this close-up (2.1: the archive terminal holds the project overview and the two puzzle files). */
  files?: string[]
  /** Words shown with the close-up, one paragraph or timeline entry each (e.g. 2.1 timeline display). */
  lines?: string[]
  /** Cards on the close-up that the player turns over one by one; turned cards stay turned (e.g. 2.1 badge wall). */
  cards?: { front: string; back: string; /** One more line on the back, under `back` (2.1: what the flight did). */ note?: string }[]
}

export interface Hotspot {
  id: string
  label: string
  /** Asset id of the hotspot region inside the scene art (content/assets.json). */
  asset: string
  /** Not drawn on the scene: it is a file listed on this hotspot's close-up, and Back returns there. */
  inside?: string
  /** One line saying what this file is, shown on its card in the parent's file list. */
  about?: string
  states: HotspotState[]
}

export interface Scene {
  id: string
  title: string
  art: string
  /** The scene shown is the last one whose `when` holds (3: the port until 3.1 is solved, then the cabin). */
  when?: Condition
  hotspots: Hotspot[]
}

// ---------- evidence and items ----------

export interface Evidence {
  id: string
  title: string
  /** Text shown in the journal. */
  text: string
  /** Extra text added once a flag is set (for example the back of the photo). */
  upgrades?: { flag: string; text: string }[]
  asset?: string
}

export interface ItemOpens { puzzle: string; when?: Condition }

export interface Item {
  id: string
  title: string
  text: string
  asset?: string
  /** The first state whose `when` holds replaces the picture and text (2.3: the Compass wakes up). */
  states?: { when: Condition; asset?: string; text: string }[]
  /**
   * An Open button on the item's card opens a puzzle while `when` holds and the puzzle is not solved (3.1: the Compass
   * shows its message). A list is tried in order (4: the Compass opens 4.1, then 4.2).
   */
  opens?: ItemOpens | ItemOpens[]
}

// ---------- puzzles ----------

interface PuzzleBase {
  id: string
  title: string
  minutes: number
  modes: PlayMode[]
  /** Hotspot that opens the puzzle, the puzzle it continues from, or the item whose Open button opens it (3.1). */
  entry: { hotspot: string } | { after: string } | { item: string }
  requires: Condition
  /** Exactly three. The third gives a method, never the answer. */
  hints: [string, string, string]
  /** Hints for a step of a multi-step puzzle, used instead of `hints` while the puzzle is on that step (6.1). */
  stageHints?: Record<string, [string, string, string]>
  /** The task in one line, shown at the top of the puzzle (e.g. 1.7: find the next frequency and get ready to receive). */
  goal?: string
  /** What the player found, shown when they come back to the puzzle after solving it. Never shown before. */
  recap?: string
  reward: Reward
  /** Where the player goes after solving: the first matching puzzle opens in the same screen, otherwise back to the scene. */
  /** With 'scene', the event `puzzle.left:<id>` fires once the player is back in the scene (10: the story between puzzles). */
  next: { puzzle: string; when?: Condition }[] | 'scene'
  /** Hotspot to open right after solving, instead of going back to the scene (2.1: the archive opens on the project overview). */
  then?: { open: string }
  /**
   * Stay on the solved puzzle (stage 'done', with its recap) until the player presses Continue; only then go where
   * `next` / `then` say (Chapter 7).
   */
  holdOnSolve?: boolean
}

export interface SortPuzzle extends PuzzleBase {
  type: 'sort'
  buckets: { id: string; label: string }[]
  items: { id: string; text: string }[]
  solution: { bucketOf: Record<string, string> }
}

export interface PinPuzzle extends PuzzleBase {
  type: 'pin-deduction'
  length: number
  distinctDigits: boolean
  attempts: { guess: string; exact: number; misplaced: number }[]
  solution: { code: string }
}

export interface EvidenceFilterPuzzle extends PuzzleBase {
  type: 'evidence-filter'
  /** NOVA's premature answer and the three ways to respond. */
  challenge: { novaPick: string; options: { id: string; label: string }[] }
  slots: number
  folders: { id: string; name: string; lead: string; started: number; updated: number }[]
  solution: {
    challengeOption: string
    /** Evidence ids that pass Verify, and the flag each one needs to count fully. */
    evidence: { id: string; needsFlag?: string }[]
    folder: string
  }
}

export interface RouteNode { id: string; label: string; x: number; y: number }
export interface RoutePuzzle extends PuzzleBase {
  type: 'graph-route'
  nodes: RouteNode[]
  edges: [string, string, number][]
  start: string
  finish: string
  requiredOrder: string[]
  energy: number
  minimumRemaining: number
  /** Stops that add power the first time they are reached (5.2), up to `capacity`. A walk may not run out of power. */
  chargers?: Record<string, number>
  capacity?: number
  /** Any valid walk is accepted; this is one known solution for tests and the parent panel. */
  solution: { example: string[] }
}

export interface SequencePuzzle extends PuzzleBase {
  type: 'sequence'
  pieces: { id: string; text: string }[]
  solution: { order: string[] }
}

export interface DialLockPuzzle extends PuzzleBase {
  type: 'dial-lock'
  dials: number
  /** Text on the note attached to the lock. */
  note: string
  /** Wrong codes that trigger a specific line (event `p.<id>.code:<code>`). */
  watchedCodes: string[]
  solution: { code: string }
}

export interface TunerPuzzle extends PuzzleBase {
  type: 'tuner'
  min: number
  max: number
  step: number
  log: { time: string; frequency: number }[]
  manual: string[]
  /** What the radio plays at other frequencies. Anything else is static. */
  stations: { frequency: number; sound: 'music' | 'weather' }[]
  solution: { frequency: number }
}

export interface LookupFillPuzzle extends PuzzleBase {
  type: 'lookup-fill'
  table: { value: string; pattern: string }[]
  /** Patterns played in order; one slot each. */
  groups: string[]
  solution: { values: string[] }
}

export interface GridCipherPuzzle extends PuzzleBase {
  type: 'grid-cipher'
  /** Item that must be held before letters can be filled in. */
  needsItem: string
  grid: string[][]
  message: number[]
  /** Second step after the word is decoded. */
  followUp: { prompt: string; options: { id: string; label: string }[] }
  solution: { word: string; followUp: string }
}

/** Type a code after a fixed prefix (2.1: STS- and a flight number). */
export interface CodeEntryPuzzle extends PuzzleBase {
  type: 'code-entry'
  prefix: string
  /** Longest code the keypad accepts. */
  digits: number
  /** Real codes that are not the answer: they fail with reason `known` instead of `unknown`. */
  known: string[]
  submitLabel: string
  solution: { code: string }
}

/**
 * Compare two versions of a text (2.2). Steps: find the changed sentences, then say who decided before and
 * after each change, then a guess that is not graded.
 */
export interface TextComparePuzzle extends PuzzleBase {
  type: 'text-compare'
  original: string[]
  current: string[]
  /** A line under each document's title: who wrote it and when (2.2: the current version hides who changed it). */
  bylines?: { original?: string; current?: string }
  /** Tags placed in the Before / After table. */
  labels: string[]
  /** The question each Before / After cell answers (2.2: "Could people decide?"). */
  question?: string
  guess: { prompt: string; options: { id: string; label: string }[] }
  solution: {
    /** Indexes of changed sentences in `current`. */
    changed: number[]
    /** For each changed sentence (by index in `current`): who decided before and after. */
    decide: Record<string, { before: string; after: string }>
  }
}

/** A rule turns three readings into one number. Worked out by the engine, never by the UI. */
export type RuleId = 'sum' | 'range' | 'middle' | 'max-minus-first'

/**
 * Find the rule behind a table (2.3). Steps: test rule cards on the given rows and pick one, let NOVA fill the
 * table, check two rows by hand and sign, then tune the Compass ring.
 */
export interface RuleTablePuzzle extends PuzzleBase {
  type: 'rule-table'
  rows: [number, number, number][]
  /** The first `given` rows show their result from the start. */
  given: number
  /** What one row is, for row names such as "Day 7". Default "Row". */
  rowLabel?: string
  /** Heading of the readings column. Default "Readings". */
  readingsLabel?: string
  /** Dr. Orion's start-up guide, always shown above the table. Each step is highlighted during the listed stages. */
  guide?: { title: string; steps: { text: string; stages: string[]; /** Hidden until this stage (3: the person check appears once NOVA has filled the table). */ from?: string }[] }
  rules: { id: RuleId; label: string }[]
  /** Rows (0-based) the player must work out before signing. Not secret. */
  checkRows: number[]
  solution: { rule: RuleId }
}

/** A clue the engine can test against a code: how many digits are the same, their sum, where the only odd digit is. */
export type ClueTest = { same: number } | { sum: number } | { onlyOddAt: number }

/**
 * Open a lock from clues, then use the answer (3.1). Steps: 'code' (dials; a wrong code marks each clue ✓/✗),
 * 'deck' (the first digit is the deck: tap it on the ship's side view), 'board' (a real-world task; a grown-up
 * presses the submit button, which stays locked until boarding time).
 */
export interface ClueLockPuzzle extends PuzzleBase {
  type: 'clue-lock'
  dials: number
  /** Shown above the clues (the Compass screen). */
  screen: string
  clues: { text: string; test: ClueTest }[]
  /** Deck numbers drawn on the side view, top to bottom. */
  decks: number[]
  /**
   * The real-world task. `button` is pressed by the child once the family is in the cabin; `reminder` says to wait
   * until then. Before `notBefore` (local time, e.g. "2026-12-21T13:30") the button is locked (no time is shown).
   */
  board: { task: string; tips: string[]; button: string; reminder: string; notBefore?: string }
  solution: { code: string; deck: number }
}

/** One mystery signal: when it arrived and the way it came from, as a grid step (dx east, dy north). */
export interface MapSignal { id: string; time: string; dir: [number, number] }

/**
 * Find where signals came from (3.2). Steps: 'connect' (use the relay card), 'wait' (NOVA has no ship positions;
 * after a quiet moment a new connection pops up and Continue brings NAVIGATOR in), 'verify' (check NAVIGATOR's log
 * against the daily program), 'trace' (place the ship for each signal, then pick the coast point its line
 * reaches), 'settings' (NOVA's permissions; any answer). Lines are traced by the engine.
 */
export interface SignalMapPuzzle extends PuzzleBase {
  type: 'signal-map'
  size: number
  coast: { id: string; x: number; y: number }[]
  lighthouse: [number, number]
  signals: MapSignal[]
  /** Item the 'connect' step needs. */
  card: string
  /** The pop-up that brings NAVIGATOR in on the 'wait' step, shown after `afterSeconds` with no line playing. */
  newConnection: { title: string; text: string; button: string; afterSeconds: number }
  /** NAVIGATOR's ship log, by signal id. Shown from the 'verify' step on. */
  log: Record<string, [number, number]>
  /** Last night's daily program, shown as a card from the 'verify' step on. */
  program: string[]
  /** The 'verify' question and its two answers. */
  verify: { question: string; options: { id: string; label: string }[] }
  settings: { id: string; label: string; on: string; off: string }[]
  solution: { verify: string; sources: Record<string, string> }
}

/**
 * Repair the Star Compass (4.1). Steps: 'plan' (choose one of two plans; any answer, kept in choices; the plan in
 * `refusedPlan` is turned down by the Compass and the repair goes on by hand), 'diagnose' (test the parts in the
 * chain and pick the first that fails), 'restore' (mark the memory blocks whose three numbers do not add up to their
 * check number), 'ready' (restore them from the backup).
 */
export interface CompassRepairPuzzle extends PuzzleBase {
  type: 'compass-repair'
  screen: string
  plans: { id: string; by: Speaker; title: string; text: string }[]
  refusedPlan: string
  /** The parts in chain order; a part's test result is shown once the player has tested it. */
  parts: { id: string; label: string; ok: boolean; detail: string }[]
  /** Memory blocks: three numbers and a check number. */
  blocks: [number, number, number, number][]
  solution: { part: string }
}

/** A clue the engine can test against a signal-to-port-and-colour match (4.2). Ports are numbered by route order. */
export type MatchTest =
  | { colorAtPort: { color: string; port: number } }
  | { portLater: { signal: string; than: string } }
  | { colorRightAfter: { color: string; after: string } }
  | { notColor: { signal: string; color: string } }

/**
 * Test the Compass, then match signals to ports and colours (4.2). Steps: 'selftest' (run each test), 'match'
 * (pick a port and a colour for every signal, each used once; a wrong match marks each clue ✓/✗).
 */
export interface SignalMatchPuzzle extends PuzzleBase {
  type: 'signal-match'
  tests: { id: string; label: string; result: string }[]
  /** Ports in route order (port 1, 2, 3), with their dates for the route card. */
  ports: { id: string; label: string; date: string }[]
  /** Colour cards, in the (mixed) order they sit in the tray. */
  colors: { id: string; label: string }[]
  /** Port cards in the tray, in a mixed order so they don't line up with the route. Defaults to route order. */
  trayPorts?: string[]
  /** Signals in the (mixed) order they are shown. */
  signals: string[]
  clues: { text: string; test: MatchTest }[]
  solution: { port: Record<string, string>; color: Record<string, string> }
}

/**
 * Check a place with your own eyes (5.1). Steps: 'visit' (has the player been there yet? An option that does not
 * proceed keeps the puzzle on the question, so it can wait until after the outing), then 'label' (put the right
 * name on each area of the map, helped by the facts and a picture; extra names are distractors).
 */
export interface FieldCheckPuzzle extends PuzzleBase {
  type: 'field-check'
  visit: { question: string; options: { id: string; label: string; proceeds: boolean }[] }
  /** Facts shown next to the map. */
  facts: string[]
  /** The probe map: the empty sea areas, west and east. */
  map: { areas: { id: string; side: string }[] }
  labels: { id: string; text: string }[]
  solution: { labels: Record<string, string> }
}

/**
 * Authenticate a historical record whose description is broken (6.1). Steps: 'claim' (the record, two AI guesses;
 * the player may try a year, ask either AI, see the sources, say there is not enough information or go and check;
 * no year passes), 'visit' (as in field-check), 'report' (the two years from the sign, and whether the record can
 * be matched to one year), 'restore' (fill the missing digits of two backup records), 'decode' (read a 10 × 10
 * matrix with each year's digit pairs and type the four-letter key).
 */
export interface RecordAuthPuzzle extends PuzzleBase {
  type: 'record-auth'
  /** The broken record on the Compass screen: a title and its lines ("Year: ????"). */
  record: { title: string; lines: string[] }
  /** Years that match a real event but cannot authenticate the record (fail reason `matched`, else `nomatch`). */
  known: string[]
  /** Buttons on the 'claim' step. Each fires `p.<id>.ask:<option>`; one that `proceeds` moves on to 'visit'. */
  asks: { id: string; label: string; proceeds: boolean }[]
  visit: { question: string; options: { id: string; label: string; proceeds: boolean }[] }
  /** The backup file: the theatre sign as text, for when the real one cannot be seen. */
  sign: { title: string; lines: string[] }
  /** The field report: one year box per field, then a yes/no question. */
  report: { fields: { id: string; label: string }[]; question: string; options: { id: string; label: string }[] }
  /** Backup records: `pattern` is the year with `?` for each missing digit. */
  records: { id: string; label: string; event: string; pattern: string }[]
  /** Decoding matrix: rows and columns numbered 0–9. */
  matrix: string[][]
  /** Short instructions above the matrix; the method (row, then column) is left to the hints. */
  decoder: { steps: string[]; example?: string }
  solution: {
    /** Report field id → year. Record id → year. */
    report: Record<string, string>
    unique: string
    records: Record<string, string>
    key: string
  }
}

/**
 * Chapter 8.1: NAVIGATOR's offer and the player's answers. One step, 'talk': each card (event `p.<id>.card:<card>`)
 * gets a fixed reply (beat `p.<id>.card:<card>`, or `…-again` for an offer already made); asks fill in the board's
 * questions, offers may give a clue (evidence) for something given. The 'end' card closes the talk and solves the
 * puzzle (the solved beats can depend on the clues found): there is no wrong ending.
 */
export interface NegotiationPuzzle extends PuzzleBase {
  type: 'negotiation'
  offer: { wants: string; gives: string }
  cards: { id: string; label: string; kind: 'ask' | 'offer' | 'end'; learn?: string; give?: string; answers?: string; note?: string }[]
  questions: { id: string; label: string; answer: string }[]
  /** Chapter 3's "share automatically": with this flag, this offer card is already picked when the offer step starts. */
  queue?: { flag: string; card: string }
  /** Any ending is right; the most clues the talk can give. */
  solution: { maxClues: number }
}

/**
 * Chapter 8.2: the Star Compass key, a cube net. Steps: 'pairs' (pair the three sets of opposite faces), 'views'
 * (pick every cube picture this net can make), 'turn' (roll the cube with events `p.<id>.roll:up|down|left|right`
 * until the target faces are on top and in front, then lock).
 */
export interface CubeKeyPuzzle extends PuzzleBase {
  type: 'cube-key'
  /** Rows of the net as seen from outside the cube; '' is no face. Face ids are the symbols' names. */
  net: string[][]
  /** One opposite pair NOVA shows as the worked example: already in the draft at the start, and not removable. */
  example?: [string, string]
  views: { id: string; top: string; front: string; right: string }[]
  /** The folded cube at the start of the 'turn' step: the face on each side. */
  start: Record<CubeSide, string>
  target: { top: string; front: string }
  solution: { opposites: [string, string][]; views: string[] }
}
export type CubeSide = 'top' | 'bottom' | 'front' | 'back' | 'left' | 'right'

/**
 * One see-through layer of 9.1, drawn on a `size` × `size` grid. `cells` maps "rc" (row, column, from the top left)
 * to 'X' (a solid block) or the sides a line runs to from the cell's centre ("NS" a straight line, "NE" a corner,
 * "N" a half line ending at the centre). The cells are the layer as it starts.
 */
export interface StackLayer { id: string; label: string; cells: Record<string, string> }
/** A layer's pose: quarter turns clockwise (0–3), then a left-right flip. Turn ↻ and Flip ⇋ change it (see puzzles.ts). */
export interface LayerPose { turn: number; flip: boolean }
/** The Compass's checks in 9.1. The engine counts each one; the 'pair' step uses the first three. */
export type StackCheckId = 'overlaps' | 'branches' | 'blocked' | 'loose' | 'pieces'

/**
 * Chapter 9.1: stack the three crystal layers. Steps: 'order' (put each layer in a slot, top first, and Check order),
 * 'pair' (turn and flip the top two layers until the first three checks pass), 'time' (the top two are locked; turn
 * and flip the bottom layer until all five checks pass). Blocks hide anything under them; lines on top of a block
 * still show. Turns and flips are events `p.<id>.turn:<layer>` / `p.<id>.flip:<layer>`. The checks are worked out by
 * the engine from the picture, so any pose of the whole stack that makes one loop is right.
 */
export interface LayerStackPuzzle extends PuzzleBase {
  type: 'layer-stack'
  size: number
  layers: StackLayer[]
  /** Slot names, top first (Top, Middle, Bottom). */
  slots: string[]
  /** The rules written on the Compass. */
  rules: string[]
  /** The checklist: `ok` when the check passes, `bad` with the count when it fails ("Loose ends: 2"). */
  checks: { id: StackCheckId; ok: string; bad: string }[]
  /** `order`: layer ids, top first. `poses`: one pose per layer that makes the loop (for tests and the parent panel). */
  solution: { order: string[]; poses: Record<string, LayerPose> }
  /** False: layers only turn (no Flip button, flip events are ignored). Default true. */
  flip?: boolean
  /** True: the top layer never moves after the order is set, so the dotted loop stays put. */
  topFixed?: boolean
  /**
   * When set, Check compares the stack with the dotted loop instead of the five checks (it passes when no square is off
   * the loop) and shows one result line: `ok` when every square
   * matches, `bad` with the number of squares that do not ("Squares off the dotted line: 2").
   */
  miss?: { ok: string; bad: string }
  /**
   * One page instead of three steps (stage 'build'): the player puts the layers in the slots and turns any of them, with
   * the stack and the dotted loop drawn above, and one Check tests the order (reason 'order') and then the loop
   * (reason 'loop'). Any turn of the whole stack that draws the loop passes.
   */
  oneStep?: boolean
  /** Step 1: show this evidence card (Dr. Orion's order card) and the order the crystals were found in, next to the slots. */
  orderClue?: { evidence: string; found: string[] }
}

/**
 * Chapter 9.2: two callers both say they are Dr. Orion. Steps: 'ask' (question cards, events `p.<id>.ask:<question>`;
 * both callers answer; the first time a question is asked the engine fires `p.<id>.first:<question>`; once every
 * question is asked it sets the flag `proving:<id>` and fires `p.<id>.asked:all`), then 'prove' (the player picks the
 * caller who is Dr. Orion; the pick is checked at once, no Check button). Questions can be asked again on both steps.
 * Check reason: 'caller' (picked the other caller).
 */
export interface CallerCheckPuzzle extends PuzzleBase {
  type: 'caller-check'
  callers: { id: string; label: string }[]
  questions: { id: string; label: string; replies: Record<string, string> }[]
  /** real: the caller who is Dr. Orion. proofs: every answer a record proves false, with the journal cards that prove it (for the parent and the tests). */
  solution: { real: string; proofs: { question: string; caller: string; evidence: string[] }[] }
}

/**
 * Chapter 7.1: what the player really saw in the sea. Steps: 'visit' (as in field-check: been snorkelling yet?), then
 * 'card' (three questions, at least one answer each; any honest answer is right). "We couldn't go" shows a reef
 * picture to record from instead.
 */
export interface ObservationPuzzle extends PuzzleBase {
  type: 'observation'
  visit: { question: string; options: { id: string; label: string; proceeds: boolean }[] }
  /** The visit option that shows the reef picture (art id) to record from. */
  picture: { option: string; asset: string }
  questions: { id: string; label: string; options: { id: string; label: string }[] }[]
  /** Answers needed per question; any answers are right. */
  solution: { perQuestion: number }
}

/**
 * Chapter 7.2: NOVA protects a reef with one goal, then with the rules the player adds. Steps: 'goal' (send the goal),
 * 'run' (step through the days of NOVA's plan), 'rules' (after a failed run: pick rules and update), 'ask' (rule
 * "ask Agent Z" before moving animals away: the player answers yes or no in the dialogue). The plans' day-by-day
 * numbers are fixed tables, so every run is the same. A run passes when every species stays at or above its safe line.
 */
export interface ReefSimPuzzle extends PuzzleBase {
  type: 'reef-sim'
  species: { id: string; label: string; safe: number }[]
  /** Food chain sentences, in order ("Sea urchins eat seaweed."). */
  eats: { eater: string; food: string; text: string }[]
  /** The goal card NOVA receives ("Protect the small fish."). */
  reefGoal: string
  /** `kind` drives NOVA's plan: removeEaters, keepAll, slow, ask. */
  rules: { id: string; text: string; kind: 'removeEaters' | 'keepAll' | 'slow' | 'ask' }[]
  /** Plan id → its text and the count of each species (same order as `species`) for day 0 to the last day. */
  plans: Record<string, { text: string; days: number[][] }>
  /** NOVA's plan with no rules (A), with "slow" (B), and the one that moves no one away (C). */
  planIds: { first: string; slow: string; safe: string }
  /** Days with something to say, per plan (fires `p.<id>.day:<plan>:<day>`). */
  sayDays: Record<string, number[]>
  solution: { passing: string }
}

// ---------- Chapter 10: the solar storm ----------

/**
 * 10.1: steps 'sort', then 'prepare'.
 * 'sort': one card at a time, in order. Putting the current card in a bucket fires `p.<id>.card:<card>:right` or
 * `p.<id>.card:<card>:wrong` straight away (no Check). A right card stays put; a wrong one can be moved again. When
 * the last card is right, `p.<id>.all-sorted` fires and the button (labelled Continue) is enabled; pressing it sets
 * `sorted:<id>` and fires `p.<id>.sorted`.
 * 'prepare': one action card at a time, in order. The player taps Do it now (the action goes in `picks`) or Not now
 * (it goes in `skip`); NOVA answers straight away with `p.<id>.act:<action>:right` or `:wrong`. Needed actions must be
 * done, costly and irreversible ones must wait, the rest may go either way. A right answer stays put; a wrong one can be
 * changed. When the last card is right, `p.<id>.all-decided` fires and Check is enabled. Check reasons (kept as a
 * safety net): 'irreversible', 'costly', 'missing'. The picks are kept in choices `<id>:prep`.
 */
export interface ForecastPuzzle extends PuzzleBase {
  type: 'forecast'
  /** `desc`: one plain sentence on what belongs in the bucket. */
  buckets: { id: string; label: string; desc: string }[]
  cards: { id: string; source: string; text: string }[]
  actions: { id: string; label: string; cost: 'none' | 'small' | 'big'; undo: boolean; weak: string; strong: string }[]
  /** What goes wrong in a strong storm when a needed action is not picked. */
  missing: Record<string, string>
  /** The strong-storm checklist line for a needed action once it is picked (same keys as `missing`). */
  ready: Record<string, string>
  solution: { bucketOf: Record<string, string>; need: string[]; irreversible: string[]; costly: string[] }
  /** The steps, in order, with a short title for the step banner ('sort', 'prepare'). */
  steps: { id: string; title: string }[]
}

/**
 * 10.2: steps 'spot', then 'share' (split into 'must', 'needs', 'spare'). Each tap is answered straight away.
 * 'spot': tap the places on the new list that NAVIGATOR's plan does not have. A right one is marked
 * (`p.<id>.spot:<place>`); a place already in the plan is not (`p.<id>.spot-in-plan`). When all are found,
 * `p.<id>.all-spotted` fires and Continue sets `spotted:<id>` (`p.<id>.spotted`).
 * 'share' starts with every switch off. 'must': turn on the places where people get medical help or sleep (`kind`).
 * 'needs': turn on what those places need. 'spare': anything that fits in what is left. A right tap fires
 * `p.<id>.on:<place>`. A finished step waits: the event `p.<id>.next` moves on and fires `p.<id>.step:needs` or `p.<id>.step:spare`. A tap the step does
 * not allow changes nothing and fires `p.<id>.not-must`, `not-needed`, `keep` (switching off a place that must stay
 * on) or `full` (not enough units left). Check is enabled in 'spare'; reasons 'over', 'must', 'needs' stay as a
 * safety net. Every allocation that keeps the must-stay-on places and what they need, within the total, passes.
 */
export interface PowerGridPuzzle extends PuzzleBase {
  type: 'power-grid'
  total: number
  places: { id: string; label: string; units: number; needs?: string; kind?: 'medical' | 'sleep'; new?: boolean }[]
  plan: string[]
  planDate: string
  listDate: string
  rule: string
  solution: { missed: string[]; must: string[] }
  /** The steps, in order, with a short title for the step banner ('spot', 'must', 'needs', 'spare'). */
  steps: { id: string; title: string }[]
}

/**
 * 10.3: cover a square board (except the vent) with every piece. A piece is placed with its first cell (top row,
 * leftmost) on the given square after `turn` quarter turns clockwise. A placed piece must be fully on the board, but
 * may cover the vent or another piece (it is drawn red: a plate turned where it lies may not fit). Reasons, in this
 * order: 'overlap', 'vent', 'gaps'.
 */
export interface TilingPuzzle extends PuzzleBase {
  type: 'tiling'
  size: number
  vent: [number, number]
  pieces: { id: string; label: string; cells: [number, number][] }[]
  /** Pieces already on the board when the puzzle opens, as a worked example. They stay put: the player cannot pick them up. */
  given?: Record<string, { r: number; c: number; turn: number }>
  /** How many different layouts work with the given pieces in place (checked by the content test). */
  solution: { layouts: number }
}

/**
 * 10.4: put job cards on each crew's timeline (whole hours from `from` to `to`). The draft starts with NOVA's plan;
 * the new job is not placed. Reasons, in this order: 'missing' (a must-do job not placed), 'clash', 'order', 'late'.
 * The extra jobs done are kept in choices `<id>:extras`.
 */
export interface SchedulePuzzle extends PuzzleBase {
  type: 'schedule'
  from: number
  to: number
  crews: { id: string; label: string }[]
  tasks: { id: string; label: string; crew: string; hours: number; after?: string; by: number; must?: boolean; new?: boolean }[]
  start: Record<string, number | null>
  solution: { must: string[] }
}

/**
 * 10.5: put radio boxes on spots (not flooded ones). A box reaches every place within `radius` (straight-line
 * distance). Reasons 'too-many', 'uncovered', 'double'. With `solution.fewest` boxes or fewer the flag `fewest:<id>` is set.
 */
export interface CoveragePuzzle extends PuzzleBase {
  type: 'coverage'
  width: number
  height: number
  radius: number
  devices: number
  places: { id: string; label: string; x: number; y: number; need: number }[]
  spots: { id: string; x: number; y: number; flooded?: boolean }[]
  solution: { fewest: number }
}

/**
 * 10.6: set the height of each column on a size × size base (rows back to front). The views: top (which squares have
 * blocks), front (tallest per column, left to right), side (tallest per row, back to front). Reasons 'top', 'front',
 * 'side'. With `solution.fewest` blocks the flag `fewest:<id>` is set.
 */
export interface ViewsPuzzle extends PuzzleBase {
  type: 'views'
  size: number
  max: number
  target: { top: number[][]; front: number[]; side: number[] }
  solution: { fewest: number }
}

/**
 * 10.7: steps 'code' (the Compass code; reason 'code'; success sets `authorized:<id>` and fires `p.<id>.authorized`),
 * then 'rules', one rule at a time (draft `at`): Check tests the shown rule (reason 'test' when it fails). Once it
 * passes, Check moves on to the next rule; the last rule passing solves. On solve each rule sets the flag `rule:<rule>:<option>`.
 */
export interface OverridePuzzle extends PuzzleBase {
  type: 'override'
  code: { length: number; label: string }
  /** `about`: what the rule means, for a nine-year-old. */
  rules: { id: string; label: string; about: string; start: string; options: { id: string; label: string }[] }[]
  /** Each test depends on one rule: option → [passes, what happened]. */
  tests: { id: string; label: string; rule: string; outcomes: Record<string, [boolean, string]> }[]
  solution: { code: string }
}

/** When a 10.8 option is offered, from what was prepared earlier in the chapter. */
export type CrisisFact = 'spare' | 'noSpare' | 'spareBox' | 'satsSafe' | 'canAsk' | 'cannotAsk'

/**
 * 10.8: (after the night, 05:00 waits for the event `p.<id>.dawn`, which sets draft `dawn`, flag `dawn:<id>` and fires `p.<id>.dawn`; the answer waits for it.)
 * Steps 'night' (rounds; events `p.<id>.next` starts the next round, sets `hour:<round>:<id>` and fires `p.<id>.round:<round>`,
 * `p.<id>.ask` fires `p.<id>.ask:<round>`, `p.<id>.pick:<option>` picks for the current round, `p.<id>.fix:<problem>`
 * fixes every open problem of that kind; Check after the last round fails with 'problems' while any is open, else sets
 * `night:<id>` and fires `p.<id>.ended`), then 'debrief' (any answer, even none, is right).
 */
export interface CrisisPuzzle extends PuzzleBase {
  type: 'crisis'
  /** `about`: what is happening in this emergency, for the alert card; `aboutIf`: other wording when a fact holds (first match wins). */
  rounds: { id: string; time: string; title: string; about: string; aboutIf?: { when: CrisisFact; text: string }[]; options: { id: string; label: string; when?: CrisisFact; problem?: string }[] }[]
  fixes: Record<string, string>
  problems: Record<string, string>
  question: string
  /** Options that leave no problem (for the parent's answer and the tests). */
  solution: { safe: string[] }
}

export type Puzzle =
  | ForecastPuzzle
  | PowerGridPuzzle
  | TilingPuzzle
  | SchedulePuzzle
  | CoveragePuzzle
  | ViewsPuzzle
  | OverridePuzzle
  | CrisisPuzzle
  | LayerStackPuzzle
  | CallerCheckPuzzle
  | NegotiationPuzzle
  | CubeKeyPuzzle
  | ObservationPuzzle
  | ReefSimPuzzle
  | RecordAuthPuzzle
  | FieldCheckPuzzle
  | CompassRepairPuzzle
  | SignalMatchPuzzle
  | ClueLockPuzzle
  | SignalMapPuzzle
  | CodeEntryPuzzle
  | TextComparePuzzle
  | RuleTablePuzzle
  | SortPuzzle
  | PinPuzzle
  | EvidenceFilterPuzzle
  | RoutePuzzle
  | SequencePuzzle
  | DialLockPuzzle
  | TunerPuzzle
  | LookupFillPuzzle
  | GridCipherPuzzle

export type PuzzleType = Puzzle['type']

// ---------- dialogue ----------

export interface Line {
  id: string
  speaker: Speaker
  text: string
}

/**
 * A beat is one or more lines played in order when its event fires and `when` holds.
 * Event names are listed in docs/ui/ch01-ui-spec.md ("Events").
 */
export interface Beat {
  id: string
  event: string
  when?: Condition
  /**
   * Play only the first time (default true). Exception: beats on entry events (`hotspot.tap`, `closeup.open`,
   * `puzzle.open`, `puzzle.idle`) play every time the player comes in, like the first visit.
   */
  once?: boolean
  priority: 'feedback' | 'trigger' | 'guide'
  /**
   * NOVA explains the puzzle or its next step. While any line of such a beat is still to play, the puzzle's widget
   * stays hidden (`PuzzleView.listening`), so the child hears the step before seeing it.
   */
  brief?: boolean
  /** More events that play this beat (5.2: the same "which clue?" question after any wrong pick). */
  alsoOn?: string[]
  lines: Line[]
  /**
   * Buttons shown under the last line. Choosing sends the event `choice:<context>:<option id>`, where context is
   * the open puzzle id, or the beat id when no puzzle is open (e.g. `choice:1.3:check`, `choice:b.open:in`).
   */
  choices?: { id: string; label: string }[]
}

export interface Chapter {
  id: string
  title: string
  date: string
  startScene: string
  scenes: Scene[]
  puzzles: Puzzle[]
  evidence: Evidence[]
  items: Item[]
  beats: Beat[]
  /** Lines referenced by hotspot states (`line`). */
  lines: Line[]
  /**
   * What the player already carries when the chapter starts: items (the Star Compass from Chapter 1) and evidence
   * from earlier chapters that this chapter's story uses (5: NAVIGATOR's facility list from Chapter 3).
   */
  start?: { items?: string[]; evidence?: string[] }
  /**
   * A choice from an earlier chapter, read from that chapter's save when this chapter's save is created. The save
   * starts with `flag` when `choice` (a JSON object) has `key` true, or when `choice` (a plain option id) is `equals`,
   * or when no such choice is saved and `fallback` is true (8: NOVA's "share automatically" switch from 3.2; 9: the
   * 2.2 guess).
   */
  carry?: { from: string; choice: string; key?: string; equals?: string; flag: string; fallback: boolean }[]
  /** The chapter opens with an incoming call from this caller; the story starts when the player answers. */
  opening: { caller: string; greeting: string }
  /**
   * NOVA's "what next" line, said when the player goes back to the room and after a solved puzzle's recap.
   * The first entry whose `when` holds is used; the last entry has no `when`.
   */
  nextSteps: { when?: Condition; line: Line }[]
  /**
   * The story clock shown in the top bar (10: the time and how long until NAVIGATOR takes control). The first entry
   * whose `when` holds is shown; none holding shows no clock. `tone` marks the alarm ('urgent') and the time after the
   * takeover is stopped ('calm'); no tone is the normal countdown.
   */
  clock?: { when?: Condition; time: string; text: string; tone?: 'urgent' | 'calm' }[]
  /** Milestone card shown when the chapter ends. */
  /** `returnLabel`: the button that closes the chapter-end page and goes back to the scene. Default "Back to the office". */
  /**
   * `reward`: given (without cards) when the last puzzle's story is over and the ending plays: beats on the event
   * `chapter.end`, played in the scene in the full-screen call layout once the last puzzle is left (9: Dr. Orion's
   * call). The chapter-end page opens after them.
   */
  ending: { milestone: string; summary: string; keyEvidence: string[]; nextMission: string; returnLabel?: string; reward?: Reward }
}
