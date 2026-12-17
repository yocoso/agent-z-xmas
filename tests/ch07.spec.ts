/**
 * Chapter 7 end to end in a phone-sized browser: the call, the bay, 7.1 from the Compass in Items (not been yet,
 * then "we couldn't go" and the observation card), 7.2 in the same screen (the goal, Plan A day by day, clashing
 * rules, NOVA asking first, Plan C), the crystal, the plan file and the chapter-end page.
 */
import { expect, test, type Page } from '@playwright/test'

const id = (page: Page, testId: string) => page.getByTestId(testId)
const shots = process.env.SHOTS

async function skipDialogue(page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await page.locator('[data-testid^="choice-"]').count()) return
    if (await id(page, 'open-report').count()) return
    const forward = id(page, 'dialogue-forward')
    if (!(await forward.count()) || !(await forward.isEnabled())) return
    await forward.click()
  }
}
async function acknowledgeRewards(page: Page) {
  if (await id(page, 'rewards-ok').isVisible()) await id(page, 'rewards-ok').click()
}
/** Step day by day to the last day (there is no skip button). */
async function nextDays(page: Page) {
  while (await id(page, 'next-day').count()) {
    await id(page, 'next-day').click()
    // After the last day, stop: the caller reads what NOVA says about it
    if (await id(page, 'next-day').count()) await skipDialogue(page)
  }
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/ch07-${name}.png`, fullPage: true })
}

test('plays Chapter 7 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-7').click()

  await expect(page.getByRole('heading', { name: 'Merry Christmas, Agent Z!' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await expect(id(page, 'missions')).toContainText('Mission 7')
  await shot(page, 'bay')

  // 7.1: not been yet, then "we couldn't go" and the card
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('LIFE CRYSTAL. SEA OBSERVATION NEEDED.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveCount(0)
  await id(page, 'visit-later').click()
  await expect(page.getByText(/^Then have fun out there!/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'visit-picture').click()
  await expect(page.getByText(/^That's okay\. The Compass has a picture of a reef/)).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveText('Send to the Star Compass')
  await expect(id(page, 'submit')).toBeDisabled()
  await id(page, 'pick-smallfish').click()
  await id(page, 'pick-urchins').click()
  await id(page, 'pick-together').click()
  await expect(id(page, 'submit')).toBeDisabled()
  await expect(id(page, 'submit-note')).toHaveText('Pick an answer for: Where were they?')
  await shot(page, 'card-missing')
  await id(page, 'pick-rocks').click()
  await expect(id(page, 'submit-note')).toHaveCount(0)
  await expect(id(page, 'pick-urchins')).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'card')
  await id(page, 'submit').click()
  await expect(page.getByText('OBSERVATION SAVED. REEF MODEL READY.')).toBeVisible()
  await expect(id(page, 'rewards-ok')).toHaveCount(0)
  // The card stays, solved; Continue waits for NOVA's last line
  await expect(id(page, 'solved-banner')).toContainText('You told the Star Compass what you really saw in the sea.')
  await expect(id(page, 'submit')).toHaveText('Continue')
  await expect(id(page, 'submit')).toBeDisabled()
  await expect(id(page, 'submit-note')).toHaveText('Listen to the rest first. Tap › to go on.')
  await shot(page, 'card-wait')
  await expect(id(page, 'pick-turtle')).toBeDisabled()
  while (await id(page, 'submit').isDisabled()) await id(page, 'dialogue-forward').click()
  await expect(id(page, 'submit-note')).toHaveCount(0)
  await shot(page, 'card-done')
  await id(page, 'submit').click()
  await expect(page.getByText("Agent Z's sea notes").first()).toBeVisible()
  await acknowledgeRewards(page)
  await expect(page.getByText(/^The Compass used your notes/)).toBeVisible()
  await skipDialogue(page)

  // 7.2: the goal, then Plan A day by day
  await expect(id(page, 'submit')).toHaveText('Send to NOVA')
  await shot(page, 'goal')
  await id(page, 'submit').click()
  await expect(page.getByText('Goal received: protect the small fish. Thinking...')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'reef-plan')).toContainText('Plan A')
  await expect(id(page, 'submit')).toHaveCount(0)
  for (let d = 1; d <= 3; d++) { await id(page, 'next-day').click(); await skipDialogue(page) }
  await expect(id(page, 'reef-day')).toContainText('Day 3')
  await expect(id(page, 'skip-days')).toHaveCount(0)
  await expect(id(page, 'bar-algae')).toHaveClass(/ch-reef-low/)
  await shot(page, 'day3')
  await nextDays(page)
  await expect(page.getByText(/^Day 10: only 7 small fish left/)).toBeVisible()
  await skipDialogue(page)

  // Rules: 1 and 2 clash; rule 4 asks first, "no" gives Plan C
  await expect(id(page, 'submit')).toHaveText('Update rules')
  await id(page, 'rule-r1').click()
  await id(page, 'rule-r2').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^Rule 1 says move away whatever eats/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'rule-r1').click()
  await id(page, 'rule-r2').click()
  await id(page, 'rule-r4').click()
  await shot(page, 'rules')
  await id(page, 'submit').click()
  await expect(page.getByText(/^Rule 4 says I have to ask you first/)).toBeVisible()
  await id(page, 'choice-no').click()
  await expect(page.getByText(/^Plan C: build more hiding places/).first()).toBeVisible()
  await skipDialogue(page)
  await nextDays(page)
  await expect(page.getByText(/^Day 10: everybody is above the safe line/)).toBeVisible()
  // The crystal card waits until the story has been heard
  await expect(id(page, 'rewards-ok')).toHaveCount(0)
  await expect(id(page, 'solved-banner')).toContainText('Plan C kept every living thing above its safe line')
  await expect(id(page, 'submit')).toHaveText('See the mission report')
  await expect(id(page, 'submit')).toBeDisabled()
  // Forward to NOVA's last line: the button wakes up there
  while (await id(page, 'submit').isDisabled()) await id(page, 'dialogue-forward').click()
  await expect(page.getByText(/Let's keep it in the journal\./)).toBeVisible()
  await shot(page, 'day10')
  await id(page, 'submit').click()
  await expect(page.getByText('LIFE crystal').first()).toBeVisible()
  await shot(page, 'crystal')
  await acknowledgeRewards(page)

  await expect(page.getByRole('heading', { name: /Mission 7 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the bay' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 7 complete/ })).toBeVisible()
})
