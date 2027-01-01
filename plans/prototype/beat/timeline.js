// The timeline page. One WASM instance, host-owned buffers and DOM writes:
// Blood supplies every date, total, height, colour and label, and this file
// fetches, handles input and writes those values into the ids in index.html.
const SAMPLE = 'Kevin-Mok'
const NAME_BYTES = 256
const VIEW_BYTES = 262144
const DAY_SLOTS = 8036
const EPOCH = 719163
const PAGE = 30
const PAGE_LIMIT = 1000

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const form = document.querySelector('form')
const input = form.querySelector('input')
const status = document.querySelector('#status')
const headline = document.querySelector('#headline')
const detail = document.querySelector('#detail')
const readout = document.querySelector('#readout')
const chart = document.querySelector('#chart')
const startInput = document.querySelector('#start')
const endInput = document.querySelector('#end')
const month = document.querySelector('#month')
const last = document.querySelector('#last')
const yearInput = document.querySelector('#year')
const strip = document.querySelector('#strip')
const overview = document.querySelector('#overview')
const overviewPath = overview.querySelector('path')
const windowEl = document.querySelector('#window')
const fromInput = document.querySelector('#from')
const toInput = document.querySelector('#to')
const yearsBox = document.querySelector('#years')
const commitsTitle = document.querySelector('#commits-title')
const commitsBox = document.querySelector('#commits')
const commitsStatus = document.querySelector('#commits-status')
const more = document.querySelector('#more')
const posterLink = document.querySelector('#poster-link')

function connect() {
  return WebAssembly.instantiateStreaming(fetch('./beat.wasm'))
    .then(result => result.instance.exports)
    .catch(async () => {
      const bytes = await (await fetch('./beat.wasm')).arrayBuffer()
      return (await WebAssembly.instantiate(bytes)).instance.exports
    })
    .then(exports => {
      exports.__wasm_call_ctors?.()
      return exports
    })
}

const wasm = await connect()

function allocate(size) {
  const ptr = wasm.blood_alloc(size, 16) >>> 0
  if (!ptr) throw Error('WebAssembly allocation failed')
  return ptr
}

function slice(ptr, length) {
  return new Uint8Array(wasm.memory.buffer, ptr, length)
}

function writeText(ptr, text) {
  const data = encoder.encode(text)
  slice(ptr, data.length).set(data)
  return data.length
}

function readView(length) {
  return JSON.parse(decoder.decode(slice(viewPtr, length)))
}

// Each response body is allocated and released around its call, so a long
// session stays flat in memory. Views are rebuilt because memory can grow.
function withBody(bytes, call) {
  const size = Math.max(bytes.length, 1)
  const ptr = allocate(size)
  try {
    if (bytes.length) slice(ptr, bytes.length).set(bytes)
    return call(ptr, bytes.length)
  } finally {
    wasm.blood_free(ptr, size)
  }
}

const namePtr = allocate(NAME_BYTES)
const todayPtr = allocate(16)
const daysPtr = allocate(DAY_SLOTS * 4)
const viewPtr = allocate(VIEW_BYTES)

const today = new Date()
const pad = value => String(value).padStart(2, '0')
writeText(todayPtr, `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`)

function ordinal(iso) {
  const parts = iso.split('-')
  if (parts.length !== 3) return null
  const year = Number(parts[0]), month = Number(parts[1]), day = Number(parts[2])
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return null
  if (!Number.isInteger(month) || month < 1 || month > 12) return null
  if (!Number.isInteger(day) || day < 1 || day > 31) return null
  const days = Date.UTC(year, month - 1, day) / 86400000
  const back = new Date(days * 86400000)
  if (back.getUTCDate() !== day || back.getUTCMonth() !== month - 1) return null
  return days + EPOCH
}

const state = {name: SAMPLE, days: 0, first: 0, years: [], from: 0, to: 0, view: null}
const commitCache = new Map()
let focusIndex = 0
let frame = 0
let drag = null
let commitTimer = 0
let commitAbort = null
let commitPage = 1
let commitItems = []
let commitTotal = 0

function hex(color) {
  return '#' + (color >>> 0).toString(16).padStart(6, '0')
}

function loadFeed(text, code) {
  const bytes = encoder.encode(text)
  return withBody(bytes, (ptr, length) =>
    readView(wasm.timeline_load(ptr, length, code, todayPtr, daysPtr, viewPtr)))
}

function commitsPage(bytes, code, wait) {
  return withBody(bytes, (ptr, length) =>
    readView(wasm.timeline_commits(ptr, length, code, wait, viewPtr)))
}

function openName(value) {
  return readView(wasm.timeline_open(namePtr, writeText(namePtr, value), viewPtr))
}

function searchUrl(page) {
  if (!state.days) return ''
  return readView(wasm.timeline_search(namePtr, writeText(namePtr, state.name),
    state.first + state.from, state.first + state.to, page, 30, viewPtr)).url
}

