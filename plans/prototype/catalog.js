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
  const files = [['.env', 12], ['notes', 230], ['video', 8600]]
  switches(buttons, (hidden, size) => {
    const entries = files.filter(([name]) => hidden || !name.startsWith('.'))
    if (size) entries.sort((a, b) => b[1] - a[1])
    output.value = [
      `$ bls -1F${hidden ? 'A' : ''}${size ? 'S' : ''}`,
      'src/', ...entries.map(([name, bytes]) => name.padEnd(9) + String(bytes).padStart(5) + ' B')
    ].join('\n')
  })
}

{
  const { buttons: [group], output } = lab('bps')
  const processes = document.getElementById('processes')
  group.onclick = () => {
    processes.hidden = !processes.hidden
    group.setAttribute('aria-expanded', !processes.hidden)
    output.value = processes.hidden ? '3 processes grouped by application' : 'PID 812 · renderer uses 61% CPU'
  }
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
  const { root, buttons: [videos], output } = lab('blooddisk')
  const map = root.querySelector('.disk')
  const [middle, small] = map.querySelectorAll('span')
  videos.onclick = () => {
    const inside = map.classList.toggle('inside')
    videos.textContent = inside ? 'Back to /home' : 'Videos\n12 GB'
    middle.textContent = inside ? 'movie.mp4\n9 GB' : 'Music\n5 GB'
    small.textContent = inside ? 'clip.mp4\n3 GB' : 'Docs\n3 GB'
    output.value = inside ? '/home/Videos · movie.mp4 uses 75%' : '/home · 20 GB'
  }
}

{
  const { buttons: [inspect], output } = lab('blood')
  const initial = output.value
  inspect.onclick = async () => {
    if (output.value !== initial) {
      output.value = initial
      inspect.textContent = 'Inspect fluid.wasm'
      return
    }
    try {
      const response = await fetch(new URL('fluid.wasm', import.meta.url))
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const module = await WebAssembly.compile(await response.arrayBuffer())
      const names = WebAssembly.Module.exports(module)
        .filter(e => e.kind === 'function' && e.name.startsWith('airlock_'))
        .map(e => e.name)
      output.value = [names.length + ' airlock functions', ...names].join('\n')
      inspect.textContent = 'Hide exports'
    } catch {
      output.value = 'Could not read fluid.wasm. Check your connection and reload the page.'
      inspect.textContent = 'Dismiss'
    }
  }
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
