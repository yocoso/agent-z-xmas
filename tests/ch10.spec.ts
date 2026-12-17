/**
 * Chapter 10 end to end in a phone-sized browser: the call, all eight puzzles from the Crisis board (one wrong answer
 * on several), the storm night with a problem fixed later, the debrief, the ending call and the chapter-end page.
 */
import { expect, test, type Page } from '@playwright/test'

const id = (page: Page, testId: string) => page.getByTestId(testId)
const shots = process.env.SHOTS

async function skipDialogue(page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await page.locator('[data-testid^="choice-"]').count()) return
    const forward = id(page, 'dialogue-forward')
    if (!(await forward.count()) || !(await forward.isEnabled())) return
    await forward.click()
  }
}
async function toLastLine(page: Page) {
  while (await id(page, 'submit').isDisabled()) await id(page, 'dialogue-forward').click()
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/ch10-${name}.png`, fullPage: true })
}
/** Check, then Continue and close the evidence card. */
async function solve(page: Page, line: string) {
  await id(page, 'submit').click()
  await expect(page.getByText(line).first()).toBeVisible()
  await toLastLine(page)
  await id(page, 'submit').click()
  await id(page, 'rewards-ok').click()
  // Back in the car: the story between puzzles, the clock, then the next puzzle from the Crisis board
  await expect(id(page, 'clock')).toBeVisible()
  await skipDialogue(page)
  // Each new alarm has its own sign and words, like a real alarm (no task numbers)
  const alarm = await id(page, 'board-alarm').getAttribute('data-task')
  await expect(id(page, 'board-alarm')).toContainText('EMERGENCY')
  await expect(id(page, 'board-alarm')).not.toContainText('Task')
  await shot(page, `car-alarm-${alarm}`)
  await page.getByRole('button', { name: /Crisis board/ }).first().click()
  await skipDialogue(page)
}
/** Drag one element onto another with the mouse, in small steps like a finger. */
async function drag(page: Page, from: ReturnType<Page['getByTestId']>, to: ReturnType<Page['getByTestId']>) {
  await from.evaluate(e => e.scrollIntoView({ block: 'center' }))
  const a = (await from.boundingBox())!, b = (await to.boundingBox())!
  await page.mouse.move(a.x + 12, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + 12, b.y + b.height / 2, { steps: 8 })
  await page.mouse.up()
}
async function check(page: Page, line: string) {
  await id(page, 'submit').click()
  await expect(page.getByText(line).first()).toBeVisible()
  await skipDialogue(page)
}

test('plays Chapter 10 from the call to the chapter-end page', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-10').click()
  await expect(page.getByRole('heading', { name: 'Agent Z, the storm is coming.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await page.getByRole('button', { name: /Crisis board/ }).first().click()

  // 10.1
  await expect(page.getByText(/^Everyone is talking about the storm/)).toBeVisible()
  await skipDialogue(page)
  const sort = { flare: 'seen', needles: 'seen', arrive: 'forecast', phones: 'forecast', dec1: 'old', strength: 'forecast' }
  // One card at a time: a wrong box gets a clue at once; a right box stays on screen until Next; Continue after the last one
  await id(page, 'sort-flare-old').click()
  await expect(page.getByText("Hmm. Did this already happen, or is it about later? Look for 'this morning'.").first()).toBeVisible()
  for (const [card, bucket] of Object.entries(sort)) {
    await id(page, `sort-${card}-${bucket}`).click()
    await expect(id(page, `card-${card}`)).toContainText('✓ Right')
    if (card === 'flare') await shot(page, 'sort-right')
    await id(page, 'fc-next').click()
  }
  await expect(page.getByText('All six cards are in the right boxes. Tap Continue.').first()).toBeVisible()
  await shot(page, 'sort')
  await skipDialogue(page)
  await id(page, 'submit').click()
  // NOVA explains the next step before it appears
  await expect(id(page, 'listen-first')).toBeVisible()
  await expect(page.getByText("Look at NAVIGATOR's card. Its whole plan uses data from December 1.").first()).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'listen-first')).toHaveCount(0)
  // One idea at a time: a wrong answer is answered at once and can be changed
  await id(page, 'skip-warn').click()
  await expect(page.getByText('If the storm is strong and nobody was warned, people could get hurt. And a warning costs very little.').first()).toBeVisible()
  const ideas: [string, 'do' | 'skip'][] = [['warn', 'do'], ['battery', 'do'], ['generators', 'do'], ['sats', 'do'], ['close', 'skip'], ['off', 'skip'], ['navigator', 'skip']]
  for (const [idea, choice] of ideas) {
    if (idea === 'off') await shot(page, 'prepare')
    await id(page, `${choice}-${idea}`).click()
    await id(page, 'fc-next').click()
  }
  await expect(page.getByText('Every idea is decided, and the strong-storm list is all green. Tap Check.').first()).toBeVisible()
  await skipDialogue(page)
  await solve(page, "Ready for a weak storm and a strong one, and nothing we can't take back. That's how you plan when nobody knows.")

  // 10.2: step by step, each tap answered at once
  await id(page, 'missed-mall').click()
  await expect(page.getByText("That one is already in NAVIGATOR's plan. Look for a place that isn't.").first()).toBeVisible()
  await id(page, 'missed-harbor').click(); await id(page, 'missed-water').click()
  await shot(page, 'spot')
  await skipDialogue(page)
  await id(page, 'submit').click()
  await expect(id(page, 'listen-first')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'on-mall').click()
  await expect(page.getByText('Does anyone get medical help or sleep there tonight? Look for a place where they do.').first()).toBeVisible()
  for (const place of ['hospital', 'harbor', 'shelter']) await id(page, `on-${place}`).click()
  // A finished step waits for Next
  await skipDialogue(page)
  await shot(page, 'grid-step-done')
  await id(page, 'grid-next').click()
  await skipDialogue(page)
  for (const place of ['water', 'radio']) await id(page, `on-${place}`).click()
  await skipDialogue(page)
  await id(page, 'grid-next').click()
  await skipDialogue(page)
  await expect(id(page, 'grid-meter')).toContainText('Used 9 of 10 · Left 1')
  // Using the last unit on the street lights leaves no spare power for tonight (checked at 20:00)
  await id(page, 'on-lights').click()
  await expect(id(page, 'grid-meter')).toContainText('Used 10 of 10 · Left 0')
  await shot(page, 'grid')
  await solve(page, 'Every place that has to stay on, stays on. Anything left over is our spare. It could save us tonight.')

  // 10.3: ITJJJ / ITTTJ / IToTT / ISSTL / SSLLL; the I plate is already down the left side.
  // The first plate is dragged; the rest are tapped, then placed with a tap (the fallback for players who cannot drag)
  const plates: [string, number, string][] = [['T1', 3, '01'], ['J', 3, '02'], ['T2', 3, '13'], ['S', 0, '31'], ['L', 3, '34']]
  for (const [plate, turns, cell] of plates) {
    for (let i = 0; i < turns; i++) await id(page, `turn-${plate}`).click()
    if (plate === 'T1') {
      // Grab the plate by its first square (top of the T after three turns) and drop it on the square
      // The box and the plates beside it are on screen together
      await id(page, 'cell-00').evaluate(e => e.scrollIntoView({ block: 'center' }))
      const box = (await id(page, `piece-${plate}`).locator('svg rect').first().boundingBox())!
      const to = (await id(page, `cell-${cell}`).boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 })
      await page.mouse.up()
      continue
    }
    await id(page, `piece-${plate}`).click()
    await id(page, `cell-${cell}`).click()
  }
  // A plate on the box turns where it lies; when it no longer fits it goes red, and turning on brings it back
  await id(page, 'turn-T1').click()
  await expect(id(page, 'cell-01')).toHaveAttribute('data-bad', 'true')
  await shot(page, 'tiles-red')
  for (let i = 0; i < 3; i++) await id(page, 'turn-T1').click()
  await expect(page.locator('[data-bad]')).toHaveCount(0)
  await shot(page, 'tiles')
  await solve(page, 'SHIELD FITTED. CONTROL BOX PROTECTED.')

  // 10.4: each crew's row is a queue. The new job dropped before the branches pushes them past 18:00
  await shot(page, 'schedule-start')
  await drag(page, id(page, 'job-harbor-gen'), id(page, 'job-trees'))
  await expect(id(page, 'job-trees')).toHaveAttribute('data-bad', 'late')
  if (shots) await page.waitForTimeout(400) // let the row finish sliding
  await shot(page, 'schedule-late')
  // Dropped on the other crew's row it goes back
  await drag(page, id(page, 'job-gen-check'), id(page, 'job-radios'))
  await expect(page.getByText('This is a Power crew job.')).toBeVisible()
  await check(page, 'One job finishes too late. Check the "by" time on each card.')
  await drag(page, id(page, 'job-trees'), id(page, 'tray'))
  await expect(id(page, 'tray').getByTestId('job-trees')).toBeVisible()
  // A tap only shows the job's details; it never moves the job
  await expect(id(page, 'job-trees')).toContainText('by 18')
  const left = await id(page, 'job-sirens').evaluate(e => (e as HTMLElement).style.left)
  await id(page, 'job-sirens').click(); await id(page, 'job-dishes').click()
  await expect(id(page, 'job-info')).toContainText('Cover the satellite dishes')
  expect(await id(page, 'job-sirens').evaluate(e => (e as HTMLElement).style.left)).toBe(left)
  await drag(page, id(page, 'job-sirens'), id(page, 'job-dishes'))
  await shot(page, 'schedule')
  await solve(page, 'Every must-do job is done before the storm. The extra jobs that fit will help tonight too.')

  // 10.5
  // 10.5: drag radio boxes from the tray onto masts; a box dragged back to the tray comes off
  for (const s of ['B', 'C', 'E']) await drag(page, id(page, 'box-0'), id(page, `spot-${s}`))
  await expect(id(page, 'radio-E')).toBeVisible()
  await drag(page, id(page, 'radio-E'), id(page, 'radio-tray'))
  await expect(id(page, 'radio-E')).toHaveCount(0)
  await expect(page.getByText('Boxes placed: 2 of 5')).toBeVisible()
  await check(page, 'A place on the map has no signal yet.')
  for (const s of ['G', 'K']) await drag(page, id(page, 'box-0'), id(page, `spot-${s}`))
  await shot(page, 'coverage')
  await solve(page, 'Every place has a signal, and the hospital and Harbor Field have two.')

  // 10.6: 1 0 2 / 0 3 1 / 1 1 0
  // All three shadows show from the start. A wrong block is taken off with Take.
  const heights = [[1, 0, 2], [0, 3, 1], [1, 1, 0]]
  const tapCol = (r: number, c: number) => id(page, `col-${r}${c}`).dispatchEvent('click')
  await shot(page, 'views-start')
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let h = 0; h < heights[r][c]; h++) await tapCol(r, c)
  await tapCol(0, 1)
  await expect(id(page, 'col-01')).toHaveAttribute('data-wrong', 'true')
  await expect(id(page, 'back-1-2')).toHaveAttribute('data-state', 'in')
  await shot(page, 'views-wrong')
  await check(page, 'Some blocks are outside the outline on the floor, or a square inside it is empty.')
  await id(page, 'tool-take').click(); await tapCol(0, 1)
  await shot(page, 'views')
  await solve(page, 'All three shadows fit. The spare stand is ready if something breaks tonight.')

  // 10.7
  for (const k of '134387') await id(page, `key-${k}`).click()
  await check(page, 'AUTHORIZED. GLOBAL INTEGRATION PROTOCOL PAUSED.')
  await id(page, 'rules-start').click()
  // One rule at a time: NAVIGATOR's own goal fails its test, a better one passes, then Next rule
  await expect(id(page, 'rule-goal-plan')).toContainText('NAVIGATOR')
  await check(page, 'That test went wrong. Read what happened, then pick a different setting and test it again.')
  await expect(id(page, 'test-harbor')).toContainText('Harbor Field waited.')
  await id(page, 'rule-goal-safe').click()
  await expect(id(page, 'rule-goal-safe')).toContainText('YOUR CHANGE')
  await id(page, 'submit').click()
  await expect(id(page, 'test-harbor')).toContainText('Passed')
  await shot(page, 'rules-passed')
  await expect(id(page, 'submit')).toHaveText('Next rule')
  await id(page, 'submit').click()
  for (const [rule, option] of Object.entries({ warn: 'alone', switch: 'ask', log: 'never', more: 'ask', sure: 'say', end: 'over' })) {
    await id(page, `rule-${rule}-${option}`).click()
    await id(page, 'submit').click()
    await expect(id(page, 'submit')).toHaveText('Next rule')
    await id(page, 'submit').click()
  }
  await id(page, 'rule-pause-yes').click()
  await shot(page, 'rules')
  await solve(page, 'ALL TESTS PASSED. NEW RULES SENT TO NAVIGATOR.')

  // 10.8: switch every city off, fix it later
  await expect(id(page, 'crisis-board')).toContainText('None (the street lights can be switched off)')
  await id(page, 'next-round').click()
  await expect(page.getByText('18:00. THE STORM HAS ARRIVED. IT IS STRONG.')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'ask-nova').click(); await skipDialogue(page)
  await id(page, 'opt-off').click(); await skipDialogue(page)
  await expect(id(page, 'crisis-board')).toContainText('Cities switched off')
  await shot(page, 'night')
  for (const pick of ['lights', 'stand', 'radios', 'until', 'undo']) {
    await id(page, 'next-round').click(); await skipDialogue(page)
    // 02:00: the alert card asks NAVIGATOR's question, so the yes/no options make sense
    if (pick === 'until') await expect(page.getByText('"Can I control all the traffic lights, until further notice?"')).toBeVisible()
    await id(page, `opt-${pick}`).click(); await skipDialogue(page)
  }
  await check(page, "Not everything is fixed yet. Look at the Crisis board for what's still wrong.")
  await id(page, 'fix-dark').click(); await skipDialogue(page)
  await id(page, 'submit').click()
  await expect(page.getByText('05:00. THE WIND IS DROPPING.').first()).toBeVisible()
  // 05:00 waits for the player; then the dawn plays while NOVA talks, and the answer box appears after her last line
  await skipDialogue(page)
  await expect(id(page, 'five')).toBeVisible()
  await shot(page, 'five')
  await id(page, 'wait-morning').click()
  await expect(id(page, 'dawn')).toBeVisible()
  await expect(id(page, 'answer')).toHaveCount(0)
  await page.waitForTimeout(shots ? 5000 : 0)
  await shot(page, 'dawn')
  await skipDialogue(page)
  await id(page, 'answer').fill('They set the rules and check the facts.')
  await shot(page, 'debrief')
  await id(page, 'submit').click()
  await expect(page.getByText("Thank you. Here's what I think: a good AI commander doesn't have to be smarter than the AI.")).toBeVisible()
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText('Storm night').first()).toBeVisible()
  await id(page, 'rewards-ok').click()

  // The ending call, then the report
  await expect(page.getByText('Commander, I followed your rules all night. Next time, I will say how sure I am.')).toBeVisible()
  const last = page.getByText(/^One more thing\. A reward for our new commander/)
  for (let i = 0; i < 20 && !(await last.count()); i++) await id(page, 'dialogue-forward').click()
  await id(page, 'open-report').click()
  await expect(page.getByRole('heading', { name: /Mission 10 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the car' })).toBeVisible()
  // No next mission: the reward card shows a wrapped present and where to look
  await expect(id(page, 'reward-card')).toContainText('where you work hard every day')
  await shot(page, 'complete')
  // Back in the car the Crisis board stops flashing and says all is well
  await page.getByRole('button', { name: 'Back to the car' }).click()
  await expect(id(page, 'board-clear')).toContainText('ALL CLEAR')
  await expect(id(page, 'board-alarm')).toHaveCount(0)
  await shot(page, 'car-clear')
})
