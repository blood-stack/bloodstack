import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Blink invites a URL without prefilling Bullet', () => {
  const html = readFileSync('plans/prototype/blink/index.html', 'utf8')
  const input = html.match(/<input[^>]*>/)?.[0] || ''
  assert.match(input, /placeholder="Enter your URL to preview"/)
  assert.doesNotMatch(input, /value=/)
})

import { preview, metadata } from '../api/blink.mjs'

test('rejects private targets, credentials and unsupported schemes', async () => {
  for (const url of ['http://127.1', 'http://[::ffff:127.0.0.1]', 'http://169.254.169.254',
    'http://10.0.0.1', 'file:///etc/hosts', 'https://user@example.com', 'https://example.com:8080']) {
    await assert.rejects(preview(new URL(url)), /public/)
  }
})

test('extracts metadata without executing or returning page scripts', () => {
  assert.deepEqual(metadata('<title>A &amp; B</title><meta property="og:image" content="/a.png"><script>bad()</script>'),
    { title: 'A & B', tags: { 'og:image': '/a.png' } })
})
