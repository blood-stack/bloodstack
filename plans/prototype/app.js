const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

const plain = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])

// The project count is read from the page, so the "the nine" label follows
// projects added or removed later instead of going stale.
const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const countWord = n => numberWords[n] ?? String(n)

// Small, dependency-free highlighting for the sample files in banger's preview.
const highlighters = {
  py: {
    re: /(?<comment>#[^\n]*)|(?<str>"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(?<key>\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b)|(?<num>\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)\b)|(?<const>\b[A-Z_][A-Z0-9_]*\b)|(?<fn>[A-Za-z_]\w*)/g,
    fnAfter: /^(?:def|class)$/,
  },
  json: {
    re: /(?<attr>"(?:\\.|[^"\\])*"(?=\s*:))|(?<str>"(?:\\.|[^"\\])*")|(?<key>\b(?:true|false|null)\b)|(?<num>-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
  },
  md: {
    re: /(?<head>^#{1,6} [^\n]*)|(?<code>`[^`\n]+`)|(?<key>\*\*[^*\n]+\*\*)/gm,
  },
}

export function highlight(code, lang) {
  const spec = highlighters[lang]
  if (!spec) return plain(code)
  let html = '', last = 0, fnNext = false
  for (const match of code.matchAll(spec.re)) {
    html += plain(code.slice(last, match.index))
    const groups = match.groups, text = match[0]
    const cls = groups.comment ? 'comment' : groups.str ? 'str' : groups.attr ? 'attr' : groups.key ? 'key' : groups.num ? 'num' : groups.const ? 'const' : groups.head ? 'head' : groups.code ? 'code' : groups.fn ? (fnNext ? 'fn' : '') : ''
    html += cls ? `<span class="tok-${cls}">${plain(text)}</span>` : plain(text)
    fnNext = Boolean(groups.key && spec.fnAfter && spec.fnAfter.test(text))
    last = match.index + text.length
  }
  return html + plain(code.slice(last))
}

// The split from bitty's app/layout.blood, without its stacking rule. Each
// step keeps the same clockwise spiral, but halves the remaining space instead
// of taking the golden share.
export function tiles(width, height, count) {
  const out = []
  let x = 0, y = 0, w = width, h = height
  for (let i = 0; i < count; i++) {
    if (i === count - 1) { out.push({ x, y, w, h }); break }
    const vertical = i % 2 === 0
    const part = Math.round((vertical ? w : h) * 0.5)
    out.push(vertical ? { x, y, w: part, h } : { x, y, w, h: part })
    if (vertical) { x += part; w -= part } else { y += part; h -= part }
  }
  return out
}

// One lit shape as a staggered screen of squares, like a printed halftone.
function halftone(canvas, shape, { cx = .5, cy = .5, r = .36, step = 4, red = true } = {}) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, R = r * h
  c.clearRect(0, 0, w, h)
  for (let row = 0, y = 0; y < h; row++, y += step) for (let x = row % 2 ? step / 2 : 0; x < w; x += step) {
    let u = (x - cx * w) / R, v = (y - cy * h) / R, z = -1
    if (shape === 'drop') { if (v < -1.75) continue; if (v < 0) { u /= 1 + v / 1.9; v *= .5 } }
    const d = u * u + v * v
    if (shape === 'ring') { const q = (Math.sqrt(d) - .68) / .32; if (q * q < 1) { z = Math.sqrt(1 - q * q); const l = Math.sqrt(d); u = u / l * q; v = v / l * q } }
    else if (d < 1) z = Math.sqrt(1 - d)
    if (z < 0) continue
    let light = .16 + .84 * Math.max(0, -.5 * u - .6 * v + .62 * z)
    if (shape === 'moon') for (const [a, b, s] of [[-.3, -.2, .26], [.35, .1, .2], [-.05, .5, .22], [.2, -.5, .13]]) { const q = Math.hypot(u - a, v - b) / s; if (q < 1) light *= .45; else if (q < 1.25) light *= 1.25 }
    const side = step * Math.min(1.05, light * 1.1)
    c.fillStyle = light > .93 ? '#ffe9e6' : red ? '#ea2a43' : '#d9d5cd'
    c.fillRect(x - side / 2, y - side / 2, side, side)
  }
}

function tabs(root) {
  const all = $$('[role=tab]', root)
  const pick = (i, focus) => all.forEach((tab, k) => {
    tab.setAttribute('aria-selected', k === i)
    tab.tabIndex = k === i ? 0 : -1
    document.getElementById(tab.getAttribute('aria-controls')).hidden = k !== i
    if (focus && k === i) tab.focus()
  })
  all.forEach((tab, i) => {
    tab.onclick = () => pick(i)
    tab.onkeydown = e => {
      const to = { ArrowRight: (i + 1) % all.length, ArrowLeft: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key]
      if (to !== undefined) { e.preventDefault(); pick(to, true) }
    }
  })
  pick(0)
}

const demos = {
  tiles(root) {
    const box = $('.tiles', root), names = ['fish', 'nvim', 'git log', 'htop', 'ssh', 'tail', 'make', 'top']
    let n = 3
    const draw = () => {
      while (box.children.length < n) box.append(el('span', { textContent: names[box.children.length] }))
      while (box.children.length > n) box.lastChild.remove()
      tiles(1000, 625, n).forEach((r, i) => Object.assign(box.children[i].style, { left: r.x / 10 + '%', top: r.y / 6.25 + '%', width: r.w / 10 + '%', height: r.h / 6.25 + '%' }))
      const text = n === 1 ? '1 shell' : `${n} shells`
      $('[role=status]', root).textContent = text
      box.setAttribute('aria-label', text.replace(' ', ' tiled '))
      $('[data-act=open]', root).disabled = n === 7
      $('[data-act=close]', root).disabled = n === 1
    }
    $('[data-act=open]', root).onclick = () => { n++; draw() }
    $('[data-act=close]', root).onclick = () => { n--; draw() }
    draw()
  },
  files(root) {
    const view = $('.preview', root), list = $('.list', root)
    const files = {
      'surface.png': () => { const c = el('canvas', { width: 300, height: 300 }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A cratered moon'); halftone(c, 'moon', { r: .44, step: 5, red: false }); return c },
      'flight.py': () => 'GRAVITY = 1.62\n\ndef step(self, burn):\n    self.speed += (\n        GRAVITY - burn)\n    self.height -= (\n        self.speed)',
      'mission.json': () => '{\n  "crew": 2,\n  "target": "Moon"\n}',
      'README.md': () => '# moon-lander\n\nLand softly.\nDo not run out\nof fuel.',
    }
    const pick = b => { $$('button', list).forEach(o => o.setAttribute('aria-pressed', o === b)); const content = files[b.textContent](); if (typeof content === 'string') view.innerHTML = highlight(content, b.textContent.split('.').pop()); else view.replaceChildren(content) }
    for (const name in files) list.append(el('button', { textContent: name, onclick: e => pick(e.currentTarget) }))
    pick(list.firstChild)
  },
  video(root) {
    const reels = $$('canvas', root).map(canvas => ({ canvas, gap: 1000 / canvas.dataset.fps, last: 0 }))
    const sprite = el('canvas', { width: 130, height: 150 })
    halftone(sprite, 'drop', { cy: .62, r: .3, step: 5 })
    const paint = (canvas, t) => { const c = canvas.getContext('2d'); c.clearRect(0, 0, 700, 150); c.drawImage(sprite, 285 + 285 * Math.sin(t / 700), 0) }
    reels.forEach(r => paint(r.canvas, 0))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const run = now => { frame = requestAnimationFrame(run); for (const r of reels) if (now - r.last >= r.gap - 4) { r.last = now; paint(r.canvas, now) } }
    new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(run) }).observe(root)
  },
  session(root) {
    const start = Date.now(), button = $('[data-act=drop]', root), status = $('[role=status]', root)
    const tick = () => { const s = `up ${Math.floor((Date.now() - start) / 1000)} s`; $('[data-count=pc]', root).textContent = s; if (!('off' in root.dataset)) $('[data-count=phone]', root).textContent = s }
    button.onclick = () => {
      const off = root.toggleAttribute('data-off')
      button.textContent = off ? 'reconnect' : 'drop the connection'
      status.textContent = off ? 'phone gone. the shell on the PC keeps counting.' : 'phone attached again, to the same running shell.'
      tick()
    }
    tick(); setInterval(tick, 1000)
  },
  approve(root) {
    const list = $('.tasks', root), log = $('.log', root), count = $('.ring-count', root), tails = $$('.tail', root)
    let events = 0
    const say = text => {
      const line = el('li', { textContent: text })
      events += 1
      line.dataset.n = String(events).padStart(2, '0')
      log.append(line)
      while (log.children.length > 6) log.firstChild.remove()
      log.lastChild.dataset.fresh = ''
      setTimeout(() => line.removeAttribute('data-fresh'), 400)
      tails.forEach(t => { t.textContent = text })
      count.textContent = `${events} events`
    }
    for (const [task, agent] of [['fix-login', 'claude'], ['dark-mode', 'codex'], ['faster-search', 'opencode']]) {
      const state = el('small', { textContent: `${agent}, checks passed` })
      const button = el('button', { textContent: 'approve' })
      const row = el('li', {}, el('span', { className: 'agent', textContent: agent }), el('span', { className: 'lane' }, el('strong', { textContent: task }), state), button)
      button.setAttribute('aria-label', `approve ${task}`)
      button.onclick = () => { say(`${task} approved by you`); say(`${task} merged`); state.textContent = `${agent}, merged`; row.dataset.merged = ''; button.disabled = true; button.textContent = 'merged' }
      list.append(row); say(`${task} ready`)
    }
  },
  sync(root) {
    const values = ['vim', 'nvim', 'helix', 'nano'], status = $('[role=status]', root), sides = $$('[data-side]', root)
    let i = 0, timer
    for (const side of sides) side.onclick = () => {
      clearTimeout(timer)
      const text = `EDITOR=${values[++i % values.length]}`, other = sides.find(s => s !== side), live = side.dataset.side === 'live'
      sides.forEach(s => s.removeAttribute('data-changed'))
      side.dataset.changed = ''; $('code', side).textContent = text
      status.textContent = live ? 'you edited the live file.' : 'you edited the dotfile.'
      timer = setTimeout(() => { $('code', other).textContent = text; other.dataset.changed = ''; status.textContent = live ? 'bmoi copied it back into the dotfiles folder.' : 'bmoi updated the live file.' }, 700)
    }
  },
  shot(root) {
    const area = $('.shot', root), pick = $('.pick', root), status = $('[role=status]', root), modes = $$('[data-mode]', root)
    let mode = 'shot', start = null, rect = null, timer
    const label = () => mode === 'shot' ? 'drag to select a region.' : 'drag to record a clip.'
    const stop = () => { clearInterval(timer); timer = null; delete root.dataset.recording }
    const setMode = next => {
      stop(); mode = next; start = null; rect = null; pick.hidden = true
      modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
      status.textContent = label()
    }
    const draw = (x, y, w, h) => { rect = { x, y, w, h }; Object.assign(pick.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); pick.hidden = false }
    const finish = () => {
      if (!rect) return
      const w = Math.round(rect.w), h = Math.round(rect.h)
      if (w < 4 || h < 4) { pick.hidden = true; rect = null; status.textContent = 'that box is too small. ' + label(); return }
      if (mode === 'shot') { status.textContent = `saved ${w} × ${h} png · copied to clipboard.`; return }
      let n = 0
      stop(); root.dataset.recording = ''
      const tick = () => { n += 1; status.textContent = n < 3 ? `● recording ${n}/3 s…` : `saved ${w} × ${h} clip.webm · 3 s.`; if (n >= 3) stop() }
      tick(); timer = setInterval(tick, 1000)
    }
    modes.forEach(b => { b.onclick = () => setMode(b.dataset.mode) })
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0) return
      const box = area.getBoundingClientRect()
      start = { x: Math.max(0, Math.min(box.width, e.clientX - box.left)), y: Math.max(0, Math.min(box.height, e.clientY - box.top)) }
      area.setPointerCapture(e.pointerId); e.preventDefault(); stop(); delete root.dataset.recording
      draw(start.x, start.y, 0, 0)
    })
    area.addEventListener('pointermove', e => {
      if (!start) return
      const box = area.getBoundingClientRect()
      const x = Math.max(0, Math.min(box.width, e.clientX - box.left)), y = Math.max(0, Math.min(box.height, e.clientY - box.top))
      draw(Math.min(start.x, x), Math.min(start.y, y), Math.abs(x - start.x), Math.abs(y - start.y))
    })
    area.addEventListener('pointerup', e => { if (!start) return; start = null; area.releasePointerCapture?.(e.pointerId); finish() })
    area.addEventListener('pointercancel', () => { start = null; pick.hidden = true; rect = null; status.textContent = label() })
    setMode('shot')
  },
  zoom(root) {
    const wall = $('.wall', root), looks = [['moon', false], ['drop', true], ['ring', true], ['ball', false], ['ring', false], ['ball', true]]
    for (let i = 0; i < 24; i++) { const c = el('canvas', { width: 260, height: 260 }), [shape, red] = looks[(i + Math.floor(i / 6) * 2) % 6]; halftone(c, shape, { cy: shape === 'drop' ? .62 : .5, r: shape === 'drop' ? .27 : .38, step: 6, red }); wall.append(c) }
    wall.setAttribute('aria-hidden', 'true')
    $('input', root).oninput = e => wall.style.setProperty('--size', e.target.value + 'px')
  },
}

