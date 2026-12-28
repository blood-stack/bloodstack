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
    let wheel = -Infinity
    addEventListener('wheel', () => { wheel = performance.now() }, { passive: true })
    gl.drawArrays = (...args) => {
      window.draws++
      if (performance.now() - wheel < 100) window.busy++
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
  const { busy, draws } = await page.evaluate(() => ({ busy, draws }))
  await page.waitForFunction(n => window.draws > n, draws)
  assert.equal(busy, 0, 'WebGL draws during wheel bursts')
  assert.deepEqual(problems, [])
  console.log('✓ Native wheel travel and fluid resume')
} finally {
  await close()
}
