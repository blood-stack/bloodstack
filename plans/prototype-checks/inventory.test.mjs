import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Independent public inventory. One entry covers both BloodDisk repositories.
export const projects = [
  'bvid', 'bond', 'bitty', 'burst', 'banger', 'bring', 'bssh', 'brash', 'bmoi',
  'beam', 'bls', 'bps', 'bouncer', 'burn', 'blitzcord', 'bar', 'board', 'blooddisk', 'blood', 'bloodstack'
]

if (process.argv[1] === fileURLToPath(import.meta.url)) test('deep links, index and source attribution survive without JavaScript', () => {
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8')
  const toc = html.split('id="toc"')[1].split('</nav>')[0]
  assert.deepEqual([...toc.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), projects)
  const sections = [...html.matchAll(/<section class="project" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)]
  assert.deepEqual(sections.map(m => m[1]), projects)
  for (const [, id, section] of sections) {
    const repo = { blood: 'anomalyco/blood', bloodstack: 'blood-stack/bloodstack-site', blooddisk: 'TibixDev/blooddisk' }[id] ?? 'blood-stack/' + id
    assert.ok(section.includes('href="https://github.com/' + repo + '"'), id)
    assert.ok(section.includes('href="#' + id + '"'), id)
  }
  assert.deepEqual(sections.map(m => m[2].match(/class="edition">(\d+)/)?.[1]),
    projects.map((_, i) => String(i + 1).padStart(2, '0')))
  assert.ok(html.includes('href="https://github.com/blood-stack/blooddisk"'))
  assert.match(html, /name="description" content="[^"]*20 projects/)
})
