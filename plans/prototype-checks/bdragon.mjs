// Drag the sample popup with a real mouse, use its buttons, and check the index columns.
import assert from 'node:assert/strict'
import { open } from './proto-browser.mjs'

const { page, problems, close } = await open({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(8000)
try {
  const at = selector => page.locator('#bdragon ' + selector)
  const lefts = await page.locator('#toc ol li').evaluateAll(items => items.map(e => Math.round(e.getBoundingClientRect().left)))
  assert.equal(new Set(lefts).size, 3, 'the index stays in three columns')
  await at('.popup').scrollIntoViewIfNeeded()
  await at('.popup').dragTo(at('.target'))
  assert.match(await at('.target').innerText(), /brightwick\.jpg · bullet\.jpg · burst-preview\.png/)
  assert.match(await at('output').innerText(), /3 files dropped/)
  await page.reload()
  assert.equal(await at('button').nth(0).isDisabled(), true)
  await at('button').nth(1).click()
  await at('button').nth(1).click()
  assert.match(await at('figcaption').innerText(), /burst-preview\.png\s*3 \/ 3/)
  assert.equal(await at('button').nth(1).isDisabled(), true)
  await at('button').nth(2).click()
  assert.match(await at('output').innerText(), /3 files dropped/)
  if (process.argv[2]) {
    await at('button').nth(0).click()
    await page.locator('#bdragon').screenshot({ path: process.argv[2] })
  }
  assert.deepEqual(problems, [])
  console.log('PASS bdragon drag, buttons and three index columns')
} finally { await close() }
