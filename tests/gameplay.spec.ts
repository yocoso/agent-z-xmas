import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

async function openParent(page: Page) {
  const parent = button(page, /Parent.*hold to open/i)
  await parent.focus()
  await page.keyboard.down('Space')
  await expect(page.getByRole('heading', { name: 'Parent controls' })).toBeVisible()
  await page.keyboard.up('Space')
}

async function enter(page: Page) {
  await page.goto('/#prototype')
  await expect(page.getByRole('heading', { name: /Agent Z,\s*do you copy/ })).toBeVisible()
  await expect(page.getByRole('button')).toHaveCount(1)
  await button(page, 'Agent Z, receiving').click()
  await expect(page.getByRole('heading', { name: 'The Intercepted Message' })).toBeVisible()
  await button(page, /Enter Orion/).click()
}

async function solve(page: Page) {
  await button(page, /^Computer/).click()
  await page.getByLabel('Four-digit PIN').fill('1234')
  await button(page, 'Unlock terminal').click()
  await expect(page.getByText('Check your PIN against all four attempts.')).toBeVisible()
  await page.getByLabel('Four-digit PIN').fill('5281')
  await button(page, 'Unlock terminal').click()
  await expect(page.getByText('Wall screen online')).toBeVisible()
  await button(page, /Return to office/).click()
  await button(page, /^Research base map/).click()
  for (const room of ['Junction', 'Workshop', 'Junction', 'Comms', 'Control', 'Exit']) {
    await button(page, 'Move to ' + room).click()
  }
  await expect(page.getByText('3 energy left')).toBeVisible()
  await button(page, 'Send scout').click()
  await button(page, /Return to office/).click()
  await button(page, /^Bookshelf.*New lead/).click()
  await button(page, 'Pull out Orion’s binder').click()
  await expect(page.getByRole('table', { name: /Cipher manual/ })).toBeVisible()
  await button(page, 'Return to office').click()
  await expect(button(page, /^Bookshelf.*Manual recovered/)).toBeVisible()
  await button(page, /^Radio recorder/).click()
  await expect(page.getByRole('table', { name: /Cipher manual/ })).toHaveCount(0)
  await page.getByLabel('Decoded transmission').fill('endeavour')
  await button(page, 'Send to Headquarters').click()
  await button(page, /Return to office/).click()
  for (const object of ['Answering machine', 'Coastline chart']) {
    await button(page, new RegExp('^' + object)).click()
    await button(page, /Back to the office/).click()
  }
  await button(page, /^HQ communicator/).click()
  await page.getByRole('radio', { name: /Keep both/ }).check()
  await button(page, 'Send reply').click()
  await button(page, /Return to office/).click()
  await button(page, /^Laboratory door/).click()
  await button(page, 'Enter laboratory').click()
  const laboratory = page.getByLabel('Interactive laboratory')
  await expect(laboratory.getByRole('button')).toHaveCount(6)
  await laboratory.getByRole('button', { name: /^Power panel/ }).click()
  const rotations = [
    [2, 1, 3], [2, 2, 2], [1, 2, 3], [1, 3, 3], [1, 4, 3],
    [3, 2, 2], [3, 3, 1], [2, 3, 2], [2, 4, 3], [3, 4, 3],
  ]
  for (const [row, col, turns] of rotations) {
    const tile = button(page, new RegExp(`^Row ${row}, column ${col}\.`))
    for (let turn = 0; turn < turns; turn++) await tile.click()
  }
  await button(page, 'Test circuit').click()
  await button(page, /Return to lab/).click()
  for (const object of ['Workbench', 'Velvet case']) {
    await button(page, new RegExp('^' + object)).click()
    await button(page, /Back to the lab/).click()
  }
  await button(page, /^Whiteboard/).click()
  for (const [signal, day, colour] of [['EARTH', '2', 'green'], ['TIME', '6', 'blue'], ['LIFE', '9', 'red']]) {
    await page.getByLabel(signal + ' Day').selectOption(day)
    await page.getByLabel(signal + ' Colour').selectOption(colour)
  }
  await button(page, 'Check signal file').click()
  await button(page, /Return to lab/).click()
  await button(page, /^Scout camera/).click()
  await button(page, 'Connect to scout camera').click()
  await button(page, /^Supply crates/).click()
  await button(page, /Back to the base/).click()
  await button(page, /^Scout route console/).click()
  for (const stop of ['Battery bay', 'Tool store', 'Dock', 'Antenna']) await button(page, 'Move to ' + stop).click()
  await button(page, 'Send scout').click()
  await button(page, /Return to base/).click()
  await button(page, /^Antenna/).click()
  await expect(page.getByRole('heading', { name: 'Orion’s antenna recording' })).toBeVisible()
  await button(page, /Back to the base/).click()
  await button(page, /Disconnect from scout camera/).click()
  await button(page, /^Case board/).click()
  const cards = ['Orion’s voice recovered', 'Star Compass sketch', 'Orion’s antenna recording', 'Terminal security log']
  for (const [index, card] of cards.entries()) {
    await button(page, 'Pin ' + card).click()
    if (index < cards.length - 1) await button(page, 'Next question').click()
  }
  await button(page, 'Submit case file').click()
  await button(page, /Return to lab/).click()
  await button(page, 'Open HQ debrief').click()
  await expect(page.getByRole('heading', { name: 'A lead for Headquarters' })).toBeVisible()
  await expect(page.getByText(/Move the third core/)).toBeVisible()
}

