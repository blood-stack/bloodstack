// Save display screenshots to ../../screenshots. Run: node plans/prototype-checks/screenshots.mjs
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { open } from './proto-browser.mjs'
const out = fileURLToPath(new URL('../../screenshots/', import.meta.url))
const phone = { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
const desk = { viewport: { width: 1440, height: 900 } }
const ready = async page => { await page.waitForSelector('#fluid[data-ready]', { state: 'attached' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500) }
const act = { brash: '#t-repaired', bitty: '[data-act=open]', bssh: '[data-act=drop]', bring: '.tasks button', bmoi: '[data-side=live]' }
async function sections(ids) {
  const { page, problems, close } = await open(phone); await ready(page)
  for (const id of ids) {
    if (id === 'bssh') await page.setViewportSize({ ...phone.viewport, height: 975 })
    if (act[id]) await page.click(act[id])
    // Give the connection diagram and its status a full phone frame.
    if (id === 'bssh') await page.locator('#bssh').evaluate(s => s.scrollIntoView({ block: 'start', behavior: 'instant' }))
    else await page.evaluate(id => { const s = document.getElementById(id); scrollTo({ top: s.offsetTop + Math.max(0, Math.min(s.offsetHeight - innerHeight, 40)), behavior: 'instant' }) }, id)
    if (id === 'burst') {
      await page.waitForTimeout(200)
      const box = await page.locator('#burst .shot').boundingBox()
      await page.mouse.move(box.x + box.width * .2, box.y + box.height * .22)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * .76, box.y + box.height * .78, { steps: 6 })
      await page.mouse.up()
    }
    await page.waitForTimeout(900)
    if (id === 'bssh') {
      const title = await page.locator('#bssh h2').boundingBox()
      const status = await page.locator('#bssh [role=status]').boundingBox()
      const menu = await page.locator('.toc-open').boundingBox()
      assert.ok(title.y >= menu.y + menu.height && status.y + status.height <= page.viewportSize().height,
        'The bssh capture must show the heading and full connection status')
    }
    await page.screenshot({ path: `${out}phone-${id}.png` })
    if (id === 'bssh') await page.setViewportSize(phone.viewport)
  }
  console.log(ids.join(' '), problems); await close()
}
async function hero() {
  const { page, problems, close } = await open(phone); await ready(page)
  await page.screenshot({ path: `${out}phone-home.png` })
  await page.touchscreen.tap(190, 545); await page.waitForTimeout(350); await page.screenshot({ path: `${out}phone-splash.png` })
  console.log('phone home', problems); await close()
}
async function wide() {
  const { page, problems, close } = await open(desk); await ready(page)
  await page.screenshot({ path: `${out}desktop-home.png` })
  await page.evaluate(() => { document.querySelector('#bitty').scrollIntoView({ behavior: 'instant' }) }); await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}desktop-bitty.png` })
  console.log('desktop', problems); await close()
}
await Promise.all([hero(), wide(), sections(['bond', 'banger', 'bring', 'bssh']), sections(['bvid', 'bitty', 'brash', 'bmoi', 'burst'])])
