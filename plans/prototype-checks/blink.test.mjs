import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Blink previews the deployed Bullet page on five platforms', () => {
  const read = path => readFileSync(new URL('../prototype/' + path, import.meta.url), 'utf8')
  const html = read('blink/index.html')
  assert.deepEqual([...html.matchAll(/role="tab"[^>]*>([^<]+)/g)].map(m => m[1]),
    ['Facebook', 'X', 'LinkedIn', 'Slack', 'Google'])
  assert.match(html, /fetch\('\/bullet\/'\)/)
  const game = read('bullet/index.html')
  for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:image', 'og:url']) {
    assert.ok(game.includes('="' + tag + '" content="'), tag)
    assert.ok(html.includes(tag), tag)
  }
})
