import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const root = new URL('../prototype/bullet/',import.meta.url)

test('Bullet keeps modules and WebAssembly under /bullet/',async()=>{
  const config = JSON.parse(readFileSync(new URL('../../vercel.json',import.meta.url)))
  assert.equal(config.redirects.find(r=>r.source==='/bullet')?.destination,'/bullet/')
  const html = readFileSync(new URL('index.html',root),'utf8')
  assert.match(html,/src="\.\/main.js"/)
  assert.match(html,/href="\.\/style.css"/)
  assert.doesNotMatch(html,/(src|href)="\//)
  const seen = new Set()
  function check(name) {
    if (seen.has(name)) return
    seen.add(name)
    const source = readFileSync(new URL(name,root),'utf8')
    for (const [,file] of source.matchAll(/from ['"](\.\/[^'"]+\.js)['"]/g)) check(file)
  }
  check('./main.js')
  assert.ok(seen.has('./renderer.js') && seen.has('./controls.js'))
  const module = await WebAssembly.instantiate(readFileSync(new URL('bullet.wasm',root)))
  const e = module.instance.exports
  e.__wasm_call_ctors?.()
  assert.equal(e.version(),1)
  const base = e.blood_alloc(e.capacity(),16)
  assert.equal(e.init(base),base)
  e.frame(base,1,1,0)
  const [version,input,view]=new Uint32Array(e.memory.buffer,base,3)
  assert.equal(version,1)
  assert.equal(new Float32Array(e.memory.buffer,view,32)[7],1)
  new Float32Array(e.memory.buffer,input,8).set([0,0,0,0,1,0,0,1])
  e.step(base,1)
  e.frame(base,1,1,0)
  const state=new Float32Array(e.memory.buffer,view,32)
  // Rounds are unlimited at 5, as the Bullet repo's replay test pins, and the
  // one shot at tick 1 leaves 4 of the five walkers.
  assert.deepEqual([state[7],state[10],state[11]],[2,5,4])
})

test('Bullet loads the packed landscape, rifle and walkers with textures under the game route',async()=>{
  const source=readFileSync(new URL('main.js',root),'utf8')
  for(const asset of ['sky.webp','normals.webp','surfaces.webp','ruins.bin']) {
    assert.ok(source.includes('./'+asset),'relative asset '+asset)
    const data=readFileSync(new URL(asset,root))
    if(asset.endsWith('.webp')) assert.equal(data.toString('ascii',8,12),'WEBP')
  }
  const {owner}=await import('../prototype/bullet/runtime.js')
  const game=await owner(readFileSync(new URL('bullet.wasm',root)),readFileSync(new URL('ruins.bin',root)))
  game.step([0,0,0,0,0,0,0,1],1)
  const {scene,view}=game.frame(1,16/9,0)
  assert.equal(view[11],5)
  for(const group of [1,2,8,9,10,28]) assert.ok(scene[group*4+3]>0 && scene[group*4+1]>50,'group '+group)
})
