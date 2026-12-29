import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Projects with commits by Kevin Mok.
export const projects = [
  'bullet', 'brightwick', 'bvid', 'bond', 'bloodstack', 'boutme', 'blink',
  'burst', 'beam', 'bps',
  'bitty', 'bmux', 'banger', 'blooddisk', 'board', 'bar',
  'bite', 'burn', 'bring',
  'brash', 'blitzcord', 'bls', 'behold',
  'bsrc', 'bouncer', 'bssh', 'booker', 'bmoi'
]

if (process.argv[1] === fileURLToPath(import.meta.url)) test('deep links, index and source attribution survive without JavaScript', () => {
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8')
  assert.ok(html.includes('<link rel="canonical" href="https://bloodstack.dev/">'))
  assert.ok(html.includes('<meta property="og:url" content="https://bloodstack.dev/">'))
  assert.equal(html.split('aria-label="Elsewhere">')[1].split('</nav>')[0],
    '<a href="https://github.com/blood-stack"><span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg> bloodstack</span></a><a href="https://kevin-mok.com/"><span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 6l6 6-6 6 M13 19h7"/></svg> kevin-mok.com</span></a><a href="https://blood-lang.org/"><span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5c4 5 6.5 8.2 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.3 2.5-6.5 6.5-11.5z"/></svg> About Blood</span></a>')
  const lead = html.split('class="lead"')[1].split('</p>')[0]
  assert.deepEqual([...lead.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), projects.slice(0, 3))
  const toc = html.split('id="toc"')[1].split('</nav>')[0]
  assert.deepEqual([...toc.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), ['top', ...projects])
  assert.equal(toc.match(/<a target="_self"/g)?.length, projects.length + 1)
  const sections = [...html.matchAll(/<section class="project" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)]
  assert.deepEqual(sections.map(m => m[1]), projects)
  for (const [, id, section] of sections) {
    const source = id === 'blink' ? '/blink/' : 'https://github.com/blood-stack/' + id
    assert.ok(section.includes('href="' + source + '"'), id)
    assert.ok(section.includes('href="#' + id + '"'), id)
  }
  assert.deepEqual(sections.map(m => m[2].match(/class="edition">(\d+)/)?.[1]),
    projects.map((_, i) => String(i + 1).padStart(2, '0')))
  assert.ok(sections.find(m => m[1] === 'brightwick')[2].includes('href="/brightwick/"'))
  const bullet = sections.find(m => m[1] === 'bullet')[2]
  assert.ok(bullet.includes('href="/bullet/" target="_blank" rel="noopener"'))
  assert.match(bullet, /<iframe title="[^"]+" hidden>/)
  assert.match(bullet, /<img src="bullet.jpg".*loading="lazy"/)
  assert.ok(sections.find(m => m[1] === 'blooddisk')[2].includes('href="https://github.com/TibixDev/blooddisk"'))
  assert.ok(sections.find(m => m[1] === 'boutme')[2].includes('href="https://kevin-mok.com/"'))
  assert.doesNotMatch(html, /href="#blood"|github.com\/blood-stack\/blink"/)
  for (const tag of ['<title>', 'name="description"', 'property="og:description"', 'class="lead"', 'class="toc-count"', 'class="toc-label"']) {
    assert.ok(html.split(tag)[1].split('<')[0].includes(projects.length + ' projects'), tag)
  }
})

if (process.argv[1] === fileURLToPath(import.meta.url)) test('Brightwick keeps relative assets under its own path', () => {
  const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url)))
  const redirect = config.redirects.find(rule => rule.source === '/brightwick')
  assert.equal(redirect?.destination, '/brightwick/')
  assert.equal(config.rewrites.find(rule => rule.source === '/brightwick/')?.destination, 'https://brightwick-hp.vercel.app/')
  const game = config.rewrites.find(rule => rule.source === '/brightwick/:path*')
  assert.equal(game?.destination, 'https://brightwick-hp.vercel.app/:path*')
})
