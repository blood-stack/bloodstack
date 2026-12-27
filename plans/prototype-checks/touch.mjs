import { open } from './proto-browser.mjs'
import assert from 'node:assert/strict'
const phone = async w => {
  const { page, problems, close } = await open({ viewport: { width: w, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' }); await page.waitForTimeout(1500)
  const fits = await page.evaluate(async () => { await document.fonts.ready; const b = document.querySelector('h1 svg').getBoundingClientRect(); return [Math.round(b.right), innerWidth] })
  if (w !== 412) { console.log(w, 'wordmark right edge', fits, problems); return close() }
  await page.screenshot({ path: 't-0.png' })
  const initial = await page.evaluate(() => scrollY)
  await page.touchscreen.tap(404, 700); await page.waitForTimeout(250); await page.screenshot({ path: 't-1.png' })
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await touch('touchStart', 60, 400); for (let i = 1; i <= 30; i++) { await touch('touchMove', 60 + i * 10, 400 + 60 * Math.sin(i / 4)); await page.waitForTimeout(12) }
  await page.screenshot({ path: 't-2.png' }); await touch('touchEnd')
  // Hold the wordmark so a reflow cannot turn the gesture into a link tap.
  const logo = await page.locator('h1').boundingBox()
  await touch('touchStart', logo.x + logo.width / 2, logo.y + logo.height / 2); await page.waitForTimeout(1500); await page.screenshot({ path: 't-3.png' }); await touch('touchEnd')
  const beforeSwipe = await page.evaluate(() => scrollY)
  await touch('touchStart', 300, 600); for (let i = 1; i <= 20; i++) { await touch('touchMove', 300, 600 - i * 15); await page.waitForTimeout(12) } await touch('touchEnd'); await page.waitForTimeout(300)
  const { pathname, hash, top } = await page.evaluate(() => ({ pathname: location.pathname, hash: location.hash, top: scrollY }))
  const ms = await page.evaluate(() => { const t = []; for (let i = 0; i < 60; i++) { const s = performance.now(); window.fluid.draw(.5); t.push(performance.now() - s) } return t.sort((a, b) => a - b)[30] })
  console.log(w, 'wordmark', fits, 'path', pathname + hash, 'scrolls by touch', top - beforeSwipe, 'draw ms', ms, problems); await close()
  assert.equal(pathname, '/')
  assert.equal(hash, '', 'Gestures must not activate a project link')
  assert.ok(Math.abs(beforeSwipe - initial) < 100, 'Tap, drag and hold should stay near the header')
  assert.ok(top - beforeSwipe > 100 && top - beforeSwipe < 780, 'A 300px swipe should scroll less than one screen')
  assert.deepEqual(problems, [])
}
const desk = async () => { const { page, close, problems } = await open({ viewport: { width: 1440, height: 900 } }); await page.waitForSelector('#fluid[data-ready]', { state: 'attached' }); await page.waitForTimeout(1500); await page.screenshot({ path: 't-d.png' }); console.log('desk', problems); await close() }
await Promise.all([phone(412), phone(320), phone(360), desk()])
