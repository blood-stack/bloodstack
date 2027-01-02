// Copy Blunge's offline page into the showcase and keep its link-preview tags.
// Run: node scripts/blunge-page.mjs [--check]
// The game itself is one 97,631-byte file with no external requests; this only
// adds the head tags that make a shared link show the real arena capture.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const source = '../blunge/dist/index.html'
const poster = '../blunge/bench/desktop.png'
const dir = 'plans/prototype/blunge'
const page = dir + '/index.html'
const card = dir + '/social-preview.png'
const image = 'https://bloodstack.dev/blunge/social-preview.png'

const tags = `<meta name="description" content="A first-person blade arena: parry a plasma bolt, skim past one for speed, and a clean strike launches you again.">
<meta property="og:title" content="Blunge — first-person blade arena">
<meta property="og:description" content="A first-person arena fight in one offline page: the simulation, arena and combat are Blood in WebAssembly, the renderer is TypeScript on WebGL2.">
<meta property="og:image" content="${image}">
<meta property="og:url" content="https://bloodstack.dev/blunge/">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<link rel="canonical" href="https://bloodstack.dev/blunge/">`

function build() {
  const game = readFileSync(source, 'utf8')
  const anchor = '<meta name="theme-color" content="#0b0c10">'
  assert.equal(game.split(anchor).length, 2, 'theme-color anchor moved in the game page')
  return game.replace(anchor, anchor + '\n' + tags)
}

if (process.argv.includes('--check')) {
  assert.equal(readFileSync(page, 'utf8'), build(), 'plans/prototype/blunge/index.html differs from the game page plus tags')
  assert.equal(readFileSync(card).subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'the blunge card is not a PNG')
  console.log('✅ ' + page + ' is the game page plus the link-preview tags')
} else {
  mkdirSync(dir, { recursive: true })
  writeFileSync(page, build())
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', poster,
    '-vf', 'scale=1280:720:flags=lanczos,crop=1280:640:0:40', '-q:v', '3', card])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', poster,
    '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', 'plans/prototype/blunge.jpg'])
  console.log('📦 ' + page + ' and its poster written from ' + source)
}
