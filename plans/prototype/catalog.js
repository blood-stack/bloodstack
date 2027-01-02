// Each sample keeps its state in the controls so keyboard and touch agree.
function lab(id) {
  const root = document.getElementById(id)
  const output = root.querySelector('output')
  return {
    root, output,
    buttons: root.querySelectorAll('button'),
    range: root.querySelector('input')
  }
}

function switches(buttons, draw) {
  for (const button of buttons) {
    button.onclick = () => {
      button.setAttribute('aria-pressed', button.ariaPressed !== 'true')
      draw(...Array.from(buttons, b => b.ariaPressed === 'true'))
    }
  }
  draw(false, false)
}

// Only one WebGL game should run alongside the fluid background.
let unloadGame
for (const game of document.querySelectorAll('[data-game]')) {
  const play = game.querySelector('.play')
  const close = game.querySelector('.controls button')
  const frame = game.querySelector('iframe')
  play.hidden = false
  play.onclick = () => {
    unloadGame?.()
    unloadGame = unload
    frame.src = game.querySelector('.controls a').href
    play.hidden = true
    frame.hidden = close.hidden = false
    frame.scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  frame.onload = () => {
    if (!frame.hidden) frame.contentWindow.focus()
  }
  function unload() {
    unloadGame = null
    frame.removeAttribute('src')
    frame.hidden = close.hidden = true
    play.hidden = false
  }
  close.onclick = () => {
    unload()
    play.focus()
  }
}

{
  const { root, buttons, output } = lab('beam')
  switches(buttons, (shadow, round) => {
    root.classList.toggle('shaded', shadow)
    root.classList.toggle('rounded', round)
    output.value = `shadow = ${shadow}\ncorner-radius = ${round ? 16 : 0}`
  })
}

{
  const { buttons, output } = lab('bls')
  const files = [
    ['📄 .env', 12, 'hidden-file'],
    ['📜 notes.md', 230, 'markdown'],
    ['🎬 video.mp4', 8600, 'video']
  ]
  switches(buttons, (hidden, size) => {
    const entries = files.filter(([, , type]) => hidden || type !== 'hidden-file')
    if (size) entries.sort((a, b) => b[1] - a[1])
    output.replaceChildren(`$ bls -1F${hidden ? 'A' : ''}${size ? 'S' : ''} --icons emoji\n`)
    for (const [name, bytes, type] of [['📁 src/', null, 'folder'], ...entries]) {
      const row = document.createElement('span')
      row.className = type
      row.textContent = name
      if (bytes !== null) row.append(Object.assign(document.createElement('small'), { textContent: bytes + ' B' }))
      output.append(row)
    }
  })
}

{
  const { buttons, output } = lab('bsrc')
  switches(buttons, includeCore => {
    // The app and core at d1e8599 contain only Blood, so the two rows agree.
    const values = includeCore ? ['19', '4,163', '167', '235', '4,565'] : ['8', '629', '5', '39', '673']
    const heading = document.createElement('strong')
    heading.textContent = '📊 bsrc  Source lines by language'
    const counts = document.createElement('span')
    counts.className = 'counts'
    const labels = ['Language', 'Files', 'Code', 'Comment', 'Blank', 'Total']
    for (const textContent of [...labels, '🩸 Blood', ...values, '🧮 Total', ...values]) {
      counts.append(Object.assign(document.createElement('span'), { textContent }))
    }
    output.replaceChildren(includeCore ? '$ bsrc app core\n' : '$ bsrc app\n', heading, counts)
  })
}

{
  const { root, output } = lab('bps')
  const modes = root.querySelectorAll('[aria-pressed]')
  const group = root.querySelector('[aria-controls="processes"]')
  const processes = document.getElementById('processes')
  const rows = processes.querySelectorAll('p')
  const samples = [
    { cpu: [61, 11, 4], history: [5, 6, 4, 9, 8, 36, 22, 64, 51, 92, 73, 83, 46, 57, 39, 73, 66, 88] },
    { cpu: [16, 6, 52], history: [75, 69, 71, 79, 84, 77, 72, 68, 71, 77, 81, 74, 69, 72, 84, 78, 70, 66] },
    { cpu: [1, 3, 0], history: [4, 3, 4, 6, 3, 4, 9, 5, 7, 3, 5, 3, 9, 4, 3, 4, 6, 3] }
  ]
  const wave = root.querySelector('polyline')
  const toggle = root.querySelector('.wave-toggle')
  toggle.onclick = () => {
    const paused = wave.classList.toggle('paused')
    toggle.textContent = paused ? '▶' : 'Ⅱ'
    toggle.ariaLabel = toggle.title = paused ? 'Play wave' : 'Pause wave'
  }
  new IntersectionObserver(([entry]) => wave.classList.toggle('visible', entry.isIntersecting))
    .observe(root.querySelector('.cpu-history'))
  function draw({ cpu, history }) {
    const total = cpu.reduce((sum, value) => sum + value, 0)
    root.querySelector('.cpu-total').textContent = total + '% CPU'
    root.querySelector('.bar').style.setProperty('--part', total + '%')
    // Two matching periods make the one-viewport slide seamless.
    const cycle = [...history, total]
    const points = [...cycle, ...cycle, cycle[0]].map((value, i) => `${i * 360 / cycle.length},${100 - value}`)
    wave.setAttribute('points', `0,102 ${points.join(' ')} 720,102`)
    const peak = cpu.indexOf(Math.max(...cpu))
    rows.forEach((row, i) => {
      row.classList.toggle('busiest', i === peak)
      row.querySelector('span').textContent = cpu[i] + '%'
      row.nextElementSibling.style.setProperty('--part', cpu[i] + '%')
    })
    output.value = processes.hidden ? '3 processes grouped by application'
      : `PID ${rows[peak].dataset.pid} · ${rows[peak].dataset.name} uses ${cpu[peak]}% CPU`
  }
  let active = 0
  modes.forEach((mode, i) => {
    mode.onclick = () => {
      active = i
      modes.forEach(button => button.setAttribute('aria-pressed', button === mode))
      draw(samples[i])
    }
  })
  group.onclick = () => {
    processes.hidden = !processes.hidden
    group.setAttribute('aria-expanded', !processes.hidden)
    draw(samples[active])
  }
  draw(samples[active])
}

{
  const { buttons, output } = lab('bouncer')
  const previews = [
    '$ login-rescue i3 --dry-run\nStart i3 on tty2 for one session.\nBoot default stays bouncer.',
    '$ login-rescue ubuntu --dry-run\nRestore GDM now and at boot.'
  ]
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button))
      output.value = previews[i] + '\nPreview only · no changes'
    }
  })
}

