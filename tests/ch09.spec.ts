/**
 * Chapter 9 end to end in a phone-sized browser: the call, 9.1 from the Compass (a wrong order, the top two layers,
 * TIME underneath), straight into 9.2 (questions, the challenge, a wrong answer, the key), Dr. Orion's call in the
 * cabin and the chapter-end page.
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
  if (shots) await page.screenshot({ path: `${shots}/ch09-${name}.png`, fullPage: true })
}
async function place(page: Page, layer: string, slot: number) {
  await id(page, `layer-${layer}`).click()
  await id(page, `slot-${slot}`).click()
}

test('plays Chapter 9 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug')
  await id(page, 'debug-menu').click()
  await id(page, 'debug-start-9').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await expect(id(page, 'missions')).toContainText('Mission 9')

  // 9.1 step 1: a wrong order, then Dr. Orion's order
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('THREE CRYSTALS DETECTED. ALIGN THE LAYERS.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'layers-step')).toHaveText('Step 1 of 3: Which layer goes on top?')
  await expect(id(page, 'submit-note')).toHaveText('Put a layer in every slot first.')
  await place(page, 'EARTH', 0); await place(page, 'TIME', 1); await place(page, 'LIFE', 2)
  await expect(id(page, 'layers-clue')).toContainText('the third goes before the first')
  await expect(id(page, 'layers-clue')).toContainText('EARTH → TIME → LIFE')
  await shot(page, 'order')
  await id(page, 'submit').click()
  await expect(page.getByText('ORDER INCORRECT.')).toBeVisible()
  await skipDialogue(page)
  await place(page, 'LIFE', 0); await place(page, 'EARTH', 1); await place(page, 'TIME', 2)
  await id(page, 'submit').click()
  await expect(page.getByText('ORDER ACCEPTED: LIFE, EARTH, TIME.')).toBeVisible()
  await skipDialogue(page)

  // Step 2: only Turn, LIFE fixed; a failed Check marks the squares off the dotted line, then the right turn
  await expect(id(page, 'layers-step')).toHaveText('Step 2 of 3: Line up the top two layers.')
  await expect(id(page, 'turn-TIME')).toHaveCount(0)
  await expect(id(page, 'flip-EARTH')).toHaveCount(0)
  await expect(id(page, 'turn-LIFE')).toBeDisabled()
  await expect(id(page, 'layers-target')).toBeVisible()
  await id(page, 'submit').click()
  await expect(page.getByText("Not yet. The red squares don't match the dotted line. Turn EARTH and try again.")).toBeVisible()
  await expect(id(page, 'checklist')).toContainText('✗ Squares off the dotted line')
  await expect(page.locator('[data-testid^="miss-"]').first()).toBeVisible()
  await shot(page, 'pair-wrong')
  await id(page, 'turn-EARTH').click()
  await expect(page.locator('[data-testid^="miss-"]')).toHaveCount(0)
  await id(page, 'turn-EARTH').click()
  await id(page, 'submit').click()
  await expect(page.getByText('TOP LAYERS ALIGNED.')).toBeVisible()
  await skipDialogue(page)

  // Step 3: TIME underneath; the top two are locked
  await expect(id(page, 'layers-step')).toHaveText('Step 3 of 3: Put TIME underneath and make one loop.')
  await expect(id(page, 'turn-LIFE')).toBeDisabled()
  await id(page, 'turn-TIME').click()
  await id(page, 'submit').click()
  await expect(page.getByText('ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.')).toBeVisible()
  await expect(id(page, 'checklist')).not.toContainText('✗')
  await shot(page, 'loop')
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText('Crystal order').first()).toBeVisible()
  await id(page, 'rewards-ok').click()

  // 9.2: two questions, the challenge, then the key
  await expect(page.getByText('Two callers, and both say they are Dr. Orion.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveCount(0)
  await expect(id(page, 'challenge')).toBeDisabled()
  await id(page, 'ask-badge').click(); await skipDialogue(page)
  await id(page, 'ask-card').click(); await skipDialogue(page)
  await expect(id(page, 'caller-caller2')).toContainText('Six. It says Team Lead')
  await shot(page, 'ask')
  await id(page, 'challenge').click()
  await expect(page.getByText('Compass, make a new challenge.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'caller-caller1')).toContainText('Challenge: SUN')
  await expect(id(page, 'caller-caller2')).toContainText('Challenge: TIME')
  await expect(page.getByRole('img', { name: 'Cube: EARTH on top, TIME in front, SUN on the right' })).toBeVisible()
  await expect(id(page, 'submit-note')).toHaveText('Pick a symbol and a caller.')
  await id(page, 'symbol-SUN').click(); await id(page, 'pick-caller1').click()
  await id(page, 'submit').click()
  await expect(page.getByText('RESPONSE DOES NOT MATCH THE KEY.')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'roll-right').click(); await id(page, 'roll-up').click()
  await expect(page.getByRole('img', { name: 'Cube: MOON on top, LIFE in front, TIME on the right' })).toBeVisible()
  await id(page, 'symbol-TIME').click(); await id(page, 'pick-caller2').click()
  await shot(page, 'challenge')
  await id(page, 'submit').click()
  await expect(page.getByText('RESPONSE MATCHES. CALLER 2 VERIFIED.')).toBeVisible()
  await expect(id(page, 'submit')).toHaveText('Continue')
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText('Dr. Orion verified').first()).toBeVisible()
  await id(page, 'rewards-ok').click()

  // Dr. Orion's call, full screen, then the report
  await expect(page.getByText(/^I'm in DEEP STAR, the old research station/)).toBeVisible()
  await shot(page, 'call')
  const last = page.getByText(/^You heard him\. Get some rest, Agent Z\./)
  for (let i = 0; i < 40 && !(await last.count()); i++) await id(page, 'dialogue-forward').click()
  await expect(page.getByText(/^You heard him\. Get some rest, Agent Z\./)).toBeVisible()
  await id(page, 'open-report').click()
  await expect(page.getByRole('heading', { name: /Mission 9 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the cabin' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 9 complete/ })).toBeVisible()
})
