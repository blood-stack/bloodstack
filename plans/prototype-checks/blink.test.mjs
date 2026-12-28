import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Blink previews the deployed Bullet page on five platforms', () => {
  const read = path => readFileSync(new URL('../prototype/' + path, import.meta.url), 'utf8')
  const html = read('blink/index.html')
  assert.deepEqual([...html.matchAll(/role="tab"[^>]*>([^<]+)/g)].map(m => m[1]),
    ['Facebook', 'X', 'LinkedIn', 'Slack', 'Google'])
  assert.ok(html.includes("new URL('/bullet/', location.origin)"))
  assert.ok(html.includes('<span id="example">Example</span>'))
  assert.ok(html.includes("example.hidden = Boolean(value)"))
  const game = read('bullet/index.html')
  for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:image', 'og:url']) {
    assert.ok(game.includes('="' + tag + '" content="'), tag)
    if (tag !== 'og:url') assert.ok(html.includes(tag), tag)
    else assert.ok(html.includes('Destination from page URL'))
  }
})