async function fetchText(url) {
  const response = await fetch(url, {credentials: 'omit'})
  if (!response.ok) throw Error(`${url} ${response.status}`)
  return response.text()
}

function applyLoaded(loaded, name) {
  state.name = name
  state.days = loaded.days
  state.first = loaded.first
  state.years = loaded.years
  overviewPath.setAttribute('d', loaded.path)
  overview.setAttribute('viewBox', `0 0 ${Math.max(1, state.days - 1)} 100`)
  fromInput.max = String(Math.max(0, state.days - 1))
  toInput.max = fromInput.max
  labelYears()
  fillYears()
  posterLink.setAttribute('href', './poster.html?u=' + encodeURIComponent(name))
}

function fillYears() {
  const options = [new Option('All years', 'all')]
  for (const year of state.years) options.push(new Option(String(year.year), String(year.year)))
  yearInput.replaceChildren(...options)
}

function labelYears() {
  yearsBox.replaceChildren()
  const span = Math.max(1, state.days - 1)
  for (const year of state.years) {
    const label = document.createElement('span')
    label.textContent = String(year.year)
    label.style.left = (year.from / span * 100) + '%'
    yearsBox.append(label)
  }
  fitYears()
}

// Ticks sit at the year's first day, not at even spacing, and a tick that
// would touch its neighbour is dropped, newest year first.
function fitYears() {
  const labels = [...yearsBox.children]
  if (!labels.length) return
  for (const label of labels) {
    label.hidden = false
    label.style.transform = 'translateX(-50%)'
  }
  const ordered = labels.sort((a, b) => Number.parseFloat(b.style.left) - Number.parseFloat(a.style.left))
  let lowest = Infinity
  for (const label of ordered) {
    const box = label.getBoundingClientRect()
    if (box.right > lowest - 6) {
      label.hidden = true
      continue
    }
    lowest = box.left
  }
}

function paint(selected) {
  state.view = selected
  state.from = selected.from
  state.to = selected.to
  headline.textContent = selected.headline
  detail.textContent = selected.detail
  readout.textContent = ''
  fromInput.value = String(selected.from)
  toInput.value = String(selected.to)
  fromInput.setAttribute('aria-valuetext', selected.start)
  toInput.setAttribute('aria-valuetext', selected.end)
  startInput.value = selected.start
  endInput.value = selected.end
  const span = Math.max(1, state.days - 1)
  windowEl.style.left = (selected.from / span * 100) + '%'
  windowEl.style.width = ((selected.to - selected.from) / span * 100) + '%'
  fromInput.style.zIndex = selected.from * 2 >= state.days - 1 ? '3' : ''
  paintBars(selected.bars)
}

function paintBars(items) {
  for (let index = 0; index < items.length; index++) {
    let bar = chart.children[index]
    if (!bar) {
      bar = document.createElement('button')
      bar.type = 'button'
      bar.className = 'bar'
      chart.append(bar)
    }
    const item = items[index]
    bar.dataset.from = String(item.from)
    bar.dataset.to = String(item.to)
    bar.style.height = (item.height / 10) + '%'
    bar.style.background = hex(item.color)
    bar.title = item.label
    bar.setAttribute('aria-label', item.label)
  }
  for (let index = chart.children.length - 1; index >= items.length; index--) chart.children[index].remove()
  if (focusIndex > items.length - 1) focusIndex = Math.max(0, items.length - 1)
  for (let index = 0; index < chart.children.length; index++) {
    chart.children[index].tabIndex = index === focusIndex ? 0 : -1
  }
}

function syncHash(mode) {
  if (!state.view?.start) return
  const href = location.pathname + location.search + `#${state.name}/${state.view.start}/${state.view.end}`
  if (location.hash === `#${state.name}/${state.view.start}/${state.view.end}`) return
  if (mode === 'push') history.pushState(null, '', href)
  else history.replaceState(null, '', href)
}

function choose(from, to, mode = 'replace') {
  if (!state.days) return
  const selected = readView(wasm.timeline_select(daysPtr, state.days, state.first, from, to, viewPtr))
  paint(selected)
  if (mode !== 'none') syncHash(mode)
  scheduleCommits()
}

function scheduleChoose() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    choose(Number(fromInput.value), Number(toInput.value), 'replace')
  })
}

function setLimits(index) {
  const end = state.days - 1
  return Math.max(0, Math.min(end, index))
}

function scheduleCommits() {
  clearTimeout(commitTimer)
  commitPage = 1
  commitTimer = setTimeout(() => void loadCommits(), 600)
}

function resetWait(header) {
  const seconds = Number(header)
  if (!Number.isFinite(seconds) || seconds <= 0) return 1
  return Math.max(1, Math.ceil(seconds - Date.now() / 1000))
}

