import assert from 'node:assert/strict'
import { open } from './proto-browser.mjs'
import { projects } from './inventory.test.mjs'

for (const width of [320, 1920]) {
  const phone = width === 320
  const { page, problems, close } = await open({
    viewport: { width, height: 640 }, reducedMotion: 'reduce', hasTouch: phone, isMobile: phone
  })
  try {
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(await page.locator('#toc ol a').evaluateAll(as => as.map(a => a.hash.slice(1))), projects)
    assert.deepEqual(await page.locator('section.project').evaluateAll(es => es.map(e => e.id)), projects)
    for (const target of ['.toc-label', '.toc-count']) assert.equal(await page.textContent(target), projects.length + ' projects')
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto')
    for (const id of ['brightwick', 'bullet']) {
      const game = page.locator('#' + id)
      assert.equal(await page.locator('.stamp[href="#' + id + '"]').innerText(), 'PLAY ' + id)
      assert.equal(await game.locator('h2').innerText(), id)
      const play = game.getByRole('button', { name: 'Play ' + id, exact: true })
      if (id === 'brightwick') {
        const poster = game.locator('.play img')
        await poster.scrollIntoViewIfNeeded()
        await poster.evaluate(img => img.decode())
        assert.equal(await poster.getAttribute('src'), 'brightwick-4.2.webp')
        assert.equal(await game.locator('iframe').getAttribute('title'), 'Brightwick 4.2 winter village game')
        const picture = await poster.boundingBox()
        const label = await play.locator('span').boundingBox()
        assert.ok(label.y >= picture.y + picture.height, 'Play leaves all four dancers visible')
      }
      assert.equal(await game.locator('iframe[src]').count(), 0)
      await page.route(new URL('/' + id + '/', page.url()).href, route => route.fulfill({ contentType: 'text/html', body: 'Game' }))
      if (phone) await play.tap()
      else await play.press('Enter')
      const frame = game.locator('iframe')
      assert.equal(await frame.getAttribute('src'), new URL('/' + id + '/', page.url()).href)
      assert.ok(await frame.isVisible())
      await frame.contentFrame().getByText('Game').waitFor()
      if (phone && id === 'bullet') {
        const tip = await game.locator('.try:visible').boundingBox()
        const menu = await page.locator('.toc-open').boundingBox()
        assert.ok(tip.y >= menu.y + menu.height, 'touch instructions clear the menu')
      }
      const bounds = await frame.boundingBox()
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 640)
      await game.getByRole('button', { name: 'Close game' }).click()
      assert.equal(await game.locator('iframe[src]').count(), 0)
      assert.ok(await play.evaluate(button => button === document.activeElement))
      assert.equal(await page.locator('iframe[src]').count(), 0)
    }
    await page.locator('#brightwick .play').click()
    await page.locator('#bullet .play').click()
    assert.equal(await page.locator('iframe[src]').count(), 1)
    assert.ok(await page.locator('#brightwick .play').isVisible())
    await page.locator('#bullet .controls button').click()
    // blunge ships as one offline page, so its card opens the hosted copy.
    const blunge = page.locator('#blunge')
    const blungeUrl = new URL('/blunge/', page.url()).href
    await page.route(blungeUrl, route => route.fulfill({ contentType: 'text/html', body: 'Arena' }))
    const arena = blunge.getByRole('button', { name: 'Play blunge', exact: true })
    if (phone) await arena.tap()
    else await arena.press('Enter')
    const arenaFrame = blunge.locator('iframe')
    assert.equal(await arenaFrame.getAttribute('src'), blungeUrl)
    await arenaFrame.contentFrame().getByText('Arena').waitFor()
    await blunge.getByRole('button', { name: 'Close game' }).click()
    assert.equal(await blunge.locator('iframe[src]').count(), 0)
    const use = async (id, name, result) => {
      const demo = page.locator('#' + id)
      const button = demo.getByRole('button', { name })
      if (phone) await button.tap()
      else await button.press('Enter')
      await demo.locator('output').filter({ hasText: result }).waitFor({ timeout: 3000 })
    }
    await use('boutme', /split/i, /3 windows/)
    await use('boutme', /split/i, /2 windows/)
    // bpdf walks its merged core cards; the last one names what is missing.
    await use('bpdf', /glyph cache/i, /core\/paint\.blood/)
    await use('bpdf', /outlines/i, /core\/cff\.blood/)
    await use('bpdf', /not started/i, /waves 4 to 7/)
    assert.match(await page.textContent('#bpdf output'), /PASS core passed=129/)
    // bskills cites a real file per skill.
    await use('bskills', /blood-web/i, /bullet\/scripts\/build\.mjs/)
    await use('bskills', /blood-taste/i, /official\/blood-code\/docs\/style\.md/)
    assert.match(await page.textContent('#bskills output'), /PASS all 9 skills/)
    // bspotify counts only the seconds spent playing, and a replayed play is free.
    const spotify = page.locator('#bspotify')
    for (const act of ['play', 'seek', 'pause', 'resume', 'stop']) {
      const button = spotify.locator(`[data-act=${act}]`)
      if (phone) await button.tap()
      else await button.press('Enter')
    }
    assert.match(await spotify.locator('output').innerText(), /17 s on the wall · 7 s heard/)
    await spotify.locator('[data-act=replay]').click()
    assert.match(await spotify.locator('output').innerText(), /unchanged at 7 s/)
    const blink = page.locator('#blink')
    await blink.locator('.bv-card strong').filter({ hasText: 'Bullet' }).waitFor({ timeout: 3000 })
    const audit = blink.locator('.bv-audit')
    await audit.locator('summary').click()
    await audit.getByText('Title from og:title', { exact: true }).waitFor()
    await blink.getByRole('tab', { name: 'Google' }).click()
    await audit.getByText('Title from title', { exact: true }).waitFor()
    // Beat frames its real /beat/?embed page; the frame reports its own height.
    await page.route(/\/beat\/\?embed=1/, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><p id="heatmap">Heatmap</p><script>parent.postMessage({type:"beat-embed-height",height:222},"*")</script>'
    }))
    const beat = page.locator('#beat')
    const submit = beat.getByRole('button', { name: 'Show heatmap' })
    assert.ok(await submit.isVisible())
    await beat.scrollIntoViewIfNeeded()
    const beatFrame = beat.locator('iframe')
    await beat.locator('iframe[src*="embed=1"]').waitFor()
    assert.match(await beatFrame.getAttribute('src'), /\/beat\/\?embed=1#Kevin-Mok/)
    await beatFrame.contentFrame().getByText('Heatmap').waitFor()
    await page.waitForFunction(() => parseFloat(document.querySelector('#beat iframe').style.height) > 0)
    assert.equal(await beatFrame.evaluate(el => el.style.height), '222px')
    await beat.locator('input').fill('octocat')
    await submit.click()
    assert.match(await beatFrame.getAttribute('src'), /\/beat\/\?embed=1#octocat/)
    assert.match(await beat.locator('.beat-meta b').innerText(), /@octocat/)
    await use('bmux', /isolate/i, /B → 2/)
    await use('bmux', /isolate/i, /B → 1/)
    await use('blooddisk', /phone/i, /Apparent.*6 GB/s)
    await use('blooddisk', /phone/i, /Allocated/)
    await use('bite', /select/i, /Clipboard +red moon/)
    await use('bite', /select/i, /Clipboard +empty/)
    await use('behold', /next match/i, /2 of 2/)
    await use('behold', /next match/i, /1 of 2/)
    await use('booker', /connect/i, /Phone +15:00/)
    await use('booker', /connect/i, /Phone +14:00/)
    await use('beam', /shadow/i, /shadow = true/)
    assert.notEqual(await page.locator('.beam-window').first().evaluate(e => getComputedStyle(e).boxShadow), 'none')
    await use('beam', /round/i, /corner-radius = 16/)
    const listing = page.locator('#bls output')
    const counter = page.locator('#bsrc output')
    assert.match(await listing.innerText(), /📁 src\/.*📜 notes\.md.*🎬 video\.mp4/s)
    assert.doesNotMatch(await listing.innerText(), /\.env/)
    assert.match(await counter.innerText(), /📊 bsrc.*🩸 Blood.*🧮 Total/s)
    await use('bls', /hidden/i, /📄 \.env/)
    await use('bls', /size/i, /🎬 video\.mp4.*8600 B.*📜 notes\.md.*230 B.*📄 \.env.*12 B/s)
    const colors = await listing.locator('span').evaluateAll(items => items.map(el => getComputedStyle(el).color))
    assert.equal(new Set(colors).size, 4)
    const checkReport = async values => {
      assert.deepEqual(await counter.locator('.counts > *').allTextContents(), [
        'Language', 'Files', 'Code', 'Comment', 'Blank', 'Total', '🩸 Blood', ...values, '🧮 Total', ...values
      ])
      assert.equal(await counter.locator('strong').evaluate(el => getComputedStyle(el).color), 'rgb(103, 232, 249)')
      assert.equal(await counter.locator('.counts > :last-child').evaluate(el => getComputedStyle(el).fontWeight), '700')
    }
    const appOnly = ['8', '629', '5', '39', '673']
    await checkReport(appOnly)
    await use('bsrc', /include core/i, /4,163/)
    await checkReport(['19', '4,163', '167', '235', '4,565'])
    assert.ok(await counter.evaluate(el => el.scrollWidth <= el.clientWidth))
    await use('bsrc', /include core/i, /629/)
    await checkReport(appOnly)
    const bps = page.locator('#bps')
    assert.ok(await bps.locator('#processes').isVisible())
    assert.equal(await bps.locator('[aria-controls="processes"]').getAttribute('aria-expanded'), 'true')
    assert.match(await bps.locator('output').innerText(), /PID 812 .*61%/)
    const history = bps.locator('polyline')
    const initial = await history.getAttribute('points')
    await use('bps', /video/i, /PID 810 .*52%/)
    assert.notEqual(await history.getAttribute('points'), initial)
    assert.equal(await bps.locator('.cpu-total').innerText(), '74% CPU')
    await use('bps', /browser/i, /3 processes/)
    assert.ok(await bps.locator('#processes').isHidden())
    await use('bps', /idle/i, /3 processes/)
    await use('bps', /browser/i, /PID 804 .*3%/)
    await use('bps', /page load/i, /PID 812 .*61%/)
    assert.equal(await history.getAttribute('points'), initial)
    await use('bouncer', /i3/i, /one session/)
    await use('bouncer', /ubuntu/i, /GDM.*boot/s)
    const quota = page.locator('#burn input')
    await quota.fill('25')
    assert.match(await page.textContent('#burn output'), /push 3\.0x/)
    await quota.press('End')
    assert.match(await page.textContent('#burn output'), /fast/)
    await use('blitzcord', /schedule/i, /due at 16:00/)
    await use('blitzcord', /advance/i, /16:00.*tea/s)
    await use('blitzcord', /reset/i, /14:00/)
    await use('bar', /workspace 2/i, /2 · editor.*40%/)
    await use('bar', /volume up/i, /2 · editor.*45%/)
    assert.deepEqual(await page.locator('#bar meter').evaluateAll(ms => ms.map(m => m.value)), [45, 45, 45])
    await use('bar', /workspace 1/i, /1 · shell.*45%/)
    await use('bar', /volume down/i, /1 · shell.*40%/)
    await use('board', /replay swipe/i, /Paint it red/)
    const focusedKey = async () => page.evaluate(() => document.activeElement.textContent)
    assert.equal(await focusedKey(), 'Backspace')
    await use('board', /backspace/i, /^Paint it $/)
    assert.match(await focusedKey(), /Replay swipe/)
    await use('board', /type b/i, /^Paint it b$/)
    assert.equal(await focusedKey(), 'blue')
    await use('board', /^blue$/i, /Paint it blue/)
    assert.equal(await focusedKey(), 'Backspace')
    await use('board', /backspace/i, /^Paint it blue$/)
    await use('board', /reset/i, /^Paint it $/)
    await page.locator('#bloodstack input').fill('20')
    const opacity = () => page.locator('#fluid').evaluate(e => getComputedStyle(e).opacity)
    assert.equal(await opacity(), '0.2')
    await use('bloodstack', /reset/i, /55%/)
    assert.equal(await opacity(), '0.55')
    for (const size of phone ? [320, 390, 639] : [640, 768, 900, 1280, 1440, 1760, 1913, 1920, 1921]) {
      await page.setViewportSize({ width: size, height: 640 })
      if (size >= 900 && size <= 1920) {
        const columns = await page.locator('#toc li').evaluateAll(items =>
          items.map(item => item.getBoundingClientRect().left))
        assert.equal(new Set(columns).size, 3, 'column count at ' + size)
        const rows = Math.ceil(projects.length / 3)
        assert.deepEqual(columns, projects.map((_, i) => columns[Math.floor(i / rows) * rows]))
      }
      const clipped = await page.evaluate(() => [...document.querySelectorAll(
        'html, .lead, .project, .rail, .body, .toc, .toc ol, .toc li, .lab button, .lab output, .lab pre'
      )].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.nodeName))
      assert.deepEqual(clipped, [], 'overflow at ' + size + 'px: ' + clipped)
    }
    assert.deepEqual(problems, [])
    console.log(width, '✓ catalog, interactions, reduced motion and horizontal fit')
  } finally {
    await close()
  }
}

// A reader without WebGL2 can still inspect the module and change the specimen.
{
  const { page, close, problems } = await open({ reducedMotion: 'reduce' })
  try {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : getContext.call(this, type, ...args)
      }
    })
    await page.reload()
    await page.locator('#bloodstack input').fill('30')
    assert.match(await page.textContent('#bloodstack output'), /30%.*sample only/)
    assert.equal(await page.locator('.specimen').evaluate(e => getComputedStyle(e).getPropertyValue('--opacity')), '0.3')
    assert.deepEqual(problems, [])
    console.log('✓ WebGL fallback')
  } finally {
    await close()
  }
}
