import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../prototype/', import.meta.url))
// Borrow the sibling checkout's Playwright so this site keeps zero dependencies.
const from = process.env.PLAYWRIGHT_FROM ?? '/home/kevin/coding/portfolio-site/package.json'
const { chromium } = createRequire(from)('@playwright/test')
const types = { '.html': 'text/html', '.wasm': 'application/wasm', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }

export async function open(options = {}) {
  const { url, ...browserOptions } = options
  const server = createServer(async (req, res) => {
    const path = normalize(new URL(req.url, 'http://x').pathname)
    try {
      const file = path.endsWith('/') ? path + 'index.html' : path
      const body = await readFile(join(root, file === '/' ? 'index.html' : file))
      res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body)
    } catch { res.writeHead(404).end() }
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage(browserOptions)
  const problems = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`) })
  await page.goto(url ?? `http://127.0.0.1:${server.address().port}/`)
  return { page, problems, close: async () => { await browser.close(); server.close() } }
}