async function loadCommits() {
  if (!state.days || !state.view) return
  commitAbort?.abort()
  const controller = new AbortController()
  commitAbort = controller
  const url = searchUrl(commitPage)
  if (!url) return
  const shown = commitPage
  const cached = commitCache.get(url)
  if (cached) {
    showCommits(cached, shown)
    return
  }
  let code = 0
  let wait = 1
  let body = new Uint8Array()
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      credentials: 'omit',
    })
    code = response.status
    wait = resetWait(response.headers.get('x-ratelimit-reset'))
    if (response.ok) body = new Uint8Array(await response.arrayBuffer())
  } catch {
    // Status zero is a transport failure or a timeout; Blood words the message.
  }
  if (controller.signal.aborted) return
  const page = commitsPage(body, code, wait)
  if (code === 200 && !page.message) commitCache.set(url, page)
  showCommits(page, shown)
}

function showCommits(view, page) {
  if (view.message) {
    commitsTitle.textContent = ''
    commitsStatus.textContent = view.message
    more.hidden = true
    if (page === 1) {
      commitItems = []
      commitTotal = 0
      renderCommits()
    }
    return
  }
  commitsTitle.textContent = view.headline
  commitsStatus.textContent = ''
  commitItems = page === 1 ? view.items : commitItems.concat(view.items)
  commitTotal = view.total
  renderCommits()
  more.hidden = commitItems.length >= commitTotal || commitItems.length >= PAGE_LIMIT
}

function renderCommits() {
  const groups = []
  for (const item of commitItems) {
    const group = groups[groups.length - 1]
    if (group && group.day === item.day) group.items.push(item)
    else groups.push({day: item.day, items: [item]})
  }
  const nodes = []
  for (const group of groups) {
    const heading = document.createElement('div')
    heading.className = 'day'
    heading.textContent = group.day
    nodes.push(heading)
    for (const item of group.items) {
      const row = document.createElement('a')
      row.className = 'commit'
      row.href = item.url
      row.target = '_blank'
      row.rel = 'noopener'
      const time = document.createElement('time')
      time.textContent = item.time
      const title = document.createElement('span')
      title.className = 'title'
      title.textContent = item.title
      const repo = document.createElement('span')
      repo.className = 'repo'
      repo.textContent = item.repo
      row.append(time, title, repo)
      nodes.push(row)
    }
  }
  commitsBox.replaceChildren(...nodes)
}

function parseHash() {
  const raw = location.hash.slice(1)
  const parts = raw.split('/')
  if (parts.length !== 3) return null
  const from = ordinal(parts[1])
  const to = ordinal(parts[2])
  if (from == null || to == null) return null
  return {name: parts[0], from, to}
}

async function explore(value) {
  const opened = openName(value)
  if (opened.message) {
    status.textContent = opened.message
    return false
  }
  status.textContent = `Loading @${opened.name}…`
  let code = 0
  let body = ''
  try {
    const response = await fetch(opened.url, {signal: AbortSignal.timeout(15000), credentials: 'omit'})
    code = response.status
    body = await response.text()
  } catch {
    // Blood words a status-zero transport failure like any other error.
  }
  const loaded = loadFeed(body, code)
  if (loaded.message) {
    status.textContent = loaded.message
    return false
  }
  status.textContent = ''
  applyLoaded(loaded, opened.name)
  return true
}

async function startSample(hash) {
  try {
    const loaded = loadFeed(await fetchText('./timeline.json'), 200)
    if (loaded.message) throw Error(loaded.message)
    applyLoaded(loaded, SAMPLE)
  } catch {
    status.textContent = 'Could not load the example timeline. Reload the page.'
    return
  }
  const end = state.days - 1
  let from = Math.max(0, end - 364)
  let to = end
  if (hash) {
    const low = hash.from - state.first
    const high = hash.to - state.first
    if (high >= 0 && low <= end) {
      from = setLimits(low)
      to = setLimits(high)
    }
  }
  choose(from, to, hash ? 'none' : 'replace')
}

async function boot() {
  const hash = parseHash()
  if (!hash || hash.name.toLowerCase() === SAMPLE.toLowerCase()) {
    await startSample(hash)
    return
  }
  if (!await explore(hash.name)) {
    await startSample(null)
    return
  }
  const low = hash.from - state.first
  const high = hash.to - state.first
  if (high < 0 || low > state.days - 1) {
    const end = state.days - 1
    choose(Math.max(0, end - 364), end, 'none')
    return
  }
  choose(low, high, 'none')
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const value = input.value.trim()
  if (!value) return
  const button = form.querySelector('button')
  button.disabled = true
  try {
    if (await explore(value)) {
      const end = state.days - 1
      choose(Math.max(0, end - 364), end, 'push')
    }
  } finally {
    button.disabled = false
  }
})

