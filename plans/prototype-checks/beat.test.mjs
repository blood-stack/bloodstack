import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

test('Beat keeps the generator, PNG and WASM on its own path', async () => {
  const config = JSON.parse(readFileSync(new URL('../../vercel.json',import.meta.url)))
  assert.equal(config.redirects.find(route => route.source === '/beat')?.destination,'/beat/')
  const root = new URL('../prototype/beat/',import.meta.url)
  const page = readFileSync(new URL('index.html',root),'utf8')
  assert.match(page,/src="\.\/host.js"/)
  assert.match(page,/href="\.\/example.png"/)
  const module = await WebAssembly.compile(readFileSync(new URL('beat.wasm',root)))
  const {connect} = await import('../prototype/beat/bridge.js')
  const app = await connect(module,'Kevin-Mok')
  assert.equal(app.initial.url,'https://github-contributions-api.jogruber.de/v4/Kevin-Mok?y=last')
})
