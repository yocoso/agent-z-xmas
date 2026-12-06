/**
 * Chapter 1 end to end, through the real UI in a phone-sized browser: opening call → office → nine puzzles →
 * milestone card. Uses Playwright's clock to skip the 30-second wait before NOVA's guess in 1.3.
 */
import { expect, test, type Page } from '@playwright/test'

const id = (page: Page, testId: string) => page.getByTestId(testId)

/** Click ▶ until the dialogue offers a choice or has nothing more to say. */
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

async function submit(page: Page) {
  await id(page, 'submit').click()
  await acknowledgeRewards(page)
}

async function look(page: Page, hotspot: string) {
  await id(page, `hotspot-${hotspot}`).click()
  if (await id(page, 'closeup-close').isVisible()) await id(page, 'closeup-close').click()
}

test('plays Chapter 1 from the opening call to the milestone', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')

  // Opening call: it rings first, and HQ speaks only after Agent Z answers
  await expect(page.getByRole('heading', { name: 'Agent Z, do you copy?' })).toBeVisible()
  await expect(page.getByText('We have a case for you')).toHaveCount(0)
  await id(page, 'answer-call').click()
  await expect(page.getByText('Agent Z, this is Headquarters. We have a case for you.')).toBeVisible()
  await skipDialogue(page)
  await id(page, 'choice-in').click()
  await skipDialogue(page)

  // 1.1 Office search: look around, flip the photo, then sort NOVA's summary
  await id(page, 'hotspot-photo').click()
  await id(page, 'closeup-flip').click()
  await expect(page.getByText('Year one of our new project')).toBeVisible()
  await id(page, 'closeup-close').click()
  for (const h of ['calendar', 'plaque', 'coffee', 'bookshelf', 'radio']) await look(page, h)
  await id(page, 'hotspot-summary').click()
  const buckets: Record<string, string> = { s1: 'record', s2: 'guess', s3: 'record', s4: 'record', s5: 'guess', s6: 'record' }
  for (const [item, bucket] of Object.entries(buckets)) {
    await id(page, `sort-item-${item}`).click()
    await id(page, `sort-bucket-${bucket}`).click()
  }
  await submit(page)

  // 1.2 Computer → 1.3 in the same screen
  await id(page, 'hotspot-computer').click()
  for (const d of '5281') await id(page, `pin-key-${d}`).click()
  await submit(page)
  await expect(id(page, 'folder-P-12')).toBeVisible()
  await page.clock.fastForward(31_000)
  await skipDialogue(page)
  await id(page, 'choice-check').click()
  await id(page, 'evidence-slot-1').click()
  await id(page, 'evidence-card-ev.photo').click()
  await id(page, 'evidence-slot-2').click()
  await id(page, 'evidence-card-ev.calendar').click()
  await id(page, 'verify').click()
  await page.getByRole('button', { name: 'Select Voyager' }).click()
  await submit(page)

  // The journal works outside puzzles too (needed for the safe)
  await page.getByRole('button', { name: /^Journal/ }).click()
  await expect(page.getByText('Voyager team list')).toBeVisible()
  await id(page, 'back').click()

  // 1.4 → 1.5 on the wall screen
  await id(page, 'hotspot-wallscreen').click()
  for (const n of ['hub', 'workshop', 'hub', 'comms', 'control', 'exit']) await id(page, `route-node-${n}`).click()
  await submit(page)
  for (const [piece, slot] of [['B', 1], ['D', 2], ['E', 3], ['A', 4], ['C', 5]] as const) {
    await id(page, `piece-${piece}`).click()
    await id(page, `slot-${slot}`).click()
  }
  await submit(page)

  // Take the binder
  await id(page, 'hotspot-bookshelf').click()
  await id(page, 'closeup-take').click()
  await acknowledgeRewards(page)
  await id(page, 'closeup-close').click()

  // 1.6 Safe
  await id(page, 'hotspot-safe').click()
  for (const [dial, turns] of [[1, 6], [2, 2], [3, 9], [4, 4]] as const) {
    for (let t = 0; t < turns; t++) await id(page, `dial-${dial}-up`).click()
  }
  await submit(page)

  // 1.7 → 1.8 → 1.9 on the radio
  await id(page, 'hotspot-radio').click()
  for (let t = 0; t < 17; t++) await id(page, 'tuner-plus').click()
  await expect(page.getByText('89.7 MHz')).toBeVisible()
  await submit(page)
  for (const value of ['15', '33', '14', '15', '11', '51', '34', '45', '42']) await id(page, `table-row-${value}`).click()
  await submit(page)
  const cells: [number, number][] = [[1, 5], [3, 3], [1, 4], [1, 5], [1, 1], [5, 1], [3, 4], [4, 5], [4, 2]]
  for (const [r, c] of cells) await id(page, `grid-cell-${r}-${c}`).click()
  await submit(page)
  await id(page, 'museum-csc').click()
  await submit(page)

  // Milestone
  await expect(page.getByRole('heading', { name: 'Mission 1 complete' })).toBeVisible()
  await expect(page.getByText(/California Science Center/)).toBeVisible()

  // Progress survives a reload
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mission 1 complete' })).toBeVisible()
})