fromInput.addEventListener('input', () => {
  const low = Number(fromInput.value)
  if (low > Number(toInput.value)) fromInput.value = toInput.value
  scheduleChoose()
})

toInput.addEventListener('input', () => {
  if (Number(toInput.value) < Number(fromInput.value)) toInput.value = fromInput.value
  scheduleChoose()
})

windowEl.addEventListener('pointerdown', event => {
  if (!state.days) return
  drag = {x: event.clientX, from: state.from, to: state.to,
    span: Math.max(1, state.days - 1), width: strip.getBoundingClientRect().width}
  windowEl.setPointerCapture(event.pointerId)
  event.preventDefault()
})

windowEl.addEventListener('pointermove', event => {
  if (!drag) return
  const shift = Math.round((event.clientX - drag.x) / drag.width * drag.span)
  const length = drag.to - drag.from
  const low = Math.max(0, Math.min(state.days - 1 - length, drag.from + shift))
  fromInput.value = String(low)
  toInput.value = String(low + length)
  scheduleChoose()
})

windowEl.addEventListener('pointerup', event => {
  drag = null
  if (windowEl.hasPointerCapture(event.pointerId)) windowEl.releasePointerCapture(event.pointerId)
})

windowEl.addEventListener('pointercancel', () => {
  drag = null
})

strip.addEventListener('pointerdown', event => {
  if (!state.days) return
  if (windowEl.contains(event.target) || event.target === fromInput || event.target === toInput) return
  const box = strip.getBoundingClientRect()
  const span = Math.max(1, state.days - 1)
  const at = Math.round((event.clientX - box.left) / box.width * span)
  const length = state.to - state.from
  const low = Math.max(0, Math.min(state.days - 1 - length, at - Math.round(length / 2)))
  fromInput.value = String(low)
  toInput.value = String(low + length)
  scheduleChoose()
})

chart.addEventListener('click', event => {
  const bar = event.target.closest('.bar')
  if (bar) choose(Number(bar.dataset.from), Number(bar.dataset.to), 'push')
})

chart.addEventListener('keydown', event => {
  const items = [...chart.children]
  const index = items.indexOf(document.activeElement)
  if (index < 0) return
  let next = null
  if (event.key === 'ArrowLeft') next = Math.max(0, index - 1)
  else if (event.key === 'ArrowRight') next = Math.min(items.length - 1, index + 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = items.length - 1
  if (next !== null) {
    event.preventDefault()
    focusIndex = next
    for (let at = 0; at < items.length; at++) items[at].tabIndex = at === next ? 0 : -1
    items[next].focus()
    readout.textContent = items[next].title
    return
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    items[index].click()
  }
})

chart.addEventListener('pointerover', event => {
  const bar = event.target.closest('.bar')
  if (bar) readout.textContent = bar.title
})

chart.addEventListener('pointerout', event => {
  if (event.target.closest('.bar')) readout.textContent = ''
})

chart.addEventListener('focusin', event => {
  const bar = event.target.closest('.bar')
  if (!bar) return
  readout.textContent = bar.title
  const index = [...chart.children].indexOf(bar)
  if (index >= 0) focusIndex = index
})

chart.addEventListener('focusout', event => {
  if (event.target.closest('.bar')) readout.textContent = ''
})

month.addEventListener('click', () => {
  if (!state.days) return
  const end = state.days - 1
  choose(Math.max(0, end - 29), end, 'push')
})

last.addEventListener('click', () => {
  if (!state.days) return
  const end = state.days - 1
  choose(Math.max(0, end - 364), end, 'push')
})

yearInput.addEventListener('change', () => {
  if (!state.days) return
  if (yearInput.value === 'all') {
    choose(0, state.days - 1, 'push')
    return
  }
  const year = state.years.find(item => String(item.year) === yearInput.value)
  if (year) choose(year.from, year.to, 'push')
})

function dateChange() {
  if (!state.days) return
  const low = ordinal(startInput.value)
  const high = ordinal(endInput.value)
  if (low == null || high == null) return
  choose(low - state.first, high - state.first, 'push')
}

startInput.addEventListener('change', dateChange)
endInput.addEventListener('change', dateChange)

more.addEventListener('click', () => {
  if (!state.days) return
  commitPage += 1
  clearTimeout(commitTimer)
  void loadCommits()
})

addEventListener('popstate', () => {
  const hash = parseHash()
  if (!hash) return
  if (hash.name.toLowerCase() !== state.name.toLowerCase()) {
    void explore(hash.name).then(ok => {
      if (ok) choose(hash.from - state.first, hash.to - state.first, 'none')
    })
    return
  }
  choose(hash.from - state.first, hash.to - state.first, 'none')
})

addEventListener('resize', () => fitYears())
document.fonts.ready.then(() => fitYears())

await boot()
