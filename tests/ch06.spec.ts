/**
 * Chapter 6 end to end in a phone-sized browser: the call, the old town, 6.1 from the Compass in Items (not been to
 * the theatre yet, then back from it; a right note marked wrong, then the right marks), 6.2 in the same screen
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
/** Drag a log page to a position (0-based) in the list. */
async function dragTo(page: Page, piece: string, index: number) {
  await page.locator('.ch-reorder').scrollIntoViewIfNeeded()
  const from = (await id(page, `piece-${piece}`).boundingBox())!
  const to = (await page.locator(`.ch-reorder li[data-index="${index}"]`).boundingBox())!
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y + from.height / 2 + (to.y > from.y ? 12 : -12), { steps: 3 })
  await page.mouse.move(to.x + 40, to.y + to.height / 2, { steps: 10 })
  await page.mouse.up()
}
async function order(page: Page) {
  return page.locator('.ch-reorder [data-testid^="piece-"]').evaluateAll(els => els.map(e => e.getAttribute('data-testid')!.slice(6)))
}

test('plays Chapter 6 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug')
  await id(page, 'debug-menu').click()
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
  await expect(page.getByText(/^TIME SIGNAL FOUND: THE OLD THEATRE/)).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveCount(0)
  await shot(page, 'visit')
  await id(page, 'visit-later').click()
  await expect(page.getByText(/^Then let's go and look!/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'visit-yes').click()
  await expect(page.getByText(/^Great! Did you see the sign/)).toBeVisible()
  await skipDialogue(page)

  // Note 2 marked wrong by mistake: NOVA names it
  for (const [note, mark] of [['finished', 'right'], ['rubio', 'wrong'], ['opening', 'wrong'], ['sixty', 'right']]) await id(page, `note-${note}-${mark}`).click()
  await expect(id(page, 'note-rubio-wrong')).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'notes')
  await id(page, 'submit').click()
  await expect(page.getByText('Hmm, the sign agrees with note 2. Read it again.')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'note-rubio-right').click()
  await id(page, 'submit').click()
  await expect(page.getByText('TIME RECORD CORRECTED.')).toBeVisible()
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
  await expect(page.getByText('TIME CRYSTAL UNLOCKED. INTEGRITY KEY. VALUE 7. ID 5C-9.')).toBeVisible()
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
  await skipDialogue(page)
  await acknowledgeRewards(page)

  await expect(page.getByRole('heading', { name: /Mission 6 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the old town' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 6 complete/ })).toBeVisible()
})
