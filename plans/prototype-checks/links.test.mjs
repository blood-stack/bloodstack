import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const read = path => readFileSync(new URL('../prototype/' + path, import.meta.url), 'utf8')

test('Every external link on the showcase opens in a new tab', () => {
  const html = read('index.html')
  const anchors = [...html.matchAll(/<a\b([^>]*)>/g)].map(match => match[1])
  const external = anchors.filter(attrs => /href="https?:\/\//.test(attrs))
  assert.ok(external.length > 30, 'the page still links out to every project')
  for (const attrs of external) {
    assert.match(attrs, /target="_blank"/, attrs)
    assert.match(attrs, /rel="noopener"/, attrs)
  }
})

test('Same-page links keep the current tab', () => {
  const html = read('index.html')
  const anchors = [...html.matchAll(/<a\b([^>]*)>/g)].map(match => match[1])
  const local = anchors.filter(attrs => /href="#/.test(attrs))
  assert.ok(local.length > 0, 'the index still uses in-page anchors')
  for (const attrs of local) assert.doesNotMatch(attrs, /target="_blank"/, attrs)
})

test('The Blink card sends external destinations to a new tab', () => {
  const viewer = read('blink/viewer.js')
  assert.match(viewer, /link\.target = offsite \? '_blank' : '_self'/)
  assert.match(viewer, /image\.target = offsite \? '_blank' : '_self'/)
})
