import assert from 'node:assert/strict'
import { open } from './proto-browser.mjs'

const { page, close } = await open({ viewport: { width: 320, height: 700 } })
try {
  const wave = page.locator('.cpu-history polyline')
  await wave.scrollIntoViewIfNeeded()
  const position = () => wave.evaluate(e => getComputedStyle(e).transform)
  const start = await position()
  await page.waitForTimeout(300)
  assert.notEqual(await position(), start, 'CPU history should move')
  await page.getByRole('button', { name: 'Pause wave' }).click()
  const paused = await position()
  await page.waitForTimeout(200)
  assert.equal(await position(), paused)
  await page.getByRole('button', { name: 'Play wave' }).click()
  await page.locator('#bps').getByText('Idle', { exact: true }).click()
  assert.ok(await wave.evaluate(e => [...e.points].every(p => p.y >= 90)))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('.cpu-history polyline').getAnimations().length)
  console.log('✓ BPS motion, pause, idle range and reduced motion')
} finally {
  await close()
}
