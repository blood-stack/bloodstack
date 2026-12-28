import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTags, preview, exportMeta, safePageUrl } from '../lib/blink-viewer.mjs'
import { fetchPublic } from '../lib/blink-guard.mjs'

const PAGE = 'https://example.com/post'

test('tags keep document order and lower-case keys', () => {
  const tags = parseTags(`<title>Example</title>
    <meta name="Description" content="Body text">
    <meta property="og:title" content="OG title">
    <meta name="twitter:title" content="Twitter title">
    <link rel="canonical" href="/post">
    <link rel="icon" href="/logo.svg" sizes="any">`)
  assert.deepEqual(tags.map(tag => tag.key), ['title', 'description', 'og:title', 'twitter:title', 'canonical', 'icon'])
  assert.equal(tags[0].value, 'Example')
})

test('slack prefers og:title and google prefers the title element', () => {
  const tags = parseTags(`<title>Page title</title>
    <meta property="og:title" content="Social title">
    <meta name="twitter:title" content="Card title">`)
  assert.equal(preview(tags, PAGE, 'slack').title, 'Social title')
  assert.equal(preview(tags, PAGE, 'google').title, 'Page title')
  assert.equal(preview(tags, PAGE, 'x').title, 'Card title')
})

test('missing fields fall back to the domain and are audited', () => {
  const card = preview(parseTags('<meta name="description" content="Only text">'), PAGE, 'slack')
  assert.equal(card.title, 'example.com')
  assert.equal(card.site, 'example.com')
  assert.ok(card.audit.includes('title from domain'))
  assert.ok(card.audit.includes('missing og:title'))
})

test('relative image, canonical and icon URLs resolve against the page', () => {
  const tags = parseTags(`<title>T</title>
    <meta property="og:image" content="/card.png">
    <link rel="canonical" href="/canon">
    <link rel="icon" href="/logo.svg" sizes="any">
    <link rel="apple-touch-icon" href="/apple.png" sizes="180x180">`)
  const card = preview(tags, PAGE, 'slack')
  assert.equal(card.image_url, 'https://example.com/card.png')
  assert.equal(card.canonical_url, 'https://example.com/canon')
  assert.equal(card.favicon_url, 'https://example.com/logo.svg')
  assert.ok(card.audit.includes('relative image_url resolved against page URL'))
})

test('edits win and reset truncation flags', () => {
  const tags = parseTags('<title>Short</title>')
  const long = 'A '.repeat(70)
  const card = preview(tags, PAGE, 'x', [{ key: 'title', value: long }])
  assert.equal(card.title, long.trim())
  assert.equal(card.truncated_title, true)
  assert.ok(card.audit.includes('title from edit'))
})

test('twitter:card selects the large card and falls back to inferred', () => {
  const tags = parseTags('<meta name="twitter:card" content="summary_large_image">')
  assert.equal(preview(tags, PAGE, 'x').card_variant, 'summary_large_image')
  assert.equal(preview(parseTags('<title>T</title>'), PAGE, 'x').card_variant, 'summary')
})

test('meta export escapes remote text', () => {
  const card = preview(parseTags('<meta property="og:title" content="A &amp; B <tag>">'), PAGE, 'slack')
  const meta = exportMeta(card)
  assert.match(meta, /og:title" content="A &amp; B &lt;tag&gt;"/)
})

test('page URLs reject credentials, ports and non-HTTP schemes', () => {
  for (const url of ['javascript:alert(1)', 'file:///etc/hosts', 'https://user@example.com',
    'https://example.com:8080/x', 'not a url'])
    assert.equal(safePageUrl(url), '')
  assert.equal(safePageUrl('https://example.com/x?y=1'), 'https://example.com/x?y=1')
})

test('the public guard refuses private, metadata and credential targets', async () => {
  for (const url of ['http://127.0.0.1', 'http://10.0.0.1', 'http://169.254.169.254',
    'http://[::ffff:127.0.0.1]', 'https://user@example.com', 'https://example.com:8443'])
    await assert.rejects(fetchPublic(url), /public|Expected/)
})

test('the standalone page posts to the viewer API and never loads remote images', () => {
  const html = readFileSync('plans/prototype/blink/index.html', 'utf8')
  assert.match(html, /\/api\/preview/)
  assert.match(html, /\/api\/image/)
  assert.match(html, /\/api\/meta/)
  assert.doesNotMatch(html, /img src="https:/)
  assert.match(html, /INITIAL = "https:\/\/bloodstack.dev"/)
})