{
  const { root, range, output } = lab('burn')
  const update = () => {
    const used = range.valueAsNumber
    const left = 100 - used
    const pace = used === left ? 'on pace' : used < left
      ? `push ${(left / used).toFixed(1)}x`
      : `${(used / left).toFixed(1)}x fast`
    root.style.setProperty('--used', used + '%')
    output.value = `${used}% used · ${left}% left\n${pace}`
  }
  range.oninput = update
  update()
}

{
  const { buttons: [schedule, advance, reset], output } = lab('blitzcord')
  const initial = output.value
  schedule.onclick = () => {
    output.value = '14:00  #break · tea due at 16:00'
    advance.disabled = false
    advance.focus({ preventScroll: true })
    schedule.disabled = true
  }
  advance.onclick = () => {
    output.value = '16:00  blitzcord → #break\nReminder · tea'
    reset.focus({ preventScroll: true })
    advance.disabled = true
  }
  reset.onclick = () => {
    output.value = initial
    schedule.disabled = false
    advance.disabled = true
    schedule.focus({ preventScroll: true })
  }
}

{
  const { root, output, buttons: [shell, editor, down, up] } = lab('bar')
  const meters = root.querySelectorAll('meter')
  const active = root.querySelector('.panels span')
  let level = 40
  function render(workspace, delta = 0) {
    if (workspace) {
      shell.setAttribute('aria-pressed', workspace === shell)
      editor.setAttribute('aria-pressed', workspace === editor)
      active.textContent = workspace === shell ? 'shell' : 'editor'
    }
    level = Math.max(0, Math.min(100, level + delta))
    for (const meter of meters) meter.value = level
    output.value = `DP-2 · ${shell.ariaPressed === 'true' ? 1 : 2} · ${active.textContent} · volume ${level}%`
  }
  shell.onclick = () => render(shell)
  editor.onclick = () => render(editor)
  down.onclick = () => render(null, -5)
  up.onclick = () => render(null, 5)
}

