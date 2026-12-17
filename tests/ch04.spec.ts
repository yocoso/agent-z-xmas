/**
 * Chapter 4 end to end in a phone-sized browser: the call, the cabin, 4.1 from the Compass in Items (NAVIGATOR's
 * plan refused, testing the parts, a wrong pick, the broken memory blocks, restore), 4.2 in the same screen
 * (self-tests, a wrong match with clue marks, the right one) and the chapter-end page.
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
  if (shots) await page.screenshot({ path: `${shots}/ch04-${name}.png`, fullPage: true })
}

test('plays Chapter 4 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-4').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await expect(page.getByText(/It's a sea day/)).toBeVisible()
  await expect(id(page, 'missions')).toContainText('Mission 4')
  await shot(page, 'cabin')

  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('SIGNATURE: NONE', { exact: true })).toBeVisible()
  await skipDialogue(page)
  // NAVIGATOR's plan: the Compass refuses it
  await id(page, 'plan-remote').click()
  await shot(page, 'plans')
  await id(page, 'submit').click()
  await expect(page.getByText('REMOTE ACCESS DENIED. HUMAN HANDS ONLY.')).toBeVisible()
  await skipDialogue(page)

  // Test the parts, pick the display (wrong), then memory
  for (const part of ['power', 'clock', 'receiver', 'memory', 'display']) await id(page, `test-${part}`).click()
  await id(page, 'part-display').click()
  await id(page, 'submit').click()
  await expect(page.getByText('Display fails because nothing reaches it. Look further up the chain.')).toBeVisible()
  await shot(page, 'chain')
  await id(page, 'part-memory').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^Memory! The update scrambled/)).toBeVisible()
  await skipDialogue(page)

  // Memory blocks: one good block marked, then the three broken ones
  await id(page, 'block-4').click()
  await id(page, 'submit').click()
  await expect(page.getByText('Block 4 adds up. That one is fine.')).toBeVisible()
  await id(page, 'block-4').click()
  for (const b of [3, 6, 8]) await id(page, `block-${b}`).click()
  await shot(page, 'blocks')
  await id(page, 'submit').click()
  await expect(id(page, 'submit')).toHaveText('Restore from backup')
  await id(page, 'submit').click()
  await expect(page.getByText('MEMORY RESTORED. RESTARTING…')).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // 4.2 self-tests in the same screen
  for (const t of ['tone', 'memory', 'screen']) await id(page, `run-${t}`).click()
  await expect(page.getByText(/^ALL TESTS PASSED\. THE 3 SIGNALS FROM THE RELAY ARE BACK/)).toBeVisible()
  await skipDialogue(page)

  // A wrong match: clue marks; then the right one
  // Tap a card, then a slot (dragging works too)
  const put = async (kind: 'port' | 'color', value: string, sig: string) => { await id(page, `chip-${kind}-${value}`).click(); await id(page, `slot-${sig}-${kind}`).click() }
  const set = async (port: Record<string, string>, color: Record<string, string>) => {
    for (const sig of ['EARTH', 'TIME', 'LIFE']) { await put('color', color[sig], sig); await put('port', port[sig], sig) }
  }
  if (shots) await page.locator('.ch-crystals').screenshot({ path: `${shots}/ch04-crystals-empty.png` })
  await id(page, 'chip-color-green').click()
  if (shots) await page.locator('.ch-tray').screenshot({ path: `${shots}/ch04-tray.png` })
  await id(page, 'chip-color-green').click()
  await set({ EARTH: 'mazatlan', TIME: 'cabo', LIFE: 'vallarta' }, { EARTH: 'green', TIME: 'blue', LIFE: 'red' })
  await id(page, 'submit').click()
  await expect(page.getByText("Clue 2 doesn't fit. Look at it again.")).toBeVisible()
  await expect(page.getByLabel('does not fit')).toHaveCount(2)
  await shot(page, 'match-wrong')
  // Empty EARTH's and TIME's ports (tap the slots), then swap them; one by dragging
  await id(page, 'slot-EARTH-port').click()
  await id(page, 'slot-TIME-port').click()
  await put('port', 'cabo', 'EARTH')
  const chip = (await id(page, 'chip-port-mazatlan').boundingBox())!
  const slot = (await id(page, 'slot-TIME-port').boundingBox())!
  await page.mouse.move(chip.x + chip.width / 2, chip.y + chip.height / 2)
  await page.mouse.down()
  await page.mouse.move(chip.x + chip.width / 2, chip.y - 20, { steps: 4 })
  await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(id(page, 'slot-TIME-port')).toContainText('Mazatlán')
  await shot(page, 'match')
  await id(page, 'submit').click()
  await expect(page.getByText(/^EARTH · CABO · GREEN/)).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  await expect(page.getByRole('heading', { name: /Mission 4 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the cabin' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 4 complete/ })).toBeVisible()
})
