const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

const plain = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])

// Use numerals for larger collections.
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
// of reserving a minimum terminal size.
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

function action(name, textContent, onclick) {
  const button = el('button', { type: 'button', textContent, onclick })
  button.dataset.act = name
  return button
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
  const paste = $('#p-pasted pre', root), original = paste.innerHTML
  const command = $('#p-repaired pre', root).textContent
  let narrow = false
  const caption = $('#p-pasted .try', root), source = caption.textContent
  const wrap = action('wrap', 'wrap at 40 columns', () => {
    narrow = !narrow
    pick(0)
    caption.textContent = narrow ? 'same command wrapped at 40 columns' : source
    wrap.textContent = narrow ? 'restore 80 columns' : 'wrap at 40 columns'
    if (!narrow) { paste.innerHTML = original; return }
    const lines = command.match(/.{1,40}/g)
    paste.replaceChildren(el('b', { textContent: '```bash' }), '\n')
    lines.forEach((line, index) => {
      if (index) paste.append(el('b', { className: 'cut' }), '\n', el('b', { className: 'cut' }))
      paste.append(line)
    })
    paste.append('\n', el('b', { textContent: '```' }))
  })
  root.prepend(el('div', { className: 'controls' }, wrap))
}

const demos = {
  tiles(root) {
    const box = $('.tiles', root), names = ['fish', 'nvim', 'git log', 'htop', 'ssh', 'tail', 'make', 'top']
    const shells = names.slice(0, 3)
    let active = 2
    const focus = action('focus', 'next shell', () => { active = (active + 1) % shells.length; draw() })
    $('[role=status]', root).before(focus)
    function draw() {
      const n = shells.length
      while (box.children.length < n) box.append(el('span'))
      while (box.children.length > n) box.lastChild.remove()
      tiles(1000, 625, n).forEach((r, i) => {
        const pane = box.children[i]
        pane.textContent = shells[i]
        pane.toggleAttribute('data-active', i === active)
        Object.assign(pane.style, { left: r.x / 10 + '%', top: r.y / 6.25 + '%', width: r.w / 10 + '%', height: r.h / 6.25 + '%' })
      })
      const text = (n === 1 ? '1 shell' : n + ' shells') + ' · active ' + shells[active]
      $('[role=status]', root).textContent = text
      box.setAttribute('aria-label', text)
      $('[data-act=open]', root).disabled = n === 7
      focus.disabled = $('[data-act=close]', root).disabled = n === 1
    }
    $('[data-act=open]', root).onclick = () => {
      shells.push(names.find(name => !shells.includes(name)))
      active = shells.length - 1
      draw()
    }
    $('[data-act=close]', root).onclick = () => {
      shells.splice(active, 1)
      active = Math.min(active, shells.length - 1)
      draw()
    }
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
    list.onkeydown = event => {
      const delta = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[event.key]
      if (!delta || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      const next = delta > 0 ? event.target.nextElementSibling : event.target.previousElementSibling
      if (next) { next.focus(); pick(next) }
    }
    pick(list.firstChild)
  },
  video(root) {
    const reels = $$('canvas', root).map(canvas => ({ canvas, fps: Number(canvas.dataset.fps) }))
    const sprite = el('canvas', { width: 130, height: 150 })
    halftone(sprite, 'drop', { cy: .62, r: .3, step: 5 })
    const paint = (canvas, t) => { const c = canvas.getContext('2d'); c.clearRect(0, 0, 700, 150); c.drawImage(sprite, 285 + 285 * Math.sin(t / 700), 0) }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let playing = !motion.matches, visible = false, frame, time = 0, last
    const status = el('p', { role: 'status' })
    function draw() {
      const samples = reels.map(({ canvas, fps }) => {
        const sample = Math.floor(time * fps / 1000)
        paint(canvas, sample * 1000 / fps)
        return sample
      })
      if (!playing) status.textContent = Math.floor(time) + ' ms · ' + samples.join(' vs ') + ' frames'
    }
    function run(now) {
      time += now - (last ?? now)
      last = now
      draw()
      frame = requestAnimationFrame(run)
    }
    function update() {
      cancelAnimationFrame(frame)
      last = undefined
      toggle.textContent = playing ? 'pause' : 'play'
      status.textContent = playing ? 'playing' : ''
      draw()
      if (visible && playing) frame = requestAnimationFrame(run)
    }
    const toggle = action('play', '', () => { playing = !playing; update() })
    const step = action('step', '+100 ms', () => {
      playing = false
      time = Math.floor(time / 100) * 100 + 100
      update()
    })
    $('.reel', root).before(el('div', { className: 'controls' }, toggle, step, status))
    motion.onchange = () => { if (motion.matches) { playing = false; update() } }
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update() }).observe(root)
    update()
  },
  session(root) {
    const button = $('[data-act=drop]', root), status = $('[role=status]', root)
    const phone = $('[data-count=phone]', root), pc = $('[data-count=pc]', root)
    const log = el('pre', { className: 'transcript', textContent: 'PC · waiting for a build' })
    const replay = el('p', { className: 'caption', textContent: 'phone · connected' })
    $('.wire', root).after(log, replay)
    let build = 0
    phone.textContent = pc.textContent = 'line 0'
    button.onclick = () => {
      const off = root.toggleAttribute('data-off')
      button.textContent = off ? 'reconnect' : 'drop the connection'
      if (off) {
        build++
        pc.textContent = 'line ' + build * 2
        log.textContent = '#' + (build * 2 - 1) + ' build ' + build + ' compiled\n#' + build * 2 + ' tests passed'
        replay.textContent = 'phone · waiting at ' + phone.textContent
        status.textContent = 'phone offline · 2 new lines on the PC'
      } else {
        phone.textContent = pc.textContent
        replay.textContent = 'phone · ' + log.textContent.replace('\n', ' · ')
        status.textContent = 'same shell · replayed 2 missed lines on the phone'
      }
    }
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
    const reset = action('reset-tasks', 'reset tasks', () => {
      events = 0
      list.replaceChildren()
      log.replaceChildren()
      populate()
    })
    $('.gate', root).append(el('div', { className: 'controls' }, reset))
    function populate() {
      for (const [task, agent] of [['fix-login', 'claude'], ['dark-mode', 'codex'], ['faster-search', 'opencode']]) {
        const state = el('small')
        const button = el('button')
        const row = el('li', {}, el('span', { className: 'agent', textContent: agent }), el('span', { className: 'lane' }, el('strong', { textContent: task }), state), button)
        const ready = () => {
          state.textContent = 'checks passed'
          button.textContent = 'approve'
          button.setAttribute('aria-label', 'approve ' + task)
          button.onclick = () => {
            say(task + ' approved by you')
            say(task + ' merged')
            state.textContent = 'merged'
            row.dataset.merged = ''
            button.disabled = true
            button.textContent = 'merged'
            button.removeAttribute('aria-label')
          }
          say(task + ' ready')
        }
        list.append(row)
        if (agent === 'opencode') {
          state.textContent = 'checks failed'
          button.textContent = 'retry'
          button.setAttribute('aria-label', 'retry ' + task)
          button.onclick = ready
          say(task + ' blocked')
        } else ready()
      }
    }
    populate()
  },
  sync(root) {
    const values = ['vim', 'nvim', 'helix', 'nano'], status = $('[role=status]', root), sides = $$('[data-side]', root)
    const [repo, live] = sides.map(side => $('code', side))
    let i = 0, conflict = false
    const next = () => 'EDITOR=' + values[++i % values.length]
    function sync(fromLive) {
      const backup = repo.textContent
      if (fromLive) repo.textContent = live.textContent
      else live.textContent = repo.textContent
      status.textContent = fromLive ? 'live wins · repo backup ' + backup : 'repo copied to live file'
      sides.forEach(side => { side.dataset.changed = ''; side.disabled = false })
    }
    const both = action('conflict', 'edit both copies', () => {
      conflict = !conflict
      both.textContent = conflict ? 'sync both' : 'edit both copies'
      if (!conflict) return sync(true)
      repo.textContent = next()
      live.textContent = next()
      sides.forEach(side => { side.disabled = true })
      status.textContent = 'both changed since the last sync'
    })
    status.before(el('div', { className: 'controls' }, both))
    for (const side of sides) side.onclick = () => {
      both.disabled = true
      sides.forEach(s => { s.toggleAttribute('data-changed', s === side); s.disabled = true })
      $('code', side).textContent = next()
      const fromLive = side.dataset.side === 'live'
      status.textContent = fromLive ? 'live file edited' : 'repo edited'
      setTimeout(() => { sync(fromLive); both.disabled = false }, 500)
    }
  },
  shot(root) {
    const area = $('.shot', root), pick = $('.pick', root), status = $('[role=status]', root), modes = $$('[data-mode]', root)
    const preview = $('.shot-preview', root)
    const point = e => {
      const box = area.getBoundingClientRect()
      return {
        x: Math.max(0, Math.min(area.clientWidth, e.clientX - box.left - area.clientLeft)),
        y: Math.max(0, Math.min(area.clientHeight, e.clientY - box.top - area.clientTop))
      }
    }
    let mode = 'shot', start = null, rect = null, timer
    const label = () => mode === 'shot' ? 'drag or select notes for a png.' : 'choose a region for a 3 s clip.'
    const stop = () => { clearInterval(timer); timer = null; delete root.dataset.recording }
    const setMode = next => {
      stop(); mode = next; start = null; rect = null; pick.hidden = true
      preview.hidden = true
      modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
      status.textContent = label()
    }
    const draw = (x, y, w, h) => { rect = { x, y, w, h }; Object.assign(pick.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); pick.hidden = false }
    const finish = () => {
      if (!rect) return
      const w = Math.round(rect.w), h = Math.round(rect.h)
      if (w < 4 || h < 4) { pick.hidden = true; rect = null; status.textContent = 'that box is too small. ' + label(); return }
      if (mode === 'shot') {
        const scene = $('.scene', area).cloneNode(true)
        Object.assign(scene.style, {
          width: area.clientWidth + 'px', minHeight: area.clientHeight + 'px',
          left: -rect.x + 'px', top: -rect.y + 'px'
        })
        preview.style.width = w + 'px'
        preview.style.height = h + 'px'
        preview.replaceChildren(scene)
        preview.hidden = false
        status.textContent = `sample ${w} × ${h} png · clipboard unchanged.`
        return
      }
      let n = -1
      stop(); root.dataset.recording = ''
      const tick = () => { n += 1; status.textContent = n < 3 ? `● recording ${n}/3 s…` : `sample ${w} × ${h} clip.webm · 3 s.`; if (n >= 3) stop() }
      tick(); timer = setInterval(tick, 1000)
    }
    status.before(action('notes', 'select notes', () => {
      stop()
      const notes = $('.scene-main', root)
      draw(notes.offsetLeft, notes.offsetTop, notes.offsetWidth, Math.min(notes.offsetHeight, area.clientHeight - notes.offsetTop))
      finish()
    }))
    modes.forEach(b => { b.onclick = () => setMode(b.dataset.mode) })
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0) return
      start = point(e)
      area.setPointerCapture(e.pointerId); e.preventDefault(); stop(); delete root.dataset.recording
      draw(start.x, start.y, 0, 0)
    })
    area.addEventListener('pointermove', e => {
      if (!start) return
      const { x, y } = point(e)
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
    const range = $('input', root), status = el('p', { role: 'status' })
    range.min = 32
    const gap = parseFloat(getComputedStyle(wall).gap)
    function capacity(size) {
      return Math.floor((wall.clientWidth + gap) / (size + gap)) * Math.floor((wall.clientHeight + gap) / (size + gap))
    }
    function zoom(size) {
      range.value = size
      wall.style.setProperty('--size', range.value + 'px')
      status.textContent = range.value + ' px · ' + Math.min(capacity(+range.value), wall.childElementCount) + ' of 24 in full view'
    }
    range.oninput = () => zoom(range.value)
    const fit = action('fit', 'fit all', () => {
      let size = +range.max
      while (size > +range.min && capacity(size) < wall.childElementCount) size--
      zoom(size)
    })
    wall.before(el('div', { className: 'controls' }, fit, status))
    new ResizeObserver(() => zoom(range.value)).observe(wall)
  },
}

