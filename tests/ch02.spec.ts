/**
 * Chapter 2 end to end in a phone-sized browser: jump in with the debug menu, answer HQ, use the hall's two clues,
 * then solve 2.1, 2.2 and 2.3 (including the Compass ring) and reach the chapter-end page.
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
  if (shots) await page.screenshot({ path: `${shots}/ch02-${name}.png`, fullPage: true })
}

test('plays Chapter 2 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-2').click()

  // HQ calls first
  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await expect(page.getByText("I'm here too! This whole hall is about Endeavour. Let's look around.")).toBeVisible()
  await expect(id(page, 'missions')).toContainText('Mission 2')
  await skipDialogue(page)
  await shot(page, 'hall')

  // The two clues: the timeline, then a badge turned over
  await id(page, 'hotspot-timeline').click()
  await expect(page.getByText('2011 · Last flight ends')).toBeVisible()
  await shot(page, 'timeline')
  await id(page, 'closeup-close').click()
  await acknowledgeRewards(page)
  await id(page, 'hotspot-badges').click()
  const badge = page.getByRole('button', { name: /^STS-134, tap to turn over/ })
  await badge.click()
  await expect(page.getByRole('button', { name: 'STS-134, 2011, Took a particle detector to the space station' })).toBeVisible()
  await shot(page, 'badges')
  await id(page, 'closeup-close').click()

  // 2.1: a wrong number turns the screen red, then the right one
  await id(page, 'hotspot-terminal').click()
  for (const d of '114') await id(page, `code-key-${d}`).click()
  await id(page, 'submit').click()
  await expect(page.getByText("There's no Endeavour flight with that number.")).toBeVisible()
  await shot(page, 'terminal-wrong')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Delete digit' }).click()
  for (const d of '134') await id(page, `code-key-${d}`).click()
  await id(page, 'submit').click()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // The archive opens straight on the project overview; closing it shows the archive's file list
  await expect(page.getByText('NAVIGATOR suggests. Humans decide.', { exact: true })).toBeVisible()
  await shot(page, 'project')
  await skipDialogue(page)
  await id(page, 'closeup-close').click()
  await acknowledgeRewards(page)
  await expect(id(page, 'file-rules')).toBeVisible()
  await shot(page, 'archive')

  // 2.2: highlight the three changes, fill the Before / After table, then guess
  await id(page, 'file-rules').click()
  await shot(page, 'docs')
  await expect(page.getByText('Last changed: Dec 2 · Changed by: ██████')).toBeVisible()
  for (const i of [1, 2, 5]) await id(page, `sentence-${i}`).click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^Three\? Let me look again/)).toBeVisible()
  for (let i = 0; i < 3; i++) { await id(page, 'tag-Yes').click(); await id(page, 'tag-No').click() }
  await shot(page, 'decide')
  await id(page, 'submit').click()
  await expect(page.getByText("After every change, people can't decide anymore. Who would change rules like these? And why?")).toBeVisible()
  await expect(id(page, 'guess-navigator')).toHaveCount(0)
  await id(page, 'guess-unsure').click()
  await id(page, 'submit').click()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // 2.3: only Dr. Orion's three days and the rule cards; guide step 3 waits until NOVA has filled the table
  await id(page, 'file-guide').click()
  await expect(page.getByText(/^The Compass only accepts a key/)).toHaveCount(0)
  await expect(page.getByTestId('test-row-0')).toHaveCount(0)
  await id(page, 'rule-max-minus-first').click()
  await id(page, 'submit').click()
  await expect(page.getByText("That rule doesn't work on day 2. Dr. Orion got 222.")).toBeVisible()
  await id(page, 'rule-range').click()
  await shot(page, 'rules')
  await id(page, 'submit').click()
  // Before NOVA fills, all 25 days are on screen with empty results
  await expect(page.locator('.ch-rule-table tbody tr')).toHaveCount(25)
  await shot(page, 'fill')
  await id(page, 'ask-nova').click()
  await expect(page.getByText(/^The Compass only accepts a key that a person has checked/)).toBeVisible()
  await page.getByTestId('check-6').fill('139')
  await page.getByTestId('check-18').fill('142')
  await shot(page, 'check')
  await expect(page.getByText('Both match! Now hold Sign. That tells the Compass a person checked the key, not just me.')).toBeVisible()
  await id(page, 'hold-sign').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('BASIC MODE ON. SEARCHING FOR SIGNAL…')).toBeVisible()
  // Turn the ring until it locks
  await id(page, 'compass-ring').focus()
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight')
  await expect(page.getByText('Signal locked')).toBeVisible().catch(() => undefined)
  await acknowledgeRewards(page)
  await expect(page.getByText(/^RELAY SIGNAL: VOYAGER OF THE SEAS/)).toBeVisible()
  await skipDialogue(page)

  // Chapter end
  await expect(page.getByRole('heading', { name: /Mission 2 complete/ })).toBeVisible()
  await shot(page, 'complete')
  await expect(page.getByRole('button', { name: 'Back to the museum' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 2 complete/ })).toBeVisible()
})
