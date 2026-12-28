// Dim fluid behind the page. The simulation is Blood's own (site/airlock, MIT,
// Copyright (c) 2026 Anomaly), compiled to fluid.wasm. The drawing is adapted from
// site/Finale.tsx: the same wet light with dimmed, red-tinted highlights.
const HOLD = 200 // ms before a press counts as a hold, as on blood-lang.org
const W = 896, H = 416, cols = W / 4, rows = H / 4, cells = cols * rows

const lighting = `
float shine(vec3 r, vec3 center, vec3 spread) { vec3 d = (r - center) / spread; return exp(-dot(d, d)); }
vec4 light(vec3 normal) {
  vec3 raw = normal * 255. - vec3(128., 128., 0.);
  vec3 n = dot(raw, raw) > 1e-6 ? normalize(raw) : vec3(0., 0., 1.);
  vec3 r = 2. * n * n.z - vec3(0, 0, 1);
  float sun = max(0., dot(n, vec3(-.56, -.77, .30)));
  float rim = pow(1. - n.z, 2.);
  float ruby = .43 + .48 * sun * sun + .45 * pow(max(0., dot(n.xy, vec2(.36, .91))), 3.) + .31 * rim;
  float spec = 1.28 * shine(r, vec3(-.41, -.78, .47), vec3(.38, .109, .6))
             + .42 * shine(r, vec3(-.46, -.76, .54), vec3(.68, .29, .82))
             + .91 * shine(r, vec3(-.88, -.18, -.17), vec3(.095, .31, .70))
             + .64 * shine(r, vec3(.62, .63, -.44), vec3(.31, .11, .65)) + rim * sun * 1.4;
  vec3 red = vec3(.97, .037, .114) * (.65 + .35 * ruby);
  return vec4(mix(red, vec3(1., .52, .52), smoothstep(.07, 1., spec)), .1 + .87 * ruby + .42 * spec);
}`

const vertex = `#version 300 es
${lighting}
layout(location=0) in vec3 grain;
uniform highp sampler2D surface;
uniform vec2 resolution;
uniform bool film;
out vec4 ink;
out vec2 at;
void main() {
  if (film) {
    vec2 xy = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    at = vec2(xy.x, 1. - xy.y);
    gl_Position = vec4(2. * xy - 1., 0, 1);
    return;
  }
  vec2 uv = grain.xy / vec2(${W}., ${H}.);
  vec4 s = texture(surface, uv + .5 / vec2(textureSize(surface, 0)));
  float wet = smoothstep(.035, .32, s.a);
  vec4 lit = light(s.rgb);
  float noise = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  ink = vec4(lit.rgb, 1.) * wet;
  gl_Position = vec4(uv * vec2(2, -2) + vec2(-1, 1), 0, 1);
  gl_PointSize = max(1., resolution.x / ${W}. * 1.5 * clamp(lit.a + .46 * (noise - .5), .13, 1.15));
}`
const fragment = `#version 300 es
precision highp float;
${lighting}
in vec4 ink;
in vec2 at;
uniform bool film;
uniform sampler2D surface;
out vec4 color;
void main() {
  if (film) {
    vec4 s = texture(surface, at);
    float wet = smoothstep(.035, .32, s.a);
    vec4 lit = light(s.rgb);
    float gloss = smoothstep(.735, 1.16, lit.a);
    float fill = mix(min(1., lit.a * lit.a), .06 + .94 * gloss * gloss, smoothstep(.19, .88, s.a));
    color = vec4(lit.rgb, 1.) * wet * fill;
    return;
  }
  float d = length(gl_PointCoord - .5);
  color = ink * (1. - smoothstep(.35, .5, d));
}`

function build(gl) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  return program
}

// Express velocity in pool units per 60 Hz frame, independent of display refresh.
export function swipeVelocity(previous, distance, ms) {
  const target = distance * 2.5 * (1000 / 60) / ms
  const blend = 1 - Math.exp(-ms / (distance ? 24 : 90))
  const speed = previous + (target - previous) * blend
  return Math.abs(speed) < .05 ? 0 : Math.max(-64, Math.min(64, speed))
}

