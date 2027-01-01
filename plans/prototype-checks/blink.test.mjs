import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Blink previews the deployed Bullet page on five platforms', () => {
  const read = path => readFileSync(new URL('../prototype/' + path, import.meta.url), 'utf8')
  const viewer = read('blink/viewer.js')
  const html = read('blink/index.html')
  assert.ok(viewer.includes('for (const name of [\'Facebook\', \'X\', \'LinkedIn\', \'Slack\', \'Google\'])'))
  assert.ok(viewer.includes("new URL('/bullet/', location.origin)"))
  assert.ok(viewer.includes("element('span', 'Example')"))
  assert.ok(viewer.includes('example.hidden = Boolean(value)'))
  // The standalone page ships one inline bundle, so it loads no module and
  // never requests a sibling file; inline.js keeps the shared viewer import.
  assert.ok(html.includes('<script>'))
  assert.ok(!html.includes('type="module"'))
  const game = read('bullet/index.html')
  for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:image', 'og:url']) {
    assert.ok(game.includes('="' + tag + '" content="'), tag)
    if (tag !== 'og:url') assert.ok(viewer.includes(tag), tag)
    else assert.ok(viewer.includes('Destination from page URL'))
  }
})

test('The landing page embeds the same Blink viewer inline and links to /blink/', () => {
  const read = path => readFileSync(new URL('../prototype/' + path, import.meta.url), 'utf8')
  const html = read('index.html')
  const section = html.split('<section class="project" id="blink"')[1].split('</section>')[0]
  assert.ok(section.includes('href="/blink/"'), 'keeps the standalone link')
  assert.ok(section.includes('class="blink-viewer inline" data-blink'), 'mounts the shared viewer inline')
  assert.ok(html.includes('<link rel="stylesheet" href="blink/viewer.css">'))
  assert.ok(html.includes('<script type="module" src="blink/inline.js"></script>'))
  assert.ok(read('blink/inline.js').includes("from './viewer.js'"))
})
