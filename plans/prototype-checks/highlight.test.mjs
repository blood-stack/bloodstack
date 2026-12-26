// Defining tests for the sample-file syntax highlighting. Run: node --test plans/prototype-checks/highlight.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { highlight } from '../prototype/app.js'

const span = (cls, text) => `<span class="tok-${cls}">${text}</span>`

test('Python keywords, functions, comments, numbers and strings', () => {
  const html = highlight('def step(self, burn):\n    # note\n    GRAVITY = 1.62\n    name = "hi & <b>"', 'py')
  assert.ok(html.includes(span('key', 'def')))
  assert.ok(html.includes(span('fn', 'step')))
  assert.ok(html.includes(span('comment', '# note')))
  assert.ok(html.includes(span('num', '1.62')))
  assert.ok(html.includes(span('const', 'GRAVITY')))
  assert.ok(html.includes(span('str', '"hi &amp; &lt;b&gt;"')))
})

test('JSON keys, strings, numbers and literals', () => {
  const html = highlight('{\n  "crew": 2,\n  "target": "Moon",\n  "ready": true\n}', 'json')
  assert.ok(html.includes(span('attr', '"crew"')))
  assert.ok(html.includes(span('str', '"Moon"')))
  assert.ok(html.includes(span('num', '2')))
  assert.ok(html.includes(span('key', 'true')))
})

test('Markdown headings, bold text and inline code', () => {
  const html = highlight('# moon-lander\n\nLand **softly** and `run` it.', 'md')
  assert.ok(html.includes(span('head', '# moon-lander')))
  assert.ok(html.includes(span('key', '**softly**')))
  assert.ok(html.includes(span('code', '`run`')))
})

test('unknown languages stay plain and escaped', () => {
  assert.equal(highlight('<script>', 'txt'), '&lt;script&gt;')
})
