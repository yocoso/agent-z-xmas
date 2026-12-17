/**
 * Chapter 3 end to end in a phone-sized browser: the call, the port, 3.1 from the Compass in Items (a wrong code,
 * the right one, the deck, boarding), the cabin, the relay card, 3.2 (no ship positions, the NAVIGATOR pop-up, the check, the three
 * lines, NOVA's settings) and the chapter-end page.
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
  if (shots) await page.screenshot({ path: `${shots}/ch03-${name}.png`, fullPage: true })
}
/** The relay card only goes in by dragging it onto the screen. */
async function dragCardIn(page: Page) {
  const card = (await id(page, 'use-card').boundingBox())!
  const slot = (await page.locator('.ch-relay-screen').boundingBox())!
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2)
  await page.mouse.down()
  await page.mouse.move(card.x + card.width / 2, card.y - 20, { steps: 4 })
  await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2, { steps: 8 })
  await page.mouse.up()
}
async function setDial(page: Page, code: string, from = '0000') {
  for (let i = 0; i < code.length; i++) {
    const steps = (Number(code[i]) - Number(from[i]) + 10) % 10
    for (let k = 0; k < steps; k++) await id(page, `dial-${i}-up`).click()
  }
}

test('plays Chapter 3 from the call to the chapter-end page', async ({ page }) => {
  test.setTimeout(90_000)
  // Boarding day, morning: the cabin button is still locked
  await page.clock.setFixedTime(new Date('2026-12-21T11:00:00'))
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-3').click()

  await expect(page.getByRole('heading', { name: 'Good morning, Agent Z.' })).toBeVisible()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await expect(page.getByText('Hi! Look how big that ship is. Your Star Compass is blinking. Open it from your Items.')).toBeVisible()
  await expect(id(page, 'missions')).toContainText('Mission 3')
  await shot(page, 'port')

  // The Compass opens from Items
  await id(page, 'items').click()
  await shot(page, 'items')
  await id(page, 'open-compass').click()
  await expect(page.getByText('RELAY STATION ABOARD. LOCATION LOCKED.').first()).toBeVisible()

  // A wrong code: each clue is marked and NOVA names the first one it breaks
  await setDial(page, '4448')
  await id(page, 'submit').click()
  await expect(page.getByText('Your digits add up to 20, not 23.')).toBeVisible()
  await expect(page.getByLabel('does not fit')).toHaveCount(2)
  await shot(page, 'clues-wrong')
  // 4448 → 6656
  await setDial(page, '6656', '4448')
  await id(page, 'submit').click()
  await expect(page.getByText(/^6656\. That's a cabin number!/)).toBeVisible()
  await id(page, 'deck-9').click()
  await id(page, 'submit').click()
  await expect(page.getByText("That's deck 9. Look at the first digit of the cabin number.")).toBeVisible()
  await id(page, 'deck-6').click()
  await shot(page, 'deck')
  await id(page, 'submit').click()
  await expect(page.getByText(/Only then press the button\./)).toBeVisible()
  await expect(id(page, 'submit')).toBeDisabled()
  await expect(id(page, 'submit')).toHaveText("We're in the cabin")
  await expect(page.getByText(/1:30/)).toHaveCount(0)
  await shot(page, 'board')
  // After 1:30, on board: open the Compass again and press the button
  await page.clock.setFixedTime(new Date('2026-12-21T14:00:00'))
  await id(page, 'back').click()
  await skipDialogue(page)
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await expect(page.getByText('Welcome aboard, Agent Z. Stay with your family, and lead the way to deck 6.')).toBeVisible()
  await expect(id(page, 'submit')).toHaveText("We're in the cabin")
  await shot(page, 'board-open')
  await id(page, 'submit').click()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  // The cabin: the TV needs the card, the card is in the drawer
  await expect(id(page, 'hotspot-tv')).toBeVisible()
  await shot(page, 'cabin')
  await id(page, 'hotspot-drawer').click()
  await id(page, 'closeup-take').click()
  await acknowledgeRewards(page)
  await id(page, 'closeup-close').click()
  await skipDialogue(page)
  await id(page, 'hotspot-tv').click()
  await shot(page, 'relay')
  await dragCardIn(page)
  await expect(page.getByText('RELAY ONLINE. 3 SIGNALS RECORDED LAST NIGHT. SOURCE LOCATIONS UNKNOWN.')).toBeVisible()
  await skipDialogue(page)
  await expect(page.getByText("But I don't have last night's ship positions. Hmm…")).toBeVisible()
  await shot(page, 'wait')
  await expect(id(page, 'signal-s22')).toContainText('Signal 2')
  await expect(id(page, 'signal-s22')).toContainText('Heard at 22:00')
  await expect(id(page, 'signal-s22')).toContainText('Came from the north-east')
  if (shots) await page.getByRole('region', { name: 'Signals the relay heard last night' }).screenshot({ path: `${shots}/ch03-signals.png` })

  // After 10 quiet seconds a new connection pops up; Continue brings NAVIGATOR in
  await expect(id(page, 'answer-connection')).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('dialog', { name: 'NEW CONNECTION' })).toBeVisible()
  await page.waitForTimeout(700) // let the fade-in finish
  if (shots) await page.screenshot({ path: `${shots}/ch03-new-connection.png` })
  await id(page, 'answer-connection').click()
  await expect(page.getByText(/^Hello, Agent Z\. I am NAVIGATOR/)).toBeVisible()
  // The ship log is above the map, just below the signals
  await id(page, 'ship-log').scrollIntoViewIfNeeded()
  await expect(id(page, 'ship-log')).toBeInViewport()
  await expect(id(page, 'ship-log')).toContainText('22:00 the ship was at (2, 4)')
  if (shots) await page.screenshot({ path: `${shots}/ch03-log.png` })
  if (shots) await page.getByRole('region', { name: 'Dialogue' }).screenshot({ path: `${shots}/ch03-navigator.png` })
  await skipDialogue(page)

  // Check NAVIGATOR's log against the lighthouse
  await expect(page.getByText("NAVIGATOR's ship log")).toBeVisible()
  await id(page, 'lighthouse').click()
  await id(page, 'verify-no').click()
  await id(page, 'submit').click()
  await expect(page.getByText(/^Look again\. Where is the lighthouse/)).toBeVisible()
  await id(page, 'verify-yes').click()
  await shot(page, 'verify')
  await id(page, 'submit').click()
  await skipDialogue(page)

  // Trace the three lines (one wrong placement first)
  await expect(id(page, 'map-prompt')).toContainText('Signal 1 was heard at 20:00')
  await id(page, 'cell-4-4').click()
  await expect(page.getByText("That's not where the log says the ship was at 20:00.")).toBeVisible()
  await id(page, 'cell-2-6').click()
  await expect(id(page, 'map-prompt')).toContainText("Now follow Signal 1's arrow")
  if (shots) await id(page, 'map-prompt').screenshot({ path: `${shots}/ch03-prompt.png` })
  await id(page, 'point-B').click()
  await id(page, 'lighthouse').click() // 22:00: the ship was at the lighthouse
  await id(page, 'point-A').click()
  await id(page, 'cell-3-2').click()
  await shot(page, 'trace')
  await id(page, 'point-F').click()
  await expect(page.getByText('Three signals, three different places on the coast: B, A and F.')).toBeVisible()
  await skipDialogue(page)

  // NOVA's settings
  // Yes is already chosen for all three; the child changes one to No
  await expect(id(page, 'setting-act-yes')).toHaveAttribute('aria-pressed', 'true')
  await id(page, 'setting-act-no').click()
  await shot(page, 'settings')
  await id(page, 'submit').click()
  await acknowledgeRewards(page)
  await skipDialogue(page)

  await expect(page.getByRole('heading', { name: /Mission 3 complete/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to the cabin' })).toBeVisible()
  await shot(page, 'complete')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Mission 3 complete/ })).toBeVisible()
})

test('the debug switch skips the 3.1 time lock for testing', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-21T09:00:00'))
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await id(page, 'debug-start-3').click()
  await id(page, 'answer-call').click()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)
  await id(page, 'items').click()
  await id(page, 'open-compass').click()
  await setDial(page, '6656')
  await id(page, 'submit').click()
  await id(page, 'deck-6').click()
  await id(page, 'submit').click()
  await expect(id(page, 'submit')).toBeDisabled()
  // Parent controls (pause, hold the parent button, parent code) → Jump to → Skip time locks
  await page.locator('button.masthead-icon[aria-label="Pause"]').click()
  await page.getByRole('button', { name: /Parent.*hold to open/i }).focus()
  await page.keyboard.down('Space')
  await expect(page.getByRole('heading', { name: 'Parent code' })).toBeVisible()
  await page.keyboard.up('Space')
  // A wrong code clears and says so; the right one (6206) opens Parent controls
  for (const d of '1111') await id(page, `pin-${d}`).click()
  await expect(page.getByText('Wrong code. Try again.')).toBeVisible()
  for (const d of '6206') await id(page, `pin-${d}`).click()
  await expect(page.getByRole('heading', { name: 'Parent controls' })).toBeVisible()
  await id(page, 'jump-to').locator('summary').click()
  await id(page, 'debug-skip-time').check()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(id(page, 'submit')).toBeEnabled()
  await id(page, 'submit').click()
  await expect(page.getByText('RELAY STATION FOUND.')).toBeVisible()
  await acknowledgeRewards(page)
  await expect(id(page, 'hotspot-tv')).toBeVisible()
})
