// view offsets: eye 0..2, target 3..5, vertical degrees 6, phase 7 (play/intro/kill/finish/victory 0/1/2/3/4),
// sequence seconds 8, game seconds 9, ammo 10, alive 11, scope 12, bolt 13, reload 14,
// recoil 15, walk 16, bullet 17..19, direction 20..22, hit 23..25, victim 26, head 27,
// impact age 28 (-1 inactive, phase 0 for stone), shot serial 29, aspect 30, quality 31. Actors: x,z,yaw,stride,alive.
export async function owner(bytes,models) {
  const {instance:{exports:e}} = await WebAssembly.instantiate(bytes)
  e.__wasm_call_ctors?.()
  if (e.version() !== 1 || e.stride() !== 36) throw Error('Incompatible Bullet module')
  const base = e.blood_alloc(e.capacity(),16) >>> 0
  if (!base) throw Error('Scene allocation failed')
  if (models) {
    try {
      const stream = new Blob([models]).stream().pipeThrough(new DecompressionStream('gzip'))
      const data = new Uint8Array(await new Response(stream).arrayBuffer())
      if (data.length>3000000 || data.length<260) throw Error('Unexpected asset size')
      const ptr = e.blood_alloc(data.length,16) >>> 0
      if (!ptr) throw Error('Mesh allocation failed')
      new Uint8Array(e.memory.buffer,ptr,data.length).set(data)
      if (e.load_scene(base,ptr,data.length) !== base) throw Error('Scene initialization failed')
    } catch (cause) { throw Error('Invalid scene mesh pack',{cause}) }
  } else if (e.init(base) !== base) throw Error('Scene allocation failed')
  const [version,input,view,actors,vertex,nv,index,ni,scene,groups,instances,capacity] =
    new Uint32Array(e.memory.buffer,base,16)
  if (version !== 1 || groups !== 34 || !nv || !ni || ni%3) throw Error('Invalid scene header')
  return {
    replay: e.replay,
    reset() { e.reset(base) },
    step(inputValues,ticks) {
      const keys = new Float32Array(e.memory.buffer,input,8)
      keys.fill(0)
      keys.set(inputValues)
      while (ticks > 0) {
        e.step(base,Math.min(6,ticks))
        ticks -= 6
        if (ticks > 0) { keys.fill(0,2,5); keys.fill(0,6) }
      }
    },
    frame(alpha,aspect,quality) {
      e.frame(base,alpha,aspect,quality)
      const b = e.memory.buffer
      const used = new Uint32Array(b,base+48,1)[0]
      if (used > capacity) throw Error('Invalid instance buffer')
      const rows = new Uint32Array(b,scene,groups*4)
      return {vertices:new Uint8Array(b,vertex,nv*36), indices:new Uint32Array(b,index,ni),
        instances:new Float32Array(b,instances,used*16), scene:rows,
        launch:rows[24*4+3] > 0 && rows[28*4+3] > 0,
        run:new Float32Array(b,actors+5*5*4,4),
        view:new Float32Array(b,view,32), actors:new Float32Array(b,actors,5*5)}
    }
  }
}

// Chrome may hand the first callback a timestamp from before WebGL initialization.
export function scheduler(ready=0) {
  let last, rest = 0
  return now => {
    const us = Math.round(Math.max(now,ready)*1000)
    const elapsed = Math.max(0,us-(last ?? us))
    last = us
    rest += Math.min(elapsed,100000)*60
    const ticks = Math.floor(rest/1000000)
    rest %= 1000000
    return {ticks,alpha:rest/1000000,ms:elapsed/1000}
  }
}

const levels = {epic:0,high:1,medium:2,low:4}

// Auto samples frame delivery in one-second windows and keeps the highest
// level that still holds 60 Hz. Lateness is judged against the refresh
// interval actually measured from the smallest stable callback delta, so
// ordinary jitter on a 60 Hz page does not block upscaling. A single long
// stall (tab switch, GPU setup) is clamped so it cannot drag the level down.
// When the top level holds clean windows, a render-scale probe spends the
// spare budget in 10% steps; a miss gives resolution back before it gives
// up a whole level.
const POLL = 1000
const FRAME = 1000/60
const STALL = 100
const FLOOR = 55
const LOSS = .1
const CLEAN = .06
const BACKOFF = 60000
const STEP = .1
const MAX_SCALE = 1.5

export function qualityControl() {
  let level = 0, scale = 1, refresh = FRAME
  let elapsed = 0, frames = 0, late = 0, shortest = Infinity
  let good = 0, wait = POLL, probed = false, fixed = false
  const state = () => ({level,scale})
  return (ms,mode) => {
    if (Object.hasOwn(levels,mode)) { fixed = true; return {level:levels[mode],scale:1} }
    if (fixed) {
      fixed = false
      level = elapsed = frames = late = good = 0
      scale = 1
      refresh = FRAME
      shortest = Infinity
      wait = POLL
      probed = false
    }
    if (!ms) return state()
    ms = Math.min(ms,STALL)
    elapsed += ms
    frames += 1
    if (ms < shortest) shortest = ms
    if (ms > refresh*1.35) late += 1
    if (elapsed < POLL || frames < 8) return state()
    const fps = frames*1000/elapsed
    // Only trust a sub-frame interval when the average proves the display
    // really refreshes faster; a gated 60 Hz cadence must not lower the bar.
    if (fps > 70) refresh = Math.min(refresh,Math.max(8,shortest))
    const missed = late/frames
    if (fps < FLOOR || missed > LOSS) {
      if (scale > 1) scale = Math.max(1,Math.round((scale-(fps<30 ? .3 : STEP))*10)/10)
      else level = Math.min(4,level+(fps<30 ? 2 : 1))
      good = 0
      wait = probed ? Math.min(BACKOFF,wait*2) : POLL
      probed = false
    } else if (missed <= CLEAN) {
      if (probed) { wait = POLL; probed = false }
      good += elapsed
      if (good >= wait) {
        good = 0
        if (scale < MAX_SCALE) { scale = Math.round((scale+STEP)*10)/10; probed = true }
        else if (level > 0) { level -= 1; scale = 1; probed = true }
      }
    } else good = 0
    elapsed = frames = late = 0
    shortest = Infinity
    return state()
  }
}

// Submit one frame per 60 Hz step even when the display refreshes faster.
// A 144 Hz callback stream then costs the GPU 2.4 frames instead of 3.6.
export function pacer(target=1000/60) {
  let credit = 0
  return ms => {
    credit = Math.min(target*2,credit+ms)
    if (credit < target) return false
    credit -= target
    return true
  }
}

export function bufferSize(w,h,dpr,level,mode,scale=1) {
  const budget = [8294400,4147200,2350000,2100000,1800000][level]
  const native = mode==='epic' ? Math.max(1.25,dpr) : dpr
  const ratio = Math.min(native,2,Math.sqrt(budget/(w*h)) * [1,1,0.86,0.74,0.62][level]) * scale
  const capped = Math.min(ratio,2,Math.sqrt(8294400/(w*h)))
  return [Math.max(1,Math.round(w*capped)),Math.max(1,Math.round(h*capped))]
}
