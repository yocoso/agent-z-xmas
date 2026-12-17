/**
 * Chapter 6 end to end in a phone-sized browser: the call, the old town, 6.1 from the Compass in Items (a year that
 * only matches, asking NAVIGATOR, not been to the theatre yet, the backup file, the report, the records, a wrong key,
 * then the right one), 6.2 in the same screen
 * (a wrong order, then the project log in order by dragging), the calendar choice and the chapter-end page.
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
async function acknowledgeRewards(page: Page) {
  if (await id(page, 'rewards-ok').isVisible()) await id(page, 'rewards-ok').click()
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/ch06-${name}.png`, fullPage: true })
}
/**
 * Drag a log page to a position (0-based) in the list. The pages differ in height and the list reorders while
 * dragging, so the drop point is just inside the target row's edge nearest the start: that edge does not move.
 */
async function dragTo(page: Page, piece: string, index: number) {
  await page.locator('.ch-reorder').scrollIntoViewIfNeeded()
  const from = (await id(page, `piece-${piece}`).boundingBox())!
  const to = (await page.locator(`.ch-reorder li[data-index="${index}"]`).boundingBox())!
  const down = to.y > from.y
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y + from.height / 2 + (down ? 12 : -12), { steps: 3 })
  await page.mouse.move(to.x + 40, down ? to.y + to.height - 6 : to.y + 6, { steps: 10 })
  await page.mouse.up()
}
async function order(page: Page) {
  return page.locator('.ch-reorder [data-testid^="piece-"]').evaluateAll(els => els.map(e => e.getAttribute('data-testid')!.slice(6)))
}

test('plays Chapter 6 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-6').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await expect(id(page, 'missions')).toContainText('Mission 6')
  await shot(page, 'oldtown')

  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText(/^TIME CRYSTAL\. HISTORICAL AUTHENTICATION/)).toBeVisible()
  await skipDialogue(page)
  await expect(page.getByText('Year: ????')).toBeVisible()
  await expect(id(page, 'submit')).toHaveText('Try this year')
  // NOVA's year matches a record, but does not authenticate
  await id(page, 'year-input').fill('1874')
  await shot(page, 'claim')
  await id(page, 'submit').click()
  await expect(page.getByText(/^HISTORICAL RECORD MATCHED/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'ask-navigator').click()
  await expect(page.getByText(/^My record is about the opening ceremony in 1992/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'ask-go').click()
  await expect(page.getByText(/^Good idea\./)).toBeVisible()
  await skipDialogue(page)

  // Back to the record to read it again, then on to the theatre once more
  await id(page, 'visit-back').click()
  await expect(page.getByText(/^TIME CRYSTAL\. HISTORICAL AUTHENTICATION/)).toBeVisible()
  await skipDialogue(page)
  await expect(page.getByText('Year: ????')).toBeVisible()
  await id(page, 'ask-go').click()
  await skipDialogue(page)

  // Not been yet, then the family can't see the sign: the backup file opens
  await expect(id(page, 'submit')).toHaveCount(0)
  await shot(page, 'visit')
  await id(page, 'visit-later').click()
  await expect(page.getByText(/^Then let's go and look!/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'visit-picture').click()
  await expect(page.getByText(/^That's okay\. The Compass has a backup file/)).toBeVisible()
  await skipDialogue(page)
  await expect(page.getByText('After years of restoration, the theatre opened again in 1992.')).toBeVisible()

  // The record can be read again on the later steps
  await id(page, 'record-again').click()
  await expect(page.getByText('Event: Opening Ceremony')).toBeVisible()
  await shot(page, 'record-again')
  await id(page, 'record-again').click()

  // The report: "yes" first, then "no"
  await id(page, 'report-opened').fill('1874')
  await id(page, 'report-reopened').fill('1992')
  await id(page, 'unique-yes').click()
  await shot(page, 'report')
  await id(page, 'submit').click()
  await expect(page.getByText(/^If yes, which year\?/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'unique-no').click()
  await expect(id(page, 'unique-no')).toHaveAttribute('aria-pressed', 'true')
  await id(page, 'submit').click()
  await expect(page.getByText('EVIDENCE REVIEW COMPLETE. ORIGINAL EVENT CANNOT BE UNIQUELY IDENTIFIED.')).toBeVisible()
  await skipDialogue(page)

  // The backup records, then the decoder
  await id(page, 'digits-a').fill('84')
  await id(page, 'digits-b').fill('92')
  await expect(page.locator('.ch-ra-digits').first()).toHaveText('Year: 1874')
  await shot(page, 'restore')
  await id(page, 'submit').click()
  await expect(page.getByText('RECORDS RESTORED. TIME DECODER UNLOCKED.')).toBeVisible()
  await skipDialogue(page)
  await expect(page.locator('.ch-ra-matrix tbody tr')).toHaveCount(10)
  await id(page, 'cell-1-8').click()
  await expect(id(page, 'cell-1-8')).toHaveAttribute('aria-pressed', 'true')
  await id(page, 'key-input').fill('pydt')
  await expect(id(page, 'key-input')).toHaveValue('PYDT')
  await shot(page, 'decode')
  await id(page, 'submit').click()
  await expect(page.getByText(/^AUTHENTICATION FAILED\./)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'key-input').fill('DTPY')
  await id(page, 'submit').click()
  await expect(page.getByText('AUTHENTICATION SUCCESSFUL. TIME CRYSTAL RECOVERED.')).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // 6.2: a wrong order first, then drag the pages into place
  await expect(page.locator('.ch-reorder li')).toHaveCount(6)
  await shot(page, 'log-start')
  await id(page, 'submit').click()
  await expect(page.getByText(/^Not quite\. Page 1 is in the wrong place/)).toBeVisible()
  await skipDialogue(page)
  const want = ['rules', 'ask', 'refused', 'split', 'down', 'lost']
  for (let i = 0; i < want.length; i++) if ((await order(page))[i] !== want[i]) await dragTo(page, want[i], i)
  await expect.poll(() => order(page)).toEqual(want)
  await shot(page, 'log-done')
  await id(page, 'submit').click()
  await expect(page.getByText('PROJECT LOG RESTORED.')).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // Which clue has the same time: a wrong pick, then the calendar
  await expect(id(page, 'choice-calendar')).toContainText('DS 07:00')
  await shot(page, 'which-clue')
  await id(page, 'choice-route').click()
  await expect(page.getByText(/doesn't say December 18/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'choice-calendar').click()
  await expect(page.getByText(/^Yes! Dr\. Orion's calendar/)).toBeVisible()
  await expect(id(page, 'open-report')).toHaveCount(0)
  // Up to the last line; the button under it opens the chapter-end page
  while (!(await id(page, 'open-report').count())) await id(page, 'dialogue-forward').click()
  await expect(page.getByText(/Let's keep it in the journal\./)).toBeVisible()
  await shot(page, 'last-line')
  await id(page, 'open-report').click()
  await acknowledgeRewards(page)

  await expect(page.getByRole('heading', { name: /Mission 6 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the old town' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 6 complete/ })).toBeVisible()
})