{
  const { root, output } = lab('board')
  const candidates = root.querySelectorAll('.suggestions button')
  const [swipe, type, backspace, reset] = root.querySelectorAll('.keys button')
  const initial = output.value
  let undoSwipe = false
  function show(text, swiped = false) {
    output.value = text
    undoSwipe = swiped
    const suggest = text === initial + 'b'
    for (const candidate of candidates) candidate.disabled = !suggest
    type.disabled = swipe.disabled = text !== initial
    backspace.disabled = text === initial
    const next = suggest ? candidates[0] : text === initial ? swipe : backspace
    next.focus({ preventScroll: true })
  }
  swipe.onclick = () => show(initial + 'red ', true)
  type.onclick = () => show(initial + 'b')
  for (const candidate of candidates) candidate.onclick = () => show(initial + candidate.textContent + ' ')
  backspace.onclick = () => show(undoSwipe ? initial : output.value.slice(0, -1))
  reset.onclick = () => show(initial)
}

{
  const { range, buttons: [reset], output } = lab('bloodstack')
  const update = () => {
    const opacity = range.valueAsNumber / 100
    const canvas = document.querySelector('#fluid[data-ready]')
    if (canvas) canvas.style.opacity = opacity
    document.querySelector('.specimen').style.setProperty('--opacity', opacity)
    output.value = range.value + '%' + (canvas ? '' : ' · sample only, WebGL unavailable')
  }
  range.oninput = update
  reset.onclick = () => { range.value = range.defaultValue; update() }
}

