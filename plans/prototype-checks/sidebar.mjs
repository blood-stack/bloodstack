// On a phone the index stays a drawer behind the hamburger. On a widescreen
// desktop it becomes a fixed sidebar in the empty margin left of the content
// column, so the projects keep the full width. Mid-size desktops keep the
// inline directory above the first section.
import { open } from './proto-browser.mjs'
import { projects } from './inventory.test.mjs'

const lastHash = '#' + projects.at(-1)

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
  const fits = await page.locator('#toc').evaluate(toc => {
    const nav = toc.getBoundingClientRect()
    const title = toc.querySelector('h2').getBoundingClientRect()
    const list = toc.querySelector('ol')
    return title.left >= nav.left && title.right <= nav.right && title.bottom <= list.getBoundingClientRect().top
      && toc.scrollWidth <= toc.clientWidth && list.scrollWidth <= list.clientWidth
  })
  const last = page.locator('#toc a').last()
  await last.scrollIntoViewIfNeeded()
  const reached = await last.evaluate((a, hash) => {
    const box = a.getBoundingClientRect()
    const toc = a.closest('nav')
    return a.hash === hash && box.bottom <= innerHeight + 1 && box.top >= 0
      && (toc.scrollHeight <= toc.clientHeight || toc.scrollTop > 0)
  }, lastHash)
  const original = await page.evaluateHandle(() => document)
  const select = async hash => {
    const selector = `#toc a[href="${hash}"]`
    const link = page.locator(selector)
    if (expect === 'drawer') await link.tap()
    else if (expect === 'sidebar') await link.click()
    else await link.press('Enter')
    await page.waitForSelector(selector + '[aria-current="location"]', { state: 'attached', timeout: 3000 })
  }
  await select(lastHash)
  const arrived = await page.evaluate(({original, hash}) => document === original && location.hash === hash
    && document.querySelector('#toc [aria-current="location"]')?.hash === location.hash
    && !document.body.hasAttribute('data-toc-open')
    && document.querySelector(':target').getBoundingClientRect().top < innerHeight, {original, hash:lastHash})
    && page.context().pages().length === 1
  if (expect === 'drawer') await page.locator('.toc-open').tap()
  await select('#top')
  const returned = await page.evaluate(original => document === original && scrollY === 0
    && document.activeElement.matches('header#top') && !document.body.hasAttribute('data-toc-open'), original)
    && page.context().pages().length === 1
  const ok = expect === 'sidebar'
    ? before.position === 'fixed' && before.visible && !before.hamburger && before.columns === 1
      && before.right <= before.mainLeft - 16 && after.position === 'fixed' && after.left === before.left
    : expect === 'inline'
      ? before.position === 'static' && before.visible && !before.hamburger && before.columns === 3
    : before.position === 'fixed' && !before.visible && before.hamburger && opened.drawer && opened.right >= options.viewport.width - 2
  console.log(name, JSON.stringify({ before, after, opened, fits, reached, arrived, returned }), 'problems', problems)
  if (!ok || !fits || !reached || !arrived || !returned || problems.length) process.exitCode = 1
  await close()
}

await Promise.all([
  check('widescreen', { viewport: { width: 2000, height: 720 }, reducedMotion: 'reduce' }, 'sidebar'),
  check('desktop', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, 'inline'),
  check('phone', { viewport: { width: 320, height: 580 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true }, 'drawer'),
])