test('explores the office, respects locks and completes the case', async ({ page }) => {
  await enter(page)
  const office = page.getByLabel('Interactive office')
  await expect(office.getByRole('button')).toHaveCount(9)
  await office.getByRole('button', { name: /^Radio recorder/ }).click()
  await expect(button(page, 'Listen to the number pairs')).toBeVisible()
  await expect(page.getByLabel('Decoded transmission')).toHaveCount(0)
  await button(page, /Back to the office/).click()
  await button(page, /^Answering machine/).click()
  await expect(page.getByText(/pickup was at 8:30/i)).toBeVisible()
  await button(page, /Back to the office/).click()
  await solve(page)
  await button(page, /Journal/).click()
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible()
  await expect(page.getByRole('dialog').getByText(/pickup was at 8:30/i)).toBeVisible()
  await button(page, 'Close panel').click()
  await button(page, 'Itinerary').click()
  const itinerary = page.getByRole('dialog', { name: 'Mission itinerary' })
  await expect(itinerary.getByText('Planned', { exact: true })).toHaveCount(9)
  await expect(itinerary.getByText('Classified', { exact: true })).toHaveCount(9)
  await expect(itinerary.getByText('Solved', { exact: true })).toBeVisible()
  await expect(itinerary.getByText('California Science Center', { exact: true })).toBeVisible()
  await expect(itinerary.getByText('The Forgotten Flight', { exact: true })).toHaveCount(0)
  await expect(itinerary.getByRole('heading', { name: 'Inventory' })).toHaveCount(0)
  await button(page, 'Close panel').click()
})

test('reopens offline, restores an in-progress puzzle and completes the full first day', async ({ page, context }) => {
  await enter(page)
  await expect(page.getByText('Ready offline', { exact: true })).toHaveCount(0)
  await openParent(page)
  await expect(page.getByRole('dialog').getByText('Ready offline', { exact: true })).toBeVisible()
  await button(page, 'Close panel').click()
  await button(page, /^Computer/).click()
  await button(page, 'Get a hint').click()
  await page.getByLabel('Four-digit PIN').fill('52')
  await page.getByRole('navigation', { name: 'Mission tools' }).getByRole('button', { name: 'Pause mission' }).click()
  await expect(page.getByText('Top Secret', { exact: true })).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mission paused' })).toBeVisible()
  await button(page, /Resume mission/).click()
  await expect(page.getByLabel('Four-digit PIN')).toHaveValue('52')
  await expect(page.getByText(/Exactly two digits come from/)).toBeVisible()
  await button(page, /Back to the office/).click()
  await solve(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'A lead for Headquarters' })).toBeVisible()
})

test('parent skips a gated puzzle and resets its unlocked progress', async ({ page }) => {
  await enter(page)
  await openParent(page)
  const rows = page.locator('.parent-row')
  const computer = rows.filter({ hasText: 'Computer' })
  const map = rows.filter({ hasText: 'Research base map' })
  await expect(map.getByRole('button', { name: 'Skip' })).toBeDisabled()
  await computer.getByRole('button', { name: 'Skip' }).click()
  await button(page, 'Confirm').click()
  await map.getByRole('button', { name: 'Skip' }).click()
  await button(page, 'Confirm').click()
  await computer.getByRole('button', { name: 'Reset' }).click()
  await button(page, 'Confirm').click()
  await expect(map.getByRole('button', { name: 'Skip' })).toBeDisabled()
  await button(page, 'Close panel').click()
  await button(page, /Journal/).click()
  await expect(page.getByText('Your kit is empty.')).toBeVisible()
})

