/**
 * 2.3 hold-to-sign with real pointer input (the main playthrough signs with the keyboard): letting go early shows
 * "Hold it down for 2 seconds", and a two-second touch hold with small finger movements signs.
 */
import { expect, test } from '@playwright/test'
test('2.3 Sign: a short press explains itself, a two-second touch hold signs', async ({ page }) => {
  await page.goto('/?debug&parent')
  await page.getByTestId('jump-to').locator('summary').click()
  await page.getByTestId('debug-start-2').click()
  await page.getByTestId('answer-call').click()
  const fwd = async () => { for (let i = 0; i < 30; i++) { if (await page.locator('[data-testid^="choice-"]').count()) return; const f = page.getByTestId('dialogue-forward'); if (!(await f.count()) || !(await f.isEnabled())) return; await f.click() } }
  await fwd(); await page.getByTestId('choice-in').click(); await fwd()
  await page.getByTestId('hotspot-terminal').click()
  for (const d of '134') await page.getByTestId(`code-key-${d}`).click()
  await page.getByTestId('submit').click()
  if (await page.getByTestId('rewards-ok').isVisible()) await page.getByTestId('rewards-ok').click()
  await fwd()
  await page.getByTestId('closeup-close').click()
  if (await page.getByTestId('rewards-ok').isVisible()) await page.getByTestId('rewards-ok').click()
  await page.getByTestId('file-guide').click()
  await page.getByTestId('rule-range').click()
  await page.getByTestId('submit').click()
  await page.getByTestId('ask-nova').click()
  await page.getByTestId('check-6').fill('139')
  await page.getByTestId('check-18').fill('142')
  const btn = page.getByTestId('hold-sign')
  await expect(btn).toBeEnabled()
  await btn.evaluate(b => b.scrollIntoView({ block: 'center' }))
  const box = (await btn.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up()
  await expect(btn).toContainText('Hold it down for 2 seconds')
  const cdp = await page.context().newCDPSession(page)
  const pt = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt })
  for (let i = 0; i < 25; i++) { await page.waitForTimeout(100); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pt[0].x + (i % 2), y: pt[0].y }] }) }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByText('BASIC MODE ON. SEARCHING FOR SIGNAL…')).toBeVisible({ timeout: 2000 })
})
