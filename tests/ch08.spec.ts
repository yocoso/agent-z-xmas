/**
 * Chapter 8 end to end in a phone-sized browser: the call, the cabin, 8.1 on the relay screen (the Day 3 send queue,
 * a few cards, ending the talk), 8.2 from the Compass (pairs, possible cubes, turning the key) and the chapter end.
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
/** Forward to NOVA's last line, where a held puzzle's button wakes up. */
async function toLastLine(page: Page) {
  while (await id(page, 'submit').isDisabled()) await id(page, 'dialogue-forward').click()
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/ch08-${name}.png`, fullPage: true })
}

test('plays Chapter 8 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-8').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await expect(id(page, 'missions')).toContainText('Mission 8')
  await shot(page, 'cabin')

  // 8.1: questions, then one offer (Day 3 sharing defaults to yes, so the summary is already picked), then the end
  await id(page, 'hotspot-tv').click()
  await expect(page.getByText(/^Good morning, Agent Z\. The solar storm forecast/)).toBeVisible()
  await expect(id(page, 'card-why')).toHaveCount(0)
  await expect(id(page, 'talk-board')).toHaveCount(0)
  await expect(page.getByLabel("NAVIGATOR's offer")).toHaveCount(0)
  await skipDialogue(page)
  await expect(id(page, 'choice-send')).toHaveCount(0)
  // Step 1: only the questions
  await expect(id(page, 'card-all')).toHaveCount(0)
  await expect(id(page, 'card-end')).toHaveCount(0)
  await expect(id(page, 'submit')).toHaveCount(0)
  for (const card of ['why', 'approve', 'proof']) { await id(page, `card-${card}`).click(); await skipDialogue(page) }
  await id(page, 'card-sure').click()
  await expect(page.getByText('How sure are you about the storm?').last()).toBeVisible()
  await id(page, 'dialogue-forward').click()
  await expect(page.getByText('My forecast is confidential. You can trust it.')).toBeVisible()
  await skipDialogue(page)
  // Step 2: the answers instead of the questions, then pick an offer and confirm it
  await expect(id(page, 'card-why')).toHaveCount(0)
  await expect(id(page, 'ask-summary')).toContainText("It won't say.")
  await expect(id(page, 'ask-summary')).toContainText("DEEP STAR's power is still on.")
  await expect(id(page, 'card-summary')).toHaveAttribute('aria-pressed', 'true')
  await expect(id(page, 'submit')).toHaveText('Confirm offer')
  await expect(id(page, 'submit')).toBeEnabled()
  await id(page, 'card-all').click()
  await expect(id(page, 'card-summary')).toHaveAttribute('aria-pressed', 'false')
  await id(page, 'card-summary').click()
  await expect(id(page, 'card-summary')).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'offer')
  await id(page, 'submit').click()
  await expect(page.getByText("I'll share a summary of our notes, but not the crystal records.").last()).toBeVisible()
  await id(page, 'dialogue-forward').click()
  await expect(page.getByText(/^A summary is a start/)).toBeVisible()
  await skipDialogue(page)
  // Step 3: the board and the end card
  await expect(id(page, 'card-summary')).toHaveCount(0)
  await expect(id(page, 'talk-board')).toContainText("DEEP STAR's air system is set for one person.")
  await expect(id(page, 'talk-board')).toContainText("It won't say.")
  await expect(id(page, 'submit')).toHaveCount(0)
  await shot(page, 'talk')
  await id(page, 'card-end').click()
  await expect(page.getByText("That's all for now. Goodbye, NAVIGATOR.")).toBeVisible()
  await id(page, 'dialogue-forward').click()
  await id(page, 'dialogue-forward').click()
  await expect(page.getByText('We found out two things about DEEP STAR, and the crystal records stayed here.')).toBeVisible()
  await expect(id(page, 'solved-banner')).toBeVisible()
  await expect(id(page, 'submit')).toHaveText('Continue')
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText("NAVIGATOR's request").first()).toBeVisible()
  await id(page, 'rewards-ok').click()
  await skipDialogue(page)

  // 8.2: pairs (one wrong first), possible cubes, then turning the key
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('CRYSTALS LOCKED. FOLD THE KEY TO UNLOCK THEM.')).toBeVisible()
  await skipDialogue(page)
  // Step 1, with NOVA's example pair already in (it cannot be removed)
  await expect(id(page, 'key-step')).toHaveText('Step 1 of 3: Find the faces that end up opposite each other.')
  await expect(id(page, 'example-pair')).toBeVisible()
  await expect(page.getByText('Your pairs (1 of 3)')).toBeVisible()
  await expect(id(page, 'unpair-0')).toHaveCount(0)
  await expect(id(page, 'submit-note')).toHaveText('Pair up all six faces first.')
  await id(page, 'face-TIME').click()
  await expect(page.getByText('Now tap the face across from TIME.')).toBeVisible()
  await id(page, 'face-MOON').click()
  await id(page, 'face-SUN').click(); await id(page, 'face-STAR').click()
  await expect(page.getByText('Your pairs (3 of 3)')).toBeVisible()
  await shot(page, 'pairs')
  await id(page, 'submit').click()
  await expect(page.getByText(/^Not quite\. One of your pairs touches/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'unpair-2').click()
  await id(page, 'unpair-1').click()
  for (const [a, b] of [['TIME', 'STAR'], ['SUN', 'MOON']]) { await id(page, `face-${a}`).click(); await id(page, `face-${b}`).click() }
  await id(page, 'submit').click()
  await expect(page.getByText('OPPOSITE FACES CONFIRMED.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'key-step')).toHaveText('Step 2 of 3: Which cubes can this key make?')
  await id(page, 'view-a').click()
  await id(page, 'view-c').click()
  await shot(page, 'views')
  await id(page, 'submit').click()
  await expect(page.getByText('VIEWS CONFIRMED.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveText('Lock the key')
  await shot(page, 'turn-start')
  await id(page, 'roll-right').click()
  await id(page, 'roll-up').click()
  await expect(page.getByRole('img', { name: /^Cube: EARTH on top/ })).toBeVisible()
  for (let i = 0; i < 4 && !(await page.getByRole('img', { name: /^Cube: EARTH on top, TIME in front/ }).count()); i++) await id(page, 'roll-left').click()
  await expect(page.getByRole('img', { name: 'Cube: EARTH on top, TIME in front, SUN on the right' })).toBeVisible()
  await shot(page, 'turn-done')
  await id(page, 'submit').click()
  await expect(page.getByText('KEY ACCEPTED. CRYSTALS UNLOCKED.')).toBeVisible()
  await expect(id(page, 'submit')).toHaveText('See the mission report')
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText('Folded key').first()).toBeVisible()
  await id(page, 'rewards-ok').click()

  await expect(page.getByRole('heading', { name: /Mission 8 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the cabin' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 8 complete/ })).toBeVisible()
})
