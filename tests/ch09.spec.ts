/**
 * Chapter 9 end to end in a phone-sized browser: the call, 9.1 from the Compass (a wrong order, the top two layers,
 * TIME underneath), straight into 9.2 (four questions, a card that does not prove it, then one that does), Dr. Orion's call in the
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

  // 9.1, one page: a wrong order, then the right order with the layers not yet turned, then the right turns
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('THREE CRYSTALS DETECTED. ALIGN THE LAYERS.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'layers-step')).toContainText('Stack the three layers in the right order')
  await expect(id(page, 'submit-note')).toHaveText('Put a layer in every slot first.')
  await expect(id(page, 'layers-clue')).toContainText('the third goes before the first')
  await expect(id(page, 'layers-clue')).toContainText('EARTH → TIME → LIFE')
  await expect(id(page, 'layers-target')).toBeVisible()
  await expect(id(page, 'flip-EARTH')).toHaveCount(0)
  await place(page, 'EARTH', 0); await place(page, 'TIME', 1); await place(page, 'LIFE', 2)
  await shot(page, 'order')
  await id(page, 'submit').click()
  await expect(page.getByText('ORDER INCORRECT.')).toBeVisible()
  await skipDialogue(page)
  await place(page, 'LIFE', 0); await place(page, 'EARTH', 1); await place(page, 'TIME', 2)
  await id(page, 'submit').click()
  await expect(page.getByText("Not yet. The red squares don't match the dotted line. Turn the layers and try again.")).toBeVisible()
  await expect(id(page, 'checklist')).toContainText('✗ Squares off the dotted line')
  await expect(page.locator('[data-testid^="miss-"]').first()).toBeVisible()
  await shot(page, 'pair-wrong')
  await id(page, 'turn-EARTH').click()
  await expect(page.locator('[data-testid^="miss-"]')).toHaveCount(0)
  await id(page, 'turn-EARTH').click()
  await id(page, 'turn-TIME').click(); await id(page, 'turn-TIME').click()
  await id(page, 'submit').click()
  await expect(page.getByText('ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.')).toBeVisible()
  await expect(id(page, 'checklist')).not.toContainText('✗')
  await shot(page, 'loop')
  await toLastLine(page)
  await id(page, 'submit').click()
  await expect(page.getByText('Crystal order').first()).toBeVisible()
  await id(page, 'rewards-ok').click()

  // 9.2: four questions, then an answer and the card that proves it false
  await expect(page.getByText('Two callers, and both say they are Dr. Orion.')).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveCount(0)
  for (const q of ['badge', 'project', 'dec18']) { await id(page, `ask-${q}`).click(); await skipDialogue(page) }
  await expect(id(page, 'caller-caller1')).toContainText('Nobody goes down there anymore.')
  await expect(id(page, 'answer-dec18-caller1')).toHaveCount(0)
  await shot(page, 'ask')
  await id(page, 'ask-message').click(); await skipDialogue(page)
  await expect(id(page, 'submit-note')).toHaveText('Tap an answer, then pick a card.')
  await id(page, 'answer-dec18-caller1').click()
  await id(page, 'card-ev.deepstar').click()
  await id(page, 'submit').click()
  await expect(page.getByText('Read that card again. Does it really say something different from that answer?')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'card-ev.doorlog').click()
  await expect(id(page, 'answer-dec18-caller1')).toHaveAttribute('aria-pressed', 'true')
  await expect(id(page, 'card-ev.doorlog')).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'prove')
  await id(page, 'submit').click()
  await expect(page.getByText('Our records prove Caller 1 wrong. So Caller 2 is the real Dr. Orion!')).toBeVisible()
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
