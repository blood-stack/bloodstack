// Capture the organization profile previews from the local showcase.
// Run: node scripts/profile-shots.mjs <out-dir> [--only id,id,...]
// Writes one JPEG per showcase section plus home.jpg at 1440x900.
// Needs Google Chrome; PLAYWRIGHT_FROM points at a checkout with @playwright/test.
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { open } from '../plans/prototype-checks/proto-browser.mjs'

const out = resolve(process.argv[2] ?? '.local/profile-shots')
const only = (process.argv[3] === '--only' ? process.argv[4] : '').split(',').filter(Boolean)
await mkdir(out, { recursive: true })

const desk = { viewport: { width: 1440, height: 900 } }
const quality = 82

// Section id -> interaction that shows the state the profile caption describes.
const acts = {
  bond: async page => { await page.locator('#bond input[type=range]').fill('150') },
  bps: async page => { await page.locator('#bps .controls button', { hasText: 'Video' }).click() },
  bmux: async page => { await page.locator('#bmux button').click() },
  bar: async page => { await page.getByRole('button', { name: 'Workspace 2' }).click(); await page.getByRole('button', { name: 'Volume up' }).click() },
  bitty: async page => { await page.locator('#bitty [data-act=open]').click() },
  // Suggestions only appear before a swipe, so type b first.
  board: async page => { await page.locator('#board button', { hasText: 'Type b' }).click() },
  brash: async page => { await page.locator('#t-repaired').click() },
  blitzcord: async page => { await page.locator('#blitzcord button', { hasText: 'Schedule' }).click(); await page.locator('#blitzcord button', { hasText: 'Advance 2h' }).click() },
  bls: async page => { await page.locator('#bls button', { hasText: 'By size' }).click() },
  bring: async page => { await page.locator('#bring .tasks button').first().click() },
  bmoi: async page => { await page.locator('[data-side=live]').click() },
  booker: async page => { await page.locator('#booker button').click() },
  burst: async page => {
    const box = await page.locator('#burst .shot').boundingBox()
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * .22)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * .76, box.y + box.height * .78, { steps: 6 })
    await page.mouse.up()
  },
}

async function capture() {
  const { page, problems, close } = await open(desk)
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  // A still of one headless run would print a misleading frame count.
  await page.addStyleTag({ content: '#fps { display: none !important }' })
  await page.waitForTimeout(1500)
  try {
    if (!only.length || only.includes('home')) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${out}/home.jpg`, type: 'jpeg', quality })
      console.log('home')
    }
    const ids = await page.locator('.project').evaluateAll(s => s.map(e => e.id))
    for (const id of ids) {
      // The blink card prints the origin it read, so it has to come from the
      // public site rather than a loopback port.
      if (id === 'blink') continue
      if (only.length && !only.includes(id)) continue
      const section = page.locator(`#${id}`)
      await section.evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }))
      await page.waitForTimeout(400)
      if (acts[id]) await acts[id](page)
      // Leave no focus ring from the interaction on the card.
      await page.evaluate(() => document.activeElement?.blur())
      await page.waitForTimeout(700)
      const scene = page.locator(`#${id} .body`)
      await scene.screenshot({ path: `${out}/${id}.jpg`, type: 'jpeg', quality })
      console.log(id)
    }
    if (problems.length) throw new Error(`Page problems: ${problems.join('; ')}`)
  } finally {
    await close()
  }

  if (only.length && !only.includes('blink')) return
  const live = await open({ ...desk, url: 'https://bloodstack.dev/' })
  try {
    await live.page.addStyleTag({ content: '#fps { display: none !important }' })
    const section = live.page.locator('#blink')
    await section.evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await live.page.waitForFunction(() => {
      const card = document.querySelector('#blink .bv-card')
      return card && !card.textContent.includes('Loading')
    })
    await live.page.evaluate(() => document.activeElement?.blur())
    await live.page.waitForTimeout(1200)
    await live.page.locator('#blink .body').screenshot({ path: `${out}/blink.jpg`, type: 'jpeg', quality })
    console.log('blink (live)')
    const bad = live.problems.filter(p => !p.startsWith('404 https://bloodstack.dev/#'))
    if (bad.length) throw new Error(`Live page problems: ${bad.join('; ')}`)
  } finally {
    await live.close()
  }
}

await capture()
console.log(`Saved profile previews to ${out}`)
