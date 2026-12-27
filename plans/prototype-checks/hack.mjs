// Check Chrome's rendered faces, including a dynamically created demo button.
import assert from 'node:assert/strict'
import { open } from './proto-browser.mjs'

const { page, problems, close } = await open({ viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true })
try {
  await page.waitForSelector('#bs-glint[transform]', { state: 'attached' })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('#bs-glint').hasAttribute('transform'))
  await page.evaluate(() => document.fonts.ready)
  const client = await page.context().newCDPSession(page)
  await client.send('DOM.enable')
  await client.send('CSS.enable')
  const { root } = await client.send('DOM.getDocument')
  for (const [selector, weight] of Object.entries({
    '.rail p': 400, 'header nav a': 400, '.stamp': 700, '.toc-label': 700,
    '.project h2 a': 700, '.tasks button': 700, '.sides code': 400
  })) {
    const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector })
    const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId })
    assert.ok(fonts.length && fonts.every(f => f.isCustomFont && f.postScriptName === (weight === 700 ? 'Hack-Bold' : 'Hack-Regular')), selector + JSON.stringify(fonts))
    assert.equal(await page.locator(selector).first().evaluate(e => getComputedStyle(e).fontWeight), String(weight))
  }
  await page.setViewportSize({ width: 320, height: 650 })
  const clipped = await page.evaluate(() => {
    const more = document.querySelector('[data-act=open]')
    for (let i = 0; i < 4; i++) more.click()
    return [...document.querySelectorAll('.tiles span, .shot, .try, .toc li')].filter(e =>
      e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1
    ).map(e => e.textContent.trim())
  })
  assert.deepEqual(clipped, [])
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  assert.deepEqual(problems, [])
  console.log('Hack Regular, Bold and reduced-motion reflection passed')
} finally {
  await close()
}
