// Compose assets/social-preview.png from the real site header.
// Run: node scripts/social-preview.mjs
// Needs Google Chrome and a checkout whose package.json resolves @playwright/test;
// set PLAYWRIGHT_FROM=/path/to/checkout/package.json to point at it.
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../plans/prototype/', import.meta.url))
const out = fileURLToPath(new URL('../assets/social-preview.png', import.meta.url))
// The site serves its own copy for the og:image tag.
const siteOut = fileURLToPath(new URL('../plans/prototype/social-preview.png', import.meta.url))
const from = process.env.PLAYWRIGHT_FROM ?? '/home/kevin/coding/portfolio-site/package.json'
const { chromium } = createRequire(from)('@playwright/test')
const types = { '.html': 'text/html', '.wasm': 'application/wasm', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }

const server = createServer(async (req, res) => {
  const path = normalize(new URL(req.url, 'http://x').pathname)
  try {
    const body = await readFile(join(root, path === '/' ? 'index.html' : path))
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({ channel: 'chrome' })

// The card is 1280x640: the site header on top, a caption band under it.
const hero = await browser.newPage({ viewport: { width: 1280, height: 520 } })
await hero.goto(`http://127.0.0.1:${server.address().port}/`)
await hero.waitForSelector('#fluid[data-ready]', { state: 'attached' })
// Hide the live frame counter: a still of one headless capture would print a
// misleading number on the card.
await hero.addStyleTag({ content: `
  #fps { display: none !important }
` })
await hero.addStyleTag({ content: `
  header { padding-block: 10px; min-height: 100svh }
  .bloodstack { width: 620px; margin-bottom: 14px }
  header .lead { font-size: 20px; line-height: 1.6 }
  header .note { margin-top: 10px; font-size: 15px; line-height: 1.4 }
  header nav { margin-top: 8px; font-size: 15px }
` })
await hero.evaluate(async () => {
  await document.fonts.ready
  if (document.querySelector('header').offsetHeight > innerHeight) throw new Error('Header exceeds card')
})
await hero.waitForTimeout(1500)
const count = await hero.locator('#toc ol li').count()
const shot = await hero.screenshot({ type: 'png' })

const card = hero
await card.setViewportSize({ width: 1280, height: 640 })
await card.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Hack; src: url(fonts/hack-regular.woff2) format("woff2"); font-weight: 400; font-display: swap }
@font-face { font-family: Hack; src: url(fonts/hack-bold.woff2) format("woff2"); font-weight: 700; font-display: swap }
:root { --ground: #0a0a0a; --surface: #131211; --rule: #343230; --red: #ea2a43; --red-text: #ff4258; --ink: #f4f2ee; --body: #a8a5a0 }
* { box-sizing: border-box }
body { margin: 0; background: var(--ground); color: var(--body); font: 400 17px/1.7 Hack, monospace }
header { height: 520px; overflow: hidden; background: #0a0a0a }
header img { display: block; width: 1280px; height: auto }
footer { height: 120px; border-top: 1px solid var(--rule); padding: 14px 40px 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 32px }
footer p { margin: 0 }
.kicker { font: 700 13px/1.2 Hack, monospace; text-transform: uppercase; letter-spacing: .06em; color: var(--ink) }
.kicker b { color: var(--red-text); font-weight: 700 }
.pitch { font-size: 26px; line-height: 1.25; color: var(--ink); margin-top: 7px !important; white-space: nowrap }
.pitch em { font-style: normal; color: var(--red-text) }
.note { margin-top: 5px !important; font-size: 14px; line-height: 1.3; color: var(--body); white-space: nowrap }
.urls { text-align: right; font: 700 13.5px/1.7 Hack, monospace; color: var(--body); letter-spacing: .01em; white-space: nowrap }
.urls p + p { font-size: 19px; line-height: 1.5; color: var(--red-text) }
</style></head><body>
<header><img src="data:image/png;base64,${Buffer.from(shot).toString('base64')}" alt=""></header>
<footer>
  <div><p class="kicker"><b>bloodstack</b> / blood</p><p class="pitch">Play <em>Bullet</em> and <em>Brightwick</em> now.</p><p class="note">${count} projects in the Blood ecosystem. Tools, prototypes and games by Kevin Mok.</p></div>
  <div class="urls"><p>github.com/blood-stack/bloodstack</p><p>bloodstack.dev</p></div>
</footer>
</body></html>`)
await card.evaluate(async () => {
  await document.fonts.ready
  if ([...document.fonts].some(face => face.status !== 'loaded')) throw new Error('Missing Hack font')
})
const png = await card.screenshot({ type: 'png' })

await writeFile(out, png)
await writeFile(siteOut, png)
console.log(`wrote ${out} and ${siteOut} (${png.length} bytes)`)
await browser.close()
server.close()
