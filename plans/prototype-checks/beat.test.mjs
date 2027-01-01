import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

test('Beat keeps the activity, timeline, poster and WASM on its own path', async () => {
  const config = JSON.parse(readFileSync(new URL('../../vercel.json',import.meta.url)))
  assert.equal(config.redirects.find(route => route.source === '/beat')?.destination,'/beat/')
  const root = new URL('../prototype/beat/',import.meta.url)
  const page = readFileSync(new URL('index.html',root),'utf8')
  assert.match(page,/src="\.\/activity\.js"/)
  assert.match(page,/href="\.\/timeline\.html"/)
  const timeline = readFileSync(new URL('timeline.html',root),'utf8')
  assert.match(timeline,/src="\.\/timeline\.js"/)
  assert.match(readFileSync(new URL('poster.html',root),'utf8'),/src="\.\/host\.js"/)
  const module = await WebAssembly.compile(readFileSync(new URL('beat.wasm',root)))
  const {connect} = await import('../prototype/beat/bridge.js')
  const app = await connect(module,'Kevin-Mok','2025-12-28','2026-12-31')
  assert.equal(app.initial.url,'https://github-contributions-api.jogruber.de/v4/Kevin-Mok')
  assert.equal(typeof app.receive(200,Buffer.alloc(0),Buffer.alloc(0)).view.message,'string')
})
