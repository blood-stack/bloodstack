import { open } from './proto-browser.mjs'
const run = async (name, o) => {
  const { page, problems, close } = await open(o)
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' }); await page.waitForTimeout(2000)
  const h = o.viewport.height, total = await page.evaluate(() => document.documentElement.scrollHeight)
  let i = 0
  for (let y = 0; y < total; y += h - 40) { await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(150); await page.screenshot({ path: `m-${name}-${String(i++).padStart(2, 0)}.png` }) }
  console.log(name, 'shots', i, 'overflow', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'problems', problems)
  if (name === 'phone') {
    await page.click('#t-repaired'); await page.click('[data-act=open]'); await page.click('[data-act=drop]'); await page.click('.tasks button'); await page.click('[data-side=live]'); await page.waitForTimeout(900)
    console.log(await page.evaluate(() => ({ repaired: !document.querySelector('#p-repaired').hidden, status: [...document.querySelectorAll('[role=status]')].map(e => e.textContent), log: document.querySelector('.log').lastChild.textContent, small: [...document.querySelectorAll('button,.source,nav a')].filter(e => e.offsetParent && e.offsetHeight < 44).map(e => e.textContent) })))
  }
  await close()
}
await Promise.all([run('phone', { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true }), run('desk', { viewport: { width: 1440, height: 900 } }), run('tiny', { viewport: { width: 320, height: 640 }, isMobile: true })])
