// Capture looping GIFs of the featured three from their live bloodstack.dev demos.
// Run: node scripts/profile-gifs.mjs <out-dir> [--only id,id,...] [--keep]
// Needs Google Chrome and ffmpeg; PLAYWRIGHT_FROM points at a checkout with @playwright/test.
// Video rendering also needs Playwright's own ffmpeg: `npx playwright install ffmpeg`.
// Every GIF loops, stays under 8 MB, and is cut from a short, deliberate window
// of the recording so it never opens on a blank frame.
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const out = resolve(process.argv[2] ?? '.local/profile-gifs')
const only = (process.argv[3] === '--only' ? process.argv[4] : '').split(',').filter(Boolean)
const keep = process.argv.includes('--keep')
await mkdir(out, { recursive: true })

const from = process.env.PLAYWRIGHT_FROM ?? '/home/kevin/coding/portfolio-site/package.json'
const { chromium } = createRequire(from)('@playwright/test')

// The featured set is the first three sections of the showcase. Bullet and
// Brightwick play on their own routes; bvid plays inside the showcase.
const demos = {
  bullet: {
    url: 'https://bloodstack.dev/bullet/',
    ready: page => page.waitForSelector('canvas', { state: 'attached' }),
    start: 4.4,
    length: 3.4,
    act: async page => {
      await page.waitForTimeout(1200)
      const box = await page.locator('canvas').boundingBox()
      await page.mouse.move(box.x + box.width * .66, box.y + box.height * .52, { steps: 8 })
      await page.waitForTimeout(900)
      await page.mouse.down()
      await page.waitForTimeout(120)
      await page.mouse.up()
      await page.waitForTimeout(6000)
    },
  },
  brightwick: {
    url: 'https://bloodstack.dev/brightwick/',
    ready: page => page.waitForSelector('canvas', { state: 'attached' }),
    start: 3.3,
    length: 4.2,
    act: async page => {
      await page.waitForTimeout(900)
      // Greet Filippe at the courtyard entrance, then walk up toward the house.
      await page.keyboard.press('e')
      await page.waitForTimeout(1800)
      await page.keyboard.press('e')
      await page.waitForTimeout(600)
      await page.keyboard.down('w')
      await page.waitForTimeout(1600)
      await page.keyboard.up('w')
      await page.waitForTimeout(2000)
    },
  },
  bvid: {
    url: 'https://bloodstack.dev/#bvid',
    ready: async page => {
      await page.waitForSelector('#fluid[data-ready]', { state: 'attached' })
      await page.locator('#bvid').scrollIntoViewIfNeeded()
    },
    start: 3.6,
    length: 3.4,
    act: async page => {
      await page.waitForTimeout(900)
      // Step the paused clip so both drops visibly jump by 100 ms.
      const step = page.locator('#bvid button', { hasText: '+100 ms' })
      for (let i = 0; i < 3; i++) {
        await step.click()
        await page.waitForTimeout(900)
      }
      await page.waitForTimeout(1200)
    },
  },
}

// Legible in a 320 px profile cell, small enough to stay under 8 MB even on a
// noisy WebGL scene.
const ladders = [
  { width: 880, fps: 12, colors: 160, dither: 'bayer:bayer_scale=3' },
  { width: 760, fps: 10, colors: 128, dither: 'bayer:bayer_scale=5' },
  { width: 640, fps: 8, colors: 96, dither: 'none' },
]

const ids = only.length ? only : ['bullet', 'brightwick', 'bvid']
const dir = await mkdtemp(join(tmpdir(), 'bloodstack-gifs-'))
// SwiftShader in headless Chrome drops the games to about 1 fps, so ask for
// the real GPU and keep the capture honest at the frame rate the page renders.
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
})

async function encode(name, video, settings, demo) {
  const file = join(out, name + '.gif')
  const trim = ['-ss', String(demo.start), '-t', String(demo.length)]
  const scale = `scale=${settings.width}:-2:flags=lanczos`
  const palette = join(dir, name + '.png')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...trim, '-i', video,
    '-vf', `${scale},fps=${settings.fps},palettegen=max_colors=${settings.colors}:stats_mode=diff`, palette])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...trim, '-i', video, '-i', palette,
    '-lavfi', `${scale},fps=${settings.fps},paletteuse=dither=${settings.dither}:diff_mode=rectangle`,
    '-loop', '0', file])
  return file
}

for (const id of ids) {
  const demo = demos[id]
  if (!demo) throw new Error(`No demo for ${id}`)
  const context = await browser.newContext({
    viewport: { width: 900, height: 560 },
    recordVideo: { dir, size: { width: 900, height: 560 } },
  })
  const page = await context.newPage()
  const problems = []
  page.on('pageerror', e => problems.push(`${id}: ${e.message}`))
  await page.goto(demo.url, { waitUntil: 'load' })
  await demo.ready(page)
  // A live frame counter would print a misleading number in a recorded GIF.
  await page.addStyleTag({ content: '#fps, #stats { display: none !important }' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  await demo.act?.(page)
  if (problems.length) throw new Error(problems.join('\n'))
  const video = await page.video().path()
  await context.close()
  if (keep) console.log(`kept ${video}`)
  let best
  for (const settings of ladders) {
    const file = await encode(id, video, settings, demo)
    best = { file, settings, size: (await stat(file)).size }
    if (best.size < 8_000_000) break
  }
  if (best.size >= 8_000_000) throw new Error(`${id}: ${best.size} bytes even at ${JSON.stringify(best.settings)}`)
  console.log(`${id} ${best.file} ${best.size} bytes at ${best.settings.width}px ${best.settings.fps}fps ${best.settings.colors} colours`)
}

await browser.close()
if (!keep) await rm(dir, { recursive: true, force: true })
console.log((await readdir(out)).join('\n'))
