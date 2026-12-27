// Desktop drags must belong to the fluid behind the page, not to text selection.
// Phones keep normal text selection. Interactive UI keeps its clicks and scrolling.
import { open } from './proto-browser.mjs'

const drag = async page => {
  const box = await page.locator('.lead').first().boundingBox()
  await page.mouse.move(box.x + 12, box.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 20, box.y + box.height - 6, { steps: 8 })
  await page.mouse.up()
  return page.evaluate(() => ({
    selected: getSelection().toString(),
    selectable: getComputedStyle(document.body).userSelect,
  }))
}

// The demos, sliders and window wheel must keep working with the mouse.
const ui = async page => {
  const shells = () => page.locator('.tiles span').count()
  const before = await shells()
  await page.locator('[data-act=open]').click()
  const after = await shells()
  await page.locator('#bond input[type=range]').fill('200')
  const size = await page.locator('.wall').evaluate(e => e.style.getPropertyValue('--size'))
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(200)
  return page.evaluate(({ before, after, size }) => ({ before, after, size, scrolled: scrollY > 0 }), { before, after, size })
}

const check = async (name, options, expected) => {
  const { page, problems, close } = await open(options)
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' })
  const got = await drag(page)
  // On desktop the drag must select nothing; a phone keeps its text selection.
  const ok = expected === 'none'
    ? got.selected === '' && got.selectable === 'none'
    : got.selected !== '' && got.selectable !== 'none'
  console.log(name, JSON.stringify(got), 'problems', problems)
  if (!ok || problems.length) process.exitCode = 1
  if (expected === 'none') {
    const worked = await ui(page)
    const good = worked.after > worked.before && worked.size === '200px' && worked.scrolled
    console.log(name, 'ui', JSON.stringify(worked))
    if (!good) process.exitCode = 1
  }
  await close()
}

await Promise.all([
  check('desk', { viewport: { width: 1440, height: 900 } }, 'none'),
  check('phone', { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true }, 'text'),
])