// Only the drawer and its dismiss target stay interactive on narrow screens.
export function tocDrawer() {
  const nav = $('#toc'), open = $('.toc-open'), close = $('.toc-close'), scrim = $('.toc-scrim')
  if (!nav || !open || !close || !scrim) return
  const count = $$('ol li', nav).length
  $('.toc-label', open).textContent = $('.toc-count', nav).textContent = count + ' projects'
  const wide = matchMedia('(min-width: 640px)')
  const links = $$('a[href^="#"]', nav)
  const background = $$('main > *, body > footer').filter(node => node !== nav && node !== scrim)
  const isOpen = () => document.body.hasAttribute('data-toc-open')
  const set = (state, restoreFocus = false) => {
    document.body.toggleAttribute('data-toc-open', state)
    open.setAttribute('aria-expanded', String(state))
    document.documentElement.style.overflow = state ? 'hidden' : ''
    nav.inert = !wide.matches && !state
    background.forEach(node => { node.inert = state })
    if (state) {
      nav.scrollTop = 0
      // The drawer starts visibility:hidden until Chrome starts the transition.
      const focusClose = () => {
        if (!isOpen()) return
        if (getComputedStyle(nav).visibility === 'hidden') requestAnimationFrame(focusClose)
        else close.focus({ preventScroll: true })
      }
      focusClose()
    } else if (restoreFocus) open.focus()
  }
  open.onclick = () => { if (!wide.matches) set(true) }
  close.onclick = scrim.onclick = () => set(false, true)
  links.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (isOpen()) set(false)
    const target = document.getElementById(link.hash.slice(1))
    if (target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
  }))
  document.addEventListener('keydown', e => {
    if (!isOpen()) return
    if (e.key === 'Escape') set(false, true)
    if (e.key !== 'Tab') return
    const last = links.at(-1)
    if (e.shiftKey && document.activeElement === close) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); close.focus() }
  })
  // Chrome can blur a newly hidden link before dispatching the media change.
  let focusedInNav = false
  document.addEventListener('focusin', event => { focusedInNav = nav.contains(event.target) })
  wide.addEventListener('change', () => {
    const wasOpen = isOpen()
    set(false)
    if (wide.matches && wasOpen) links[0].focus()
    if (!wide.matches && focusedInNav) open.focus()
  })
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