function markTarget() {
  for (const link of document.querySelectorAll('#toc a')) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('hashchange', markTarget)
markTarget()

{
  const { root, buttons, output } = lab('boutme')
  const graph = root.querySelector('.panes span:last-child')
  switches(buttons, split => {
    graph.hidden = !split
    output.value = split ? '3 windows · terminal above graph' : '2 windows · side by side'
  })
}

{
  const { buttons, output } = lab('bmux')
  switches(buttons, isolated => {
    output.value = isolated ? 'A → 1   B → 2\nBoth images visible' : 'A → 1   B → 1\nB replaces A'
  })
}

{
  const { buttons, output } = lab('blooddisk')
  switches(buttons, phone => {
    output.value = phone
      ? 'Allocated · 0 B reported\nApparent · 6 GB video + 3 GB photos'
      : 'Allocated · 8 GB video + 4 GB photos'
  })
}

{
  const { buttons, output } = lab('bite')
  switches(buttons, selected => {
    const text = selected ? 'red moon' : 'empty'
    output.value = 'Selection   ' + text + '\nClipboard   ' + text
  })
}

{
  const { root, buttons: [next], output } = lab('behold')
  const matches = root.querySelectorAll('pre span')
  function show(index) {
    matches.forEach((match, i) => match.classList.toggle('match', i === index))
    output.value = `/moon · ${index + 1} of ${matches.length}`
    next.onclick = () => show((index + 1) % matches.length)
  }
  show(0)
}

{
  const { buttons, output } = lab('booker')
  switches(buttons, connected => {
    output.value = 'Tea\nTerminal   15:00\nPhone      ' + (connected ? '15:00 · synced' : '14:00 · offline')
  })
}

{
  const { root, output, buttons: [send, close, all, pause] } = lab('bnoti')
  const notes = root.querySelector('.notes')
  const queue = [
    ['Backup', 'Backup complete', 'home · 1.2 GB in 40 seconds', false],
    ['Codex', 'Build finished', 'bnoti · parity 3 of 3', false],
    ['System', 'Battery low', '18% remaining', false],
    ['Heroku', 'Deploy failed', 'release 42 · log attached', true],
  ]
  const shown = [], held = []
  let next = 0, paused = false
  function row([app, title, body, critical]) {
    const note = document.createElement('div')
    note.className = critical ? 'note critical' : 'note'
    const head = document.createElement('b')
    head.textContent = title
    const text = document.createElement('span')
    text.textContent = app + ' · ' + body
    note.append(head, text)
    return note
  }
  function plain(className, text) {
    const box = document.createElement('div')
    box.className = className
    box.textContent = text
    return box
  }
  function render() {
    const rows = shown.slice(0, 4).map(row)
    if (shown.length > 4) rows.push(plain('more', `(${shown.length - 4} more)`))
    notes.replaceChildren(...(rows.length ? rows : [plain('empty', 'no notifications')]))
    output.value = `${shown.length} displayed · ${held.length} waiting · ${paused ? 'paused' : 'running'}\nsample only · your notification bus is untouched`
    pause.setAttribute('aria-pressed', paused)
  }
  send.onclick = () => {
    const note = queue[next++ % queue.length]
    ;(paused ? held : shown).unshift(note)
    render()
  }
  close.onclick = () => { shown.shift(); render() }
  all.onclick = () => { shown.length = 0; held.length = 0; render() }
  pause.onclick = () => {
    paused = !paused
    if (!paused) shown.unshift(...held.splice(0))
    render()
  }
  render()
}

{
  const { root, output, buttons: [previous, next, drop] } = lab('bdragon')
  const popup = root.querySelector('.popup')
  const image = root.querySelector('img')
  const [name, count] = root.querySelector('figcaption').children
  const target = root.querySelector('.target')
  const files = ['brightwick.jpg', 'bullet.jpg', 'burst-preview.png']
  let at = 0, dragging = false
  function show(index) {
    at = index
    image.src = files[at]
    image.alt = `Sample picture ${at + 1} of ${files.length}`
    name.textContent = files[at]
    count.textContent = `${at + 1} / ${files.length}`
    previous.disabled = at === 0
    next.disabled = at === files.length - 1
  }
  function dropped() {
    target.textContent = files.join(' · ')
    output.value = `${files.length} files dropped · popup would close with -x\nsample only · nothing left this page`
  }
  popup.ondragstart = event => {
    dragging = true
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', files.join('\n'))
  }
  popup.ondragend = () => { dragging = false; target.classList.remove('over') }
  // Only the sample popup may land here; a visitor's own files are left alone.
  target.ondragover = event => {
    if (!dragging) return
    event.preventDefault()
    target.classList.add('over')
  }
  target.ondragleave = () => target.classList.remove('over')
  target.ondrop = event => { if (dragging) { event.preventDefault(); dropped() } }
  previous.onclick = () => show(at - 1)
  next.onclick = () => show(at + 1)
  drop.onclick = dropped
  show(0)
  output.value = 'bdragon -x ' + files.join(' ')
}

{
  const { buttons, output } = lab('bpdf')
  const cards = [
    ['Stream filters', 'core/filters.blood', 'Flate, ASCIIHex, LZW, ASCII85, RunLength, predictors and picture codecs, decoded into one byte pool.'],
    ['Operators', 'core/tokens.blood', 'Names and strings land in the pool; dictionaries and inline images keep ranges; unknown bytes are skipped so a damaged page still yields its later operators.'],
    ['Outlines', 'core/cff.blood · core/truetype.blood', 'Type 2 charstrings, glyf tables, CMaps and ToUnicode pairs, each table read once so a lookup halves.'],
    ['Glyph cache', 'core/paint.blood', 'Coverage is cached per glyph, so a page becomes one flat list of byte copies instead of a coloured redraw.'],
    ['Not started', 'the plan’s waves 4 to 7', 'Interpreter, renderer, bpdf text and the window. No window opens a PDF yet.'],
  ]
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', other === button))
      const [label, file, note] = cards[i]
      output.value = `$ scripts/test\nPASS core passed=129\n\n${label} · ${file}\n${note}`
    }
  })
  buttons[0].onclick()
}