// One light sample and a transform from the existing fluid frame.
// The SVG alone is the full static logo. No independent animation loop.
function makeReflection(canvas, image, node) {
  if (!node || document.documentElement.hasAttribute('data-still-logo')) return
  const art = node.ownerSVGElement
  const limit = n => Math.max(-1, Math.min(1, n))
  const tau = Math.PI * 2
  let dirty = true, onScreen = false, tall = false, offset = 0
  let cx, cy, sx, sy, reach, phase = 0, pushX = 0, pushY = 0, kick = 0
  let prev = 0, painted = 0, slow = 0, disabled = false
  let lastKick = -Infinity
  let px = 0, py = 0, oldX = 0, oldY = 0
  function markDirty() { dirty = true }
  addEventListener('scroll', markDirty, {passive:true})
  function measure() {
    dirty = false
    const b = art.getBoundingClientRect()
    onScreen = b.width > 0 && b.bottom > 0 && b.top < innerHeight
    if (!onScreen) return
    const r = canvas.getBoundingClientRect()
    const unit = b.width / 740
    // Upright drop centre in the Hack master, including its two SVG transforms.
    const u = (b.left + unit * 79.109 - r.left) / r.width
    const v = (b.top + unit * 81.90 - r.top) / r.height
    tall = r.height > r.width
    cx = W * (tall ? v : u)
    cy = H * (tall ? 1 - u : v)
    sx = (tall ? r.height : r.width) / W
    sy = (tall ? r.width : r.height) / H
    reach = 250 * unit
    offset = 4 * (Math.min(rows - 1, Math.max(0, Math.floor(cy / 4))) * cols
      + Math.min(cols - 1, Math.max(0, Math.floor(cx / 4))))
  }
  function reset() {
    prev = painted = slow = phase = pushX = pushY = kick = 0
    px = py = oldX = oldY = 0
    dirty = true
    node.removeAttribute('transform')
  }
  function frame(x, y, dx, dy, pull) {
    if (disabled) return
    if (dirty) measure()
    if (!onScreen) { prev = kick = 0; return }
    const now = performance.now()
    const elapsed = prev ? now - prev : 1000/60
    prev = now
    // Overload backstop for the current page load, not a GPU timer.
    slow = elapsed > 25 ? slow + 1 : 0
    if (slow >= 30) { disabled = true; reset(); return }
    const dt = Math.max(.1, Math.min(50, elapsed)) / 1000
    phase += dt * tau * .12
    const range = 1 / (1 + (((x-cx)*sx)**2 + ((y-cy)*sy)**2) / (reach*reach))
    const gain = .10 + .90 * range
    const vx = (tall ? -dy : dx) / 40
    const vy = (tall ? dx : dy) / 40
    pushX = limit(pushX * Math.exp(-dt*6) + vx * gain)
    pushY = limit(pushY * Math.exp(-dt*6) + vy * gain)
    const a = image[offset+3] / 255
    const nx = (image[offset]-128) / 128
    const ny = (image[offset+1]-128) / 128
    const tx = .9*Math.sin(phase) + 4*pushX + 2*a*(tall ? -ny : nx)
      + gain * (pull ? 4.8 : -4.8*kick)
    const ty = .65*Math.sin(phase*2) + 3*pushY + 2*a*(tall ? nx : ny)
      + gain * (pull ? 3.8 : 3.5*kick)
    kick *= Math.exp(-dt/.23)
    const amount = 1 - Math.exp(-dt/.14)
    const step = 18 * dt
    px += step * limit((5*limit(tx/5) - px)*amount/step)
    py += step * limit((4*limit(ty/4) - py)*amount/step)
    if (now-painted < 1000/30 || Math.max(Math.abs(px-oldX),Math.abs(py-oldY)) < .04) return
    painted = now
    oldX = px
    oldY = py
    node.setAttribute('transform', 'translate(' + px.toFixed(2) + ' ' + py.toFixed(2) + ')')
  }
  function impulse() {
    const now = performance.now()
    if (now - lastKick >= 400) { kick = 1; lastKick = now }
  }
  return {frame, reset, impulse}
}