test('exports and restores a paused case through Parent controls', async ({ page }) => {
  await enter(page)
  await button(page, /^Computer/).click()
  await page.getByLabel('Four-digit PIN').fill('52')
  await button(page, 'Pause mission').click()
  await openParent(page)
  const downloading = page.waitForEvent('download')
  await button(page, 'Export progress').click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('agent-z-case.json')
  const path = await download.path()

  await button(page, 'Reset entire case').click()
  await button(page, 'Confirm').click()
  await button(page, 'Agent Z, receiving').click()
  await openParent(page)
  await page.locator('input[type=file]').setInputFiles(path!)
  await expect(page.getByText('Replace progress with this backup?')).toBeVisible()
  await button(page, 'Confirm').click()
  await button(page, 'Close panel').click()
  await button(page, /Resume mission/).click()
  await expect(page.getByLabel('Four-digit PIN')).toHaveValue('52')
})

test('uses deduction marks and the keypad without grading the draft', async ({ page }) => {
  await enter(page)
  await button(page, /^Computer/).click()
  await page.getByText('Deduction notes', { exact: true }).click()
  await button(page, 'Eliminate 9').click()
  await button(page, 'Position 1, possible digit 5').click()
  await button(page, 'Enter 5').click()
  await button(page, 'Enter 2').click()
  await expect(page.getByLabel('Four-digit PIN')).toHaveValue('52')
  await expect(page.getByText('Enter four different digits before sending a PIN.')).toHaveCount(0)
  await page.reload()
  await page.getByText('Deduction notes', { exact: true }).click()
  await expect(button(page, 'Eliminate 9')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Position 1, possible digit 5')).toHaveAttribute('aria-pressed', 'true')
})

test('opens Parent controls only after holding and retrieves completed work from the journal', async ({ page }) => {
  await enter(page)
  await button(page, /Parent.*hold to open/i).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await solve(page)
  await button(page, /Journal/).click()
  await button(page, 'Review computer').click()
  await page.getByText('Review puzzle and result', { exact: true }).click()
  await expect(page.getByText('5281', { exact: true })).toBeVisible()
})

test('answers the opening call with an on-device voice reply', async ({ page }) => {
  await page.addInitScript(() => {
    class LocalSpeechRecognition {
      static async available(options: { processLocally: boolean, langs: string[] }) {
        return options.processLocally && options.langs.includes('en-US') ? 'available' : 'unavailable'
      }
      get processLocally() { return this.local }
      set processLocally(value) { this.local = value }
      private local = false
      onresult?: (event: { results: { transcript: string }[][] }) => void
      start() {
        if (!this.processLocally) throw new Error('Recognition must run on device')
        window.setTimeout(() => this.onresult?.({ results: [[{ transcript: 'Yes.' }]] }), 30)
      }
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: LocalSpeechRecognition, configurable: true })
  })
  await page.goto('/#prototype')
  await expect(page.getByRole('button')).toHaveCount(1)
  await button(page, 'Answer HQ').click()
  await expect(page.getByRole('heading', { name: 'The Intercepted Message' })).toBeVisible()
})

test('checks the Parent PIN before showing a puzzle answer', async ({ page }) => {
  await enter(page)
  await openParent(page)
  const settings = page.getByRole('dialog', { name: 'Parent controls' })
  await settings.getByRole('button', { name: 'Reveal answer for Computer' }).click()
  await settings.getByLabel('Parent PIN', { exact: true }).fill('1111')
  await settings.getByRole('button', { name: 'Unlock answer' }).click()
  await expect(settings.getByRole('alert')).toHaveText('Incorrect PIN. Try again.')
  await expect(settings.getByText('5281', { exact: true })).toHaveCount(0)
  await settings.getByLabel('Parent PIN', { exact: true }).fill('2525')
  await settings.getByRole('button', { name: 'Unlock answer' }).click()
  await expect(settings.getByRole('region', { name: 'Answer for Computer' })).toContainText('5281')
  await settings.getByRole('button', { name: 'Hide answer' }).click()
  await expect(settings.getByText('5281', { exact: true })).toHaveCount(0)
})