{
  const { buttons, output } = lab('bskills')
  const skills = [
    ['blood-cli', 'One entry point, one flag contract: flags, help text, exit codes and stdout.', 'bsrc/app/main.blood'],
    ['blood-gui', 'Native X11 and desktop windows on the first-party pkg/ui stack.', 'bond/workspace.blood'],
    ['blood-heroui', 'Typed controls, charts and icons through BloodHeroUI (PoraUI).', 'bond/patches/ui/README.md'],
    ['blood-publish', 'Origin, Blink audit, OG card, inventory, changelog and live check.', 'bloodstack/README.md'],
    ['blood-shot', 'Launch trailers, demo films and README hero video.', 'official/blood-code/pkg/motion/README.md'],
    ['blood-taste', 'b-names, one-sentence comments, terse help and status text.', 'official/blood-code/docs/style.md'],
    ['blood-tui', 'Full-screen frame-drawing terminal apps.', 'banger/workspace.blood'],
    ['blood-ux', 'Fixed identity tokens and the cross-cutting UX floor.', 'skills/blood-ux/references/tokens.md'],
    ['blood-web', 'WebAssembly builds, previews, OG cards and accessibility.', 'bullet/scripts/build.mjs'],
  ]
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', other === button))
      const [name, remit, cite] = skills[i]
      output.value = `$ scripts/lint-skill --all\nPASS all 9 skills\n\n${name}\n${remit}\ncites ${cite}`
    }
  })
  buttons[0].onclick()
}

{
  const { root, buttons, output } = lab('bspotify')
  const bars = {
    wall: root.querySelector('.spotify-clock .clock-wall i'),
    heard: root.querySelector('.spotify-clock .clock-heard i'),
  }
  // The README table: play 2 s, seek ahead 2 s, pause, 10 s offline, resume,
  // then 3 more seconds before Stop. Only the seconds actually heard count.
  let wall = 0, heard = 0, playing = false, replayed = false, note = ''
  function render() {
    const scale = Math.max(17, wall)
    bars.wall.style.setProperty('--part', (wall / scale) * 100 + '%')
    bars.heard.style.setProperty('--part', (heard / scale) * 100 + '%')
    output.value = `${wall} s on the wall · ${heard} s heard · ${playing ? 'playing' : 'stopped'}\n${note || 'the clock only runs while the track plays'}`
  }
  const seconds = { play: 2, seek: 2, pause: 0, resume: 10, stop: 3, replay: 0 }
  for (const button of buttons) {
    button.onclick = () => {
      const act = button.dataset.act
      if (act === 'replay') {
        replayed = true
        note = `phone sent the same play again · total unchanged at ${heard} s`
        return render()
      }
      wall += seconds[act]
      // Play, the seek that follows it and the last three seconds of the
      // sample are the only seconds the listener actually heard.
      if (act === 'play' || act === 'seek' || act === 'stop') heard += seconds[act]
      if (act === 'play') {
        playing = true
        note = replayed ? 'still one play on record' : ''
      }
      if (act === 'seek') note = 'the position jumps, the clock does not'
      if (act === 'pause') { playing = false; note = 'paused · the clock stops' }
      if (act === 'resume') { playing = false; note = '10 s offline · nothing counted' }
      if (act === 'stop') { playing = false; note = 'stopped' }
      render()
    }
  }
  render()
}