export async function startFluid(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
  if (!gl) return
  const { instance } = await WebAssembly.instantiate(await (await fetch(new URL('fluid.wasm', import.meta.url))).arrayBuffer())
  const sim = instance.exports
  const small = innerWidth < 700
  const count = small ? 1024 : 1536, per = 5, total = count * per
  const stride = sim.airlock_grain_size()
  const drops = sim.blood_alloc(sim.airlock_particle_size() * count, 16)
  const field = sim.blood_alloc(cells * 12, 16)
  const pixels = sim.blood_alloc(cells * 4, 16)
  const grains = sim.blood_alloc(stride * total, 16)
  const image = new Uint8Array(sim.memory.buffer, pixels, cells * 4)
  const marks = new Uint8Array(sim.memory.buffer, grains, stride * total)
  sim.airlock_pour(drops, count)
  sim.airlock_seed(drops, count, grains, total, field, cells * 3)

  const program = build(gl)
  const film = gl.getUniformLocation(program, 'film')
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, cols, rows)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, marks.byteLength, gl.DYNAMIC_DRAW)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0)
  gl.enableVertexAttribArray(0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let x = W / 2, y = H / 2, dx = 0, dy = 0, pressed = 0, time = 0, last = 0, frame = 0

  const shine = makeReflection(canvas, image, document.getElementById('bs-glint'))
  let lost = false
  let vx = 0, vy = 0
  function resetSwipe() {
    dx = dy = vx = vy = 0
  }

  function draw(dt, ms = dt / .033) {
    if (lost || document.hidden) return
    const pull = pressed && performance.now() - pressed > HOLD
    if (dt) {
      vx = swipeVelocity(vx, dx, ms)
      vy = swipeVelocity(vy, dy, ms)
      sim.airlock_flow(drops, count, x, y, vx, vy, pull ? 1 : 0, time, dt)
      sim.airlock_grains(drops, count, grains, total, field, cells * 3, dt)
      time += dt / 60
      dx = dy = 0
    }
    sim.airlock_surface(drops, count, field, cells * 3, pixels, cells * 4)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, marks)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1i(film, 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.uniform1i(film, 0)
    gl.drawArrays(gl.POINTS, 0, total)
    if (dt && !still.matches) shine?.frame(x, y, vx, vy, pull)
  }
  // Chrome can keep scrolling after the last wheel event.
  let resume
  function pauseForScroll() {
    cancelAnimationFrame(frame)
    last = 0
    clearTimeout(resume)
    resume = setTimeout(() => {
      if (!lost && !document.hidden && !still.matches) frame = requestAnimationFrame(animate)
    }, 150)
  }
  addEventListener('wheel', pauseForScroll, { passive: true })
  addEventListener('scroll', pauseForScroll, { passive: true })
  function animate(now) {
    if (still.matches) return sync()
    frame = requestAnimationFrame(animate)
    const ms = last ? now - last : 1000 / 60
    last = now
    draw(Math.min(.7, ms * .033), ms)
  }
  function sync() {
    if (lost) return
    clearTimeout(resume)
    shine?.reset()
    if (document.hidden || still.matches) cancel()
    cancelAnimationFrame(frame)
    resetSwipe()
    last = 0
    const dpr = Math.min(1.5, devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * dpr)
    canvas.height = Math.round(canvas.clientHeight * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(gl.getUniformLocation(program, 'resolution'), canvas.width, canvas.height)
    if (document.hidden) return
    if (still.matches) draw(0)
    else frame = requestAnimationFrame(animate)
  }
  // The canvas sits behind the page, so the window listens and links keep working.
  function point(clientX, clientY, moving) {
    const box = canvas.getBoundingClientRect()
    let u = (clientX - box.left) / box.width, v = (clientY - box.top) / box.height
    // style.css turns the pool a quarter turn clockwise in a tall window.
    if (box.height > box.width) [u, v] = [v, 1 - u]
    u *= W
    v *= H
    if (moving && !still.matches) {
      dx += u - x
      dy += v - y
    } else resetSwipe()
    x = u
    y = v
  }
  const splash = () => {
    if (lost || still.matches || document.hidden) return
    sim.airlock_splash(drops, count, x, y, 18)
    shine?.impulse()
  }
  const release = () => { pressed = 0 }
  const quiet = { passive: true }
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') point(e.clientX, e.clientY, true) }, quiet)
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button) return
    point(e.clientX, e.clientY)
    pressed = performance.now()
    splash()
  }, quiet)
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') release() }, quiet)
  // Touch events keep arriving while the page scrolls; pointer events stop.
  let from = null
  addEventListener('touchstart', e => {
    const t = e.touches[0]
    point(t.clientX, t.clientY)
    from = [t.clientX, t.clientY]
    pressed = performance.now()
  }, quiet)
  addEventListener('touchmove', e => {
    const t = e.touches[0]
    point(t.clientX, t.clientY, true)
    if (from && Math.hypot(t.clientX - from[0], t.clientY - from[1]) > 10) from = null
  }, quiet)
  addEventListener('touchend', () => {
    // A finger may be starting a scroll, so a tap counts only when it lifts.
    if (from && performance.now() - pressed < HOLD) splash()
    from = null
    release()
  }, quiet)
  const cancel = () => { release(); from = null; resetSwipe() }
  addEventListener('touchcancel', cancel, quiet)
  addEventListener('blur', cancel)
  addEventListener('resize', sync)
  document.addEventListener('visibilitychange', sync)
  still.addEventListener('change', sync)
  canvas.addEventListener('webglcontextlost', () => { lost = true; cancelAnimationFrame(frame); shine?.reset(); canvas.remove() })
  sync()
  canvas.dataset.ready = ''
  return { draw }
}
