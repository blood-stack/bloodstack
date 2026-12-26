import { open } from './proto-browser.mjs'
import { createHash } from 'node:crypto'
const h = b => createHash('md5').update(b).digest('hex')
await Promise.all(['reduce', 'no-preference'].map(async reducedMotion => {
  const { page, problems, close } = await open({ reducedMotion, viewport: { width: 800, height: 600 } })
  await page.waitForSelector('#fluid[data-ready]', { state: 'attached' }); await page.waitForTimeout(500)
  const a = h(await page.screenshot()); await page.waitForTimeout(500); const b = h(await page.screenshot())
  console.log(reducedMotion, a === b ? 'still' : 'moving', problems); await close()
}))