// On a phone the project index is a side drawer, so the page opens on the
// first project instead of a screen-high wall of nine cards.
export function tocDrawer() {
  const nav = $('#toc'), open = $('.toc-open'), close = $('.toc-close'), scrim = $('.toc-scrim')
  if (!nav || !open || !close || !scrim) return
  const count = $$('li', nav).length, word = countWord(count)
  $('.toc-label', open).textContent = `the ${word}`
  $('.toc-count', nav).textContent = `the ${word}, in order`
  const wide = matchMedia('(min-width: 640px)')
  const isOpen = () => document.body.hasAttribute('data-toc-open')
  const set = (state, restoreFocus = false) => {
    document.body.toggleAttribute('data-toc-open', state)
    open.setAttribute('aria-expanded', String(state))
    document.documentElement.style.overflow = state ? 'hidden' : ''
    nav.inert = !wide.matches && !state
    if (state) setTimeout(() => { if (isOpen()) close.focus() }, 40)
    else if (restoreFocus) open.focus()
  }
  open.onclick = () => { if (!wide.matches) set(true) }
  close.onclick = () => set(false, true)
  scrim.onclick = () => set(false, true)
  $$('a', nav).forEach(a => a.addEventListener('click', () => { if (!wide.matches) set(false) }))
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) set(false, true) })
  wide.addEventListener('change', () => set(false))
  set(false)
}

if (typeof document !== 'undefined') {
  // Desktop drags belong to the fluid, so no native link or text drag may start.
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  document.addEventListener('dragstart', e => { if (fine.matches) e.preventDefault() })
  tocDrawer()
  $$('[data-tabs]').forEach(tabs)
  $$('[data-demo]').forEach(root => demos[root.dataset.demo](root))
}
