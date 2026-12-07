/**
 * Chapter 5 end to end in a phone-sized browser: the call, the harbour, 5.1 from the Compass in Items (tapping
 * what you see, a wrong sentence, the right fix, labelling the probe map), 5.2 in the same screen (running out of
 * power, then the charger route), the DEEP STAR choice and the chapter-end page.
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
  if (shots) await page.screenshot({ path: `${shots}/ch05-${name}.png`, fullPage: true })
}

test('plays Chapter 5 from the call to the chapter-end page', async ({ page }) => {
  await page.goto('/?debug')
  await id(page, 'debug-menu').click()
  await id(page, 'debug-start-5').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await expect(id(page, 'missions')).toContainText('Mission 5')
  await shot(page, 'harbour')

  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('LOCAL OBSERVATION REQUIRED', { exact: true })).toBeVisible()
  await skipDialogue(page)
  await expect(id(page, 'submit')).toHaveCount(0)
  for (const f of ['arch', 'waves']) await id(page, `feature-${f}`).click()
  await shot(page, 'observe')
  for (const f of ['calm', 'compass']) await id(page, `feature-${f}`).click()
  await expect(page.getByText('One of my sentences is wrong.').first()).toBeVisible()
  await skipDialogue(page)

  // A sentence that is right, then the wrong one with a bad fix, then the right fix
  await id(page, 'claim-0').click()
  await id(page, 'fix-right').click()
  await id(page, 'submit').click()
  await expect(page.getByText('That sentence matches your notes. Look at the others.')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'claim-1').click()
  await id(page, 'fix-calm-pacific').click()
  await shot(page, 'correct')
  await id(page, 'submit').click()
  await expect(page.getByText(/^That's the wrong sentence, but the fix/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'fix-right').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^You caught my mistake/)).toBeVisible()
  await skipDialogue(page)

  // Probe map: wrong way round, then right (one by dragging)
  await id(page, 'label-cortez').click()
  await id(page, 'area-westsea').click()
  await id(page, 'label-pacific').click()
  await id(page, 'area-eastsea').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^Not yet\. Which beach is on each side/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'area-westsea').click()
  await id(page, 'area-eastsea').click()
  await id(page, 'label-cortez').click()
  await id(page, 'area-eastsea').click()
  const chip = (await id(page, 'label-pacific').boundingBox())!
  const area = (await id(page, 'area-westsea').boundingBox())!
  await page.mouse.move(chip.x + chip.width / 2, chip.y + chip.height / 2)
  await page.mouse.down()
  await page.mouse.move(chip.x + chip.width / 2, chip.y - 20, { steps: 4 })
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(id(page, 'area-westsea')).toContainText('Pacific Ocean')
  await shot(page, 'label')
  await id(page, 'submit').click()
  await expect(page.getByText('MAP ALIGNED. PROBE READY.')).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // 5.2: the direct way runs out of power
  await expect(id(page, 'submit')).toHaveText('Send probe')
  await shot(page, 'probe-start')
  await id(page, 'route-node-cache').click()
  await id(page, 'route-node-node').click()
  await expect(page.getByText('Out of power!')).toBeVisible()
  await expect(page.getByText("The probe doesn't have enough power for that path.")).toBeVisible()
  await shot(page, 'out')
  await skipDialogue(page)
  await id(page, 'route-undo').click()
  await id(page, 'route-undo').click()
  for (const stop of ['buoy', 'cache', 'kelp']) await id(page, `route-node-${stop}`).click()
  await shot(page, 'route')
  await id(page, 'route-node-node').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^EARTH CRYSTAL UNLOCKED/)).toBeVisible()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // Which journal line disagrees with DEEP STAR: a wrong pick, then the right one
  await id(page, 'choice-signals').click()
  await expect(page.getByText(/doesn't talk about underwater stations/)).toBeVisible()
  await skipDialogue(page)
  await id(page, 'choice-facilities').click()
  await expect(page.getByText('Yes! NAVIGATOR told us there were no underwater stations.')).toBeVisible()
  await skipDialogue(page)
  await acknowledgeRewards(page)

  await expect(page.getByRole('heading', { name: /Mission 5 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the harbour' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 5 complete/ })).toBeVisible()
})
