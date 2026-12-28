// Check rendering during native wheel input without relying on machine-specific FPS.
import assert from 'node:assert/strict'
import { open } from './proto-browser.mjs'

const { page, problems, close } = await open({ viewport: { width: 1440, height: 900 } })
try {
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' })
  await page.evaluate(() => {
    const gl = document.querySelector('#fluid').getContext('webgl2')
    const draw = gl.drawArrays.bind(gl)
    window.draws = window.busy = 0
    let motion = -Infinity
    const moving = () => { motion = performance.now() }
    addEventListener('wheel', moving, { passive: true })
    addEventListener('scroll', moving)
    gl.drawArrays = (...args) => {
      window.draws++
      if (performance.now() - motion < 100) window.busy++
      draw(...args)
    }
  })
  await page.waitForFunction(() => window.draws > 0)
  await page.mouse.move(800, 460)
  for (let i = 0; i < 12; i++) {
    await page.mouse.wheel(0, 120)
    await page.waitForTimeout(50)
  }
  await page.waitForFunction(() => scrollY === 1440)
  // Chrome can coalesce Bite's seven ticks and keep moving after input stops.
  for (const ticks of [1, 6, 6, 5, 4, 3, 2, 1]) {
    await page.mouse.wheel(0, 120 * ticks)
    await page.waitForTimeout(16)
  }
  await page.waitForFunction(() => scrollY === 4800)
  await page.keyboard.press('PageDown')
  await page.waitForFunction(() => scrollY > 4800)
  await page.evaluate(() => scrollTo({ top: 1440, behavior: 'smooth' }))
  await page.waitForFunction(() => scrollY === 1440)
  const { busy, draws } = await page.evaluate(() => ({ busy, draws }))
  await page.waitForFunction(n => window.draws > n, draws)
  assert.equal(busy, 0, 'WebGL draws during wheel input or continued scrolling')
  await page.setViewportSize({ width: 2100, height: 880 })
  const sidebar = page.locator('#toc')
  await sidebar.hover()
  await sidebar.evaluate(nav => { nav.scrollTop = nav.scrollHeight })
  const before = await page.evaluate(() => scrollY)
  await page.mouse.wheel(0, 120)
  await page.waitForFunction(y => scrollY > y, before, { timeout: 2000 })
  assert.deepEqual(problems, [])
  console.log('✓ Native wheel travel and fluid resume')
} finally {
  await close()
}
