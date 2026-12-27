// On a phone the index stays a drawer behind the hamburger. On a widescreen
// desktop it becomes a fixed sidebar in the empty margin left of the content
// column, so the projects keep the full width. Mid-size desktops keep the
// inline card grid above the first section.
import { open } from './proto-browser.mjs'

const read = page => page.evaluate(() => {
  const toc = document.querySelector('#toc')
  const box = toc.getBoundingClientRect()
  const main = document.querySelector('main').getBoundingClientRect()
  const style = getComputedStyle(toc)
  return {
    position: style.position,
    visible: style.visibility !== 'hidden' && box.width > 0,
    left: Math.round(box.x), right: Math.round(box.right), width: Math.round(box.width),
    mainLeft: Math.round(main.x),
    columns: getComputedStyle(toc.querySelector('ol')).gridTemplateColumns.split(' ').length,
    hamburger: getComputedStyle(document.querySelector('.toc-open')).display !== 'none',
    drawer: document.body.hasAttribute('data-toc-open'),
    scrolled: scrollY,
  }
})

const check = async (name, options, expect) => {
  const { page, problems, close } = await open(options)
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  const before = await read(page)
  await page.evaluate(() => { document.querySelector('#bond').scrollIntoView({ behavior: 'instant' }) })
  await page.waitForTimeout(200)
  const after = await read(page)
  if (expect === 'drawer' && !before.drawer) {
    await page.click('.toc-open')
    await page.waitForTimeout(400)
  }
  const opened = await read(page)
  const ok = expect === 'sidebar'
    ? before.position === 'fixed' && before.visible && !before.hamburger && before.columns === 1
      && before.right <= before.mainLeft - 16 && after.position === 'fixed' && after.left === before.left
    : expect === 'inline'
      ? before.position === 'static' && before.visible && !before.hamburger && before.columns === 3
    : before.position === 'fixed' && !before.visible && before.hamburger && opened.drawer && opened.right >= 412 - 2
  console.log(name, JSON.stringify({ before, after, opened }), 'problems', problems)
  if (!ok || problems.length) process.exitCode = 1
  await close()
}

await Promise.all([
  check('widescreen', { viewport: { width: 2000, height: 1125 } }, 'sidebar'),
  check('desktop', { viewport: { width: 1440, height: 900 } }, 'inline'),
  check('phone', { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true }, 'drawer'),
])
