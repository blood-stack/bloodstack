// Dim fluid behind the page. The simulation is Blood's own (site/airlock, MIT,
// Copyright (c) 2026 Anomaly), compiled to fluid.wasm. The drawing is adapted from
// site/Finale.tsx: grains only, no glossy film, so it reads as drifting ink.
const W = 896, H = 416, cols = W / 4, rows = H / 4, cells = cols * rows

const vertex = `#version 300 es
layout(location=0) in vec3 grain;
uniform highp sampler2D surface;
uniform vec2 resolution;
out vec4 ink;
void main() {
  vec2 uv = grain.xy / vec2(${W}., ${H}.);
  vec4 s = texture(surface, uv + .5 / vec2(textureSize(surface, 0)));
  float wet = smoothstep(.035, .32, s.a);
  vec3 raw = s.rgb * 255. - vec3(128., 128., 0.);
  vec3 n = dot(raw, raw) > 1e-6 ? normalize(raw) : vec3(0., 0., 1.);
  float sun = max(0., dot(n, vec3(-.56, -.77, .30)));
  float noise = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  ink = vec4(mix(vec3(.45, .03, .09), vec3(.92, .16, .26), .25 + .75 * sun), 1.) * wet;
  gl_Position = vec4(uv * vec2(2, -2) + vec2(-1, 1), 0, 1);
  gl_PointSize = resolution.x / ${W}. * (.7 + .9 * noise);
}`
const fragment = `#version 300 es
precision highp float;
in vec4 ink;
out vec4 color;
void main() {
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

export async function startFluid(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
  if (!gl) return
  const { instance } = await WebAssembly.instantiate(await (await fetch(new URL('fluid.wasm', import.meta.url))).arrayBuffer())
  const sim = instance.exports
  const small = innerWidth < 700
  const count = small ? 768 : 1536, per = small ? 3 : 5, total = count * per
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
  let x = W / 2, y = H / 2, dx = 0, dy = 0, time = 0, last = 0, frame = 0

  function draw(dt) {
    if (dt) {
      sim.airlock_flow(drops, count, x, y, dx, dy, 0, time, dt)
      sim.airlock_grains(drops, count, grains, total, field, cells * 3, dt)
      time += dt / 60
      dx = dy = 0
    }
    sim.airlock_surface(drops, count, field, cells * 3, pixels, cells * 4)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, marks)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.POINTS, 0, total)
  }
  function animate(now) {
    frame = requestAnimationFrame(animate)
    // 30 frames a second is plenty for a dim background and halves the work.
    if (last && now - last < 30) return
    const dt = Math.min(.7, (last ? now - last : 33) * .02)
    last = now
    draw(dt)
  }
  function sync() {
    cancelAnimationFrame(frame)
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
  // The canvas ignores the pointer, so links above it keep working.
  addEventListener('pointermove', e => {
    if (!e.isPrimary) return
    const box = canvas.getBoundingClientRect()
    const u = (e.clientX - box.left) * W / box.width, v = (e.clientY - box.top) * H / box.height
    dx = Math.max(-40, Math.min(40, dx + u - x))
    dy = Math.max(-40, Math.min(40, dy + v - y))
    x = u
    y = v
  }, { passive: true })
  addEventListener('resize', sync)
  document.addEventListener('visibilitychange', sync)
  still.addEventListener('change', sync)
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); canvas.remove() })
  sync()
  canvas.dataset.ready = ''
  return { draw }
}
