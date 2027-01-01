// The activity page: one WASM instance, host-owned buffers and DOM writes.
// Blood supplies the calendar cells, colours, totals, labels and search URLs;
// this file fetches, groups repository counts and paints the feed.
const SAMPLE = 'Kevin-Mok'
const NAME_BYTES = 256
const VIEW_BYTES = 262144
const DAY_SLOTS = 8036
const EPOCH = 719163
const PER_PAGE = 100
const MAX_PAGES = 10
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const number = new Intl.NumberFormat('en-US')

const form = document.querySelector('form')
const input = form.querySelector('input')
const status = document.querySelector('#status')
const summary = document.querySelector('#summary')
const yearInput = document.querySelector('#year')
const calendar = document.querySelector('#calendar')
const weekdays = document.querySelector('#weekdays')
const grid = document.querySelector('#grid')
const startInput = document.querySelector('#start')
const endInput = document.querySelector('#end')
const day30 = document.querySelector('#day30')
const day90 = document.querySelector('#day90')
const year1 = document.querySelector('#year1')
const rangeLabel = document.querySelector('#range-label')
const rangeSummary = document.querySelector('#range-summary')
const activity = document.querySelector('#activity')
const activityStatus = document.querySelector('#activity-status')
const note = document.querySelector('#note')

// Embed mode: /beat/?embed reports its own height so the host catalog can size
// the frame to the calendar instead of guessing a fixed box.
if (document.documentElement.dataset.embed) {
  const frame = () => parent.postMessage(
    {type: 'beat-embed-height', height: Math.ceil(document.querySelector('main').getBoundingClientRect().height)}, '*')
  new ResizeObserver(frame).observe(document.querySelector('main'))
  frame()
}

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

const now = new Date()
const pad = value => String(value).padStart(2, '0')
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
writeText(todayPtr, TODAY)

const isoOf = day => new Date((day - EPOCH) * 86400000).toISOString().slice(0, 10)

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

function pretty(iso) {
  const parts = iso.split('-')
  if (parts.length !== 3) return iso
  return `${MONTHS[Number(parts[1]) - 1]} ${Number(parts[2])}, ${parts[0]}`
}

const state = {
  name: SAMPLE, days: 0, first: 0, years: [], year: null, mode: 'rolling',
  from: 0, to: 0, start: '', end: '', calendar: null, feed: null,
}
let feedTimer = 0
let feedAbort = null
let feedRun = 0
let bundle = null
let bundlePromise = null
const pageCache = new Map()
// Repository creation dates, keyed by owner. Missing owners render no count.
const createdCache = new Map()
const CREATED_PAGES = 3

async function loadBundle() {
  if (!bundlePromise) {
    bundlePromise = fetch('./activity.json', {signal: AbortSignal.timeout(5000)})
      .then(response => response.ok ? response.json() : null)
      .then(data => data && data.author && Array.isArray(data.days) ? data : null)
      .catch(() => null)
  }
  bundle = await bundlePromise
  return bundle
}

function bundleFor(name) {
  return bundle && bundle.author.toLowerCase() === name.toLowerCase() ? bundle : null
}

function ownerOf(repo) {
  return repo.slice(0, repo.indexOf('/'))
}

// Count the repositories created inside the selected dates for each owner that
// the commit feed names. Only owners with creation dates are counted, so a
// partial answer still reads as a true statement.
function countCreated(rows, owners, from, to) {
  const counts = new Map()
  for (const row of rows) {
    const owner = ownerOf(row.repo)
    if (!owners.has(owner) || row.iso < from || row.iso > to) continue
    counts.set(owner, (counts.get(owner) || 0) + 1)
  }
  return counts
}

// GitHub lists one owner's public repositories newest first. A 404 means the
// name is not an organization, so ask the user endpoint instead. Failures and
// rate limits cache as null and only drop the count.
async function loadCreated(owner, from) {
  if (createdCache.has(owner)) return createdCache.get(owner)
  for (const kind of ['orgs', 'users']) {
    const rows = []
    for (let page = 1; page <= CREATED_PAGES; page++) {
      const url = `https://api.github.com/${kind}/${encodeURIComponent(owner)}/repos`
        + `?per_page=100&type=public&sort=created&direction=desc&page=${page}`
      let response
      try {
        response = await fetch(url, {credentials: 'omit', signal: AbortSignal.timeout(10000)})
      } catch {
        createdCache.set(owner, null)
        return null
      }
      if (response.status === 404) break
      if (!response.ok) {
        createdCache.set(owner, null)
        return null
      }
      const body = await response.json()
      for (const repo of body) {
        if (repo?.created_at) rows.push({repo: `${repo.owner?.login || owner}/${repo.name}`,
          iso: String(repo.created_at).slice(0, 10)})
      }
      // Older pages cannot add a repository created inside this range.
      const oldest = rows.length ? rows[rows.length - 1].iso : ''
      if (body.length < 100 || (oldest && oldest < from)) break
    }
    if (rows.length || kind === 'users') {
      createdCache.set(owner, rows)
      return rows
    }
  }
  createdCache.set(owner, null)
  return null
}

function createdSuffix(counts) {
  const owners = [...counts.entries()].filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
  if (!owners.length) return []
  const nodes = [' · ']
  owners.forEach(([owner, count], index) => {
    if (index) nodes.push(', ')
    nodes.push(`${number.format(count)} new in `)
    const link = document.createElement('a')
    link.href = `https://github.com/${owner}`
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = owner
    nodes.push(link)
  })
  return nodes
}

function ownersIn(days) {
  const owners = new Set()
  for (const day of days) for (const [repo] of day.repos) owners.add(ownerOf(repo))
  return owners
}

function hex(color) {
  return '#' + (color >>> 0).toString(16).padStart(6, '0')
}

function openName(value) {
  return readView(wasm.timeline_open(namePtr, writeText(namePtr, value), viewPtr))
}

function loadFeed(text, code) {
  const bytes = encoder.encode(text)
  return withBody(bytes, (ptr, length) =>
    readView(wasm.timeline_load(ptr, length, code, todayPtr, daysPtr, viewPtr)))
}

function calendarView(from, to) {
  return readView(wasm.timeline_calendar(daysPtr, state.days, state.first, from, to, viewPtr))
}

function selectedView(from, to) {
  return readView(wasm.timeline_select(daysPtr, state.days, state.first, from, to, viewPtr))
}

function searchUrl(page) {
  return readView(wasm.timeline_search(namePtr, writeText(namePtr, state.name),
    state.first + state.from, state.first + state.to, page, PER_PAGE, viewPtr)).url
}

function pageView(bytes, code, wait) {
  return withBody(bytes, (ptr, length) =>
    readView(wasm.timeline_commits(ptr, length, code, wait, viewPtr)))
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
  const options = [new Option('Last 365 days', 'last')]
  for (const year of loaded.years) options.push(new Option(String(year.year), String(year.year)))
  yearInput.replaceChildren(...options)
}

// Calendar layout: the week grid always fills the card width. A whole year
// stays on one grid while a week column keeps MIN_CELL px; below that the
// weeks split into two stacked grids, each half the year, so phones get
// readable cells instead of one 4 px smear. Cell height tracks the measured
// column width, so cells stay square in either layout.
const MIN_CELL = 10
function fitCalendar() {
  const cal = state.calendar
  if (!cal || !cal.cells.length) return
  const weeks = Math.ceil((cal.offset + cal.cells.length) / 7)
  const narrow = innerWidth <= 580
  const tight = innerWidth <= 380
  const gutter = tight ? 0 : narrow ? 22 : 34
  const columnGap = gutter ? 6 : 0
  const gap = narrow ? 1 : 3
  const style = getComputedStyle(calendar)
  const inner = calendar.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const available = Math.max(52, inner - gutter - columnGap)
  const single = (available - gap * (weeks - 1)) / weeks
  const blocks = weeks > 30 && single < MIN_CELL ? 2 : 1
  const columns = Math.ceil(weeks / blocks)
  const cell = (available - gap * (columns - 1)) / columns
  const spacer = blocks > 1 ? gap * 6 : 0
  const rows = []
  for (let block = 0; block < blocks; block++) {
    rows.push('14px')
    rows.push(`repeat(7, ${cell.toFixed(2)}px)`)
    if (block < blocks - 1) rows.push(spacer + 'px')
  }
  calendar.style.setProperty('--cell', cell.toFixed(2) + 'px')
  calendar.style.setProperty('--gap', gap + 'px')
  grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`
  grid.style.gridTemplateRows = rows.join(' ')
  weekdays.style.gridTemplateRows = rows.join(' ')
  weekdays.style.rowGap = gap + 'px'
  // Weekday labels repeat once per stacked block.
  if (weekdays.children.length !== blocks * 3) {
    const spans = []
    for (let block = 0; block < blocks; block++) {
      for (const text of ['MON', 'WED', 'FRI']) {
        const span = document.createElement('span')
        span.textContent = text
        spans.push(span)
      }
    }
    weekdays.replaceChildren(...spans)
  }
  for (let block = 0; block < blocks; block++) {
    for (let line = 0; line < 3; line++) {
      weekdays.children[block * 3 + line].style.gridRow = String(block * 9 + 3 + line * 2)
    }
  }
  for (const node of grid.querySelectorAll('.cell')) {
    const week = Number(node.dataset.week)
    const block = Math.floor(week / columns)
    node.style.gridColumn = String(week % columns + 1)
    node.style.gridRow = String(block * 9 + Number(node.dataset.day) + 2)
  }
  const needed = Math.ceil(34 / cell)
  const lastByBlock = new Map()
  for (const label of grid.querySelectorAll('.month')) {
    const column = Number(label.dataset.column)
    const block = Math.min(blocks - 1, Math.floor(column / columns))
    const relative = column - block * columns
    const last = lastByBlock.get(block) ?? -99
    label.hidden = relative - last < needed
    label.style.gridColumn = String(relative + 1)
    label.style.gridRow = String(block * 9 + 1)
    if (!label.hidden) lastByBlock.set(block, relative)
  }
}

// The calendar shows the last 365 loaded days by default, or one calendar year
// when the year picker asks for it. The rolling window can span two years.
function calendarRange() {
  if (state.mode === 'year') {
    const year = state.years.find(item => item.year === state.year)
    return year ? {from: year.from, to: year.to} : null
  }
  if (!state.days) return null
  return {from: Math.max(0, state.days - 365), to: state.days - 1}
}

function buildCalendar() {
  const range = calendarRange()
  if (!range) return
  const cal = calendarView(range.from, range.to)
  state.calendar = cal
  const who = state.name ? `@${state.name} · ` : ''
  const span = state.mode === 'year' ? `in ${cal.year}` : 'in the last 365 days'
  summary.textContent = cal.message ? cal.message
    : `${who}${number.format(cal.total)} contributions ${span} · ${number.format(cal.active)} active days`
      + (cal.peak > 0 ? ` · busiest ${cal.best} with ${number.format(cal.peak)}` : '')
  grid.replaceChildren()
  const labels = []
  for (const month of cal.months) {
    const label = document.createElement('button')
    label.type = 'button'
    label.className = 'month'
    label.dataset.column = String(month.column)
    label.dataset.from = String(range.from + month.from)
    label.dataset.to = String(range.from + month.to)
    label.textContent = month.label
    label.title = `Select ${month.label} ${month.year}`
    label.setAttribute('aria-label', `Select ${month.label} ${month.year}`)
    label.style.background = 'none'
    label.style.border = '0'
    label.style.color = '#aaa6a3'
    label.style.font = 'inherit'
    label.style.fontSize = '10px'
    label.style.letterSpacing = '.03em'
    label.style.lineHeight = '1'
    label.style.minWidth = '0'
    label.style.minHeight = '0'
    label.style.height = '14px'
    label.style.alignSelf = 'start'
    label.style.padding = '0'
    label.style.whiteSpace = 'nowrap'
    label.style.justifySelf = 'start'
    label.style.cursor = 'pointer'
    labels.push(label)
  }
  grid.append(...labels)
  const nodes = []
  for (let index = 0; index < cal.cells.length; index++) {
    const item = cal.cells[index]
    const cell = document.createElement('button')
    cell.type = 'button'
    cell.className = 'cell'
    cell.dataset.iso = item.iso
    cell.dataset.zero = item.count === 0 ? '1' : '0'
    cell.dataset.today = item.iso === TODAY ? '1' : '0'
    cell.style.background = hex(item.color)
    cell.title = item.label
    cell.setAttribute('aria-label', item.label)
    cell.tabIndex = -1
    const at = cal.offset + index
    cell.dataset.week = String(Math.floor(at / 7))
    cell.dataset.day = String(at % 7)
    nodes.push(cell)
  }
  if (nodes.length) nodes[0].tabIndex = 0
  grid.append(...nodes)
  fitCalendar()
  // Phones keep the latest weeks in view, as GitHub's mobile calendar does.
  if (calendar.scrollWidth > calendar.clientWidth) calendar.scrollLeft = calendar.scrollWidth
}

function paintSelection() {
  const low = state.start
  const high = state.end
  rangeLabel.textContent = low && high ? `Public commits · ${pretty(low)} to ${pretty(high)}` : ''
  for (const cell of grid.querySelectorAll('.cell')) {
    const iso = cell.dataset.iso
    cell.classList.toggle('selected', Boolean(low) && iso >= low && iso <= high)
  }
}

function syncHash(mode) {
  if (!state.start) return
  const hash = `#${state.name}/${state.start}/${state.end}`
  if (location.hash === hash) return
  if (mode === 'push') history.pushState(null, '', location.pathname + location.search + hash)
  else history.replaceState(null, '', location.pathname + location.search + hash)
}

function choose(from, to, mode = 'replace') {
  if (!state.days) return
  const end = state.days - 1
  let low = Math.max(0, Math.min(end, Math.min(from, to)))
  let high = Math.max(0, Math.min(end, Math.max(from, to)))
  state.from = low
  state.to = high
  const selected = selectedView(low, high)
  state.start = selected.start
  state.end = selected.end
  startInput.value = state.start
  endInput.value = state.end
  paintSelection()
  if (mode !== 'none') syncHash(mode)
  if (state.mode === 'year' && state.year !== undefined) {
    const picked = Number(state.start.slice(0, 4))
    if (picked !== state.year && state.years.some(item => item.year === picked)) {
      state.year = picked
      yearInput.value = String(picked)
      buildCalendar()
      paintSelection()
    }
  } else if (state.mode === 'rolling' && state.start) {
    // A typed or linked range outside the rolling window switches the calendar
    // to that calendar year; dates inside the window keep the rolling grid.
    const range = calendarRange()
    const low = isoOf(state.first + range.from).slice(0, 4)
    const high = isoOf(state.first + range.to).slice(0, 4)
    const picked = Number(state.start.slice(0, 4))
    if (picked !== Number(low) && picked !== Number(high)
        && state.years.some(item => item.year === picked)) {
      state.mode = 'year'
      state.year = picked
      yearInput.value = String(picked)
      buildCalendar()
      paintSelection()
    }
  }
  scheduleFeed()
}

function scheduleFeed() {
  clearTimeout(feedTimer)
  const local = bundleFor(state.name)
  if (local) {
    feedAbort?.abort()
    feedRun++
    paintBundle(local)
    return
  }
  rangeSummary.textContent = 'Loading public commits…'
  feedTimer = setTimeout(() => void loadFeedPage(), 500)
}

function resetWait(header) {
  const seconds = Number(header)
  if (!Number.isFinite(seconds) || seconds <= 0) return 1
  return Math.max(1, Math.ceil(seconds - Date.now() / 1000))
}

async function loadFeedPage() {
  feedAbort?.abort()
  const controller = new AbortController()
  feedAbort = controller
  const run = ++feedRun
  let total = 0
  let message = ''
  const collected = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    if (!state.days) return
    const url = searchUrl(page)
    if (!url) return
    let view = pageCache.get(url)
    if (!view) {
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
        // Status zero is a transport failure or a timeout; Blood words it.
      }
      if (controller.signal.aborted || run !== feedRun) return
      view = pageView(body, code, wait)
      if (code === 200 && !view.message) pageCache.set(url, view)
    }
    if (view.message) {
      message = view.message
      break
    }
    total = view.total
    collected.push(...view.items)
    if (!view.items.length || collected.length >= total || collected.length >= MAX_PAGES * PER_PAGE) break
  }
  if (controller.signal.aborted || run !== feedRun) return
  state.feed = {days: groupedRepos(collected), total, message, source: 'api'}
  renderFeed()
}

function groupedRepos(items) {
  const days = []
  const byDay = new Map()
  for (const item of items) {
    let group = byDay.get(item.day)
    if (!group) {
      group = {day: item.day, commits: 0, repos: new Map()}
      byDay.set(item.day, group)
      days.push(group)
    }
    group.commits += 1
    group.repos.set(item.repo, (group.repos.get(item.repo) || 0) + 1)
  }
  return days.map(group => ({
    day: group.day,
    commits: group.commits,
    repos: [...group.repos.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)),
  }))
}

// The saved snapshot carries already grouped days, so this path paints without
// any request to GitHub commit search.
function paintBundle(local) {
  const days = local.days
    .filter(day => day.iso >= state.start && day.iso <= state.end)
    .map(day => ({day: day.day, commits: day.commits,
      repos: day.repos.map(item => [item.repo, item.count])}))
  const total = days.reduce((sum, day) => sum + day.commits, 0)
  state.feed = {days, total, message: '', source: 'bundle', generated: local.generated,
    created: Array.isArray(local.created) ? local.created : []}
  renderFeed()
}

// Paint the range sentence, then add the created-repository count. The bundle
// answers from its snapshot; a live feed asks GitHub once per owner and repaints
// when the dates arrive, leaving the sentence alone when they cannot be read.
function paintRangeSummary(feed) {
  rangeSummary.textContent = feed.base
  const owners = ownersIn(feed.days)
  const from = state.start
  const to = state.end
  if (feed.source === 'bundle') {
    rangeSummary.append(...createdSuffix(countCreated(feed.created, owners, from, to)))
    return
  }
  if (feed.source !== 'api' || state.feed !== feed) return
  void hydrateCreated(feed, owners, from, to)
}

async function hydrateCreated(feed, owners, from, to) {
  const results = await Promise.allSettled(
    [...owners].map(owner => loadCreated(owner, from)))
  const rows = results.flatMap(result => result.value || [])
  if (!rows.length || state.feed !== feed || state.start !== from || state.end !== to) return
  rangeSummary.textContent = feed.base
  rangeSummary.append(...createdSuffix(countCreated(rows, owners, from, to)))
}

function renderFeed() {
  const feed = state.feed
  if (!feed) return
  activityStatus.textContent = feed.message
  if (!feed.days.length) {
    activity.replaceChildren()
    rangeSummary.textContent = feed.message ? '' : 'No public commits in this period'
    note.textContent = ''
    return
  }
  const repositories = new Set(feed.days.flatMap(day => day.repos.map(([repo]) => repo))).size
  const shown = feed.days.reduce((sum, day) => sum + day.commits, 0)
  feed.base = `${number.format(feed.total)} public commits`
    + (repositories ? ` in ${number.format(repositories)} repositories` : '')
  paintRangeSummary(feed)
  const nodes = []
  const fills = []
  for (const day of feed.days) {
    const section = document.createElement('div')
    section.className = 'day'
    const heading = document.createElement('h3')
    const label = document.createElement('span')
    label.textContent = day.day
    heading.append(label)
    section.append(heading)
    const group = document.createElement('div')
    group.className = 'group'
    const dot = document.createElement('span')
    dot.className = 'dot'
    dot.textContent = '⌁'
    const body = document.createElement('div')
    body.className = 'body'
    const line = document.createElement('p')
    line.className = 'summary'
    line.append('Created ')
    const commits = document.createElement('b')
    commits.textContent = `${number.format(day.commits)} ${day.commits === 1 ? 'commit' : 'commits'}`
    line.append(commits, ` in ${number.format(day.repos.length)} ${day.repos.length === 1 ? 'repository' : 'repositories'}`)
    body.append(line)
    const list = document.createElement('ul')
    list.className = 'repos'
    const peak = day.repos[0][1]
    for (const [repo, count] of day.repos) {
      const row = document.createElement('li')
      row.className = 'repo'
      const name = document.createElement('div')
      const link = document.createElement('a')
      link.className = 'name'
      link.href = 'https://github.com/' + repo
      link.target = '_blank'
      link.rel = 'noopener'
      link.textContent = repo
      const kind = document.createElement('span')
      kind.className = 'kind'
      kind.textContent = `${count} ${count === 1 ? 'commit' : 'commits'}`
      name.append(link, kind)
      const bar = document.createElement('span')
      bar.className = 'bar'
      const fill = document.createElement('span')
      fill.dataset.width = Math.max(4, Math.round(count / peak * 100)) + '%'
      fill.style.width = '0%'
      fills.push(fill)
      bar.append(fill)
      row.append(name, bar)
      list.append(row)
    }
    body.append(list)
    group.append(dot, body)
    section.append(group)
    nodes.push(section)
  }
  activity.replaceChildren(...nodes)
  requestAnimationFrame(() => {
    for (const fill of fills) fill.style.width = fill.dataset.width
  })
  if (feed.source === 'bundle') {
    const date = String(feed.generated || '').slice(0, 10)
    note.textContent = `Read from the saved public commit snapshot${date ? ` of ${date}` : ''}. No commit search request is sent.`
  } else {
    note.textContent = feed.total > shown
      ? `Showing the first ${number.format(shown)} of ${number.format(feed.total)} public commits. Narrow the dates for the rest; GitHub caps search at 1,000 results and about 10 requests a minute.`
      : 'Public commits come from GitHub commit search, which covers the default branches of public repositories.'
  }
}

function setYear(year) {
  state.mode = 'year'
  state.year = year
  yearInput.value = String(year)
  buildCalendar()
  const item = state.years.find(entry => entry.year === year)
  if (!item) return
  const high = item.to
  const low = Math.max(item.from, high - 29)
  choose(low, high, 'push')
}

function setRolling(push) {
  if (!state.days) return
  state.mode = 'rolling'
  yearInput.value = 'last'
  buildCalendar()
  choose(Math.max(0, state.days - 30), state.days - 1, push ? 'push' : 'replace')
}

function parseHash() {
  const raw = location.hash.slice(1)
  if (!raw) return null
  const parts = raw.split('/')
  // A bare #username opens that account's rolling calendar.
  if (parts.length === 1) return {name: parts[0], from: null, to: null}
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
    // Status zero is a transport failure or a timeout; Blood words the message.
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

// The first calendar is the rolling 365-day window unless a linked range sits
// outside it; then that calendar year paints.
function openCalendar(hash, push) {
  const rolling = {from: Math.max(0, state.days - 365), to: state.days - 1}
  if (hash) {
    const low = hash.from - state.first
    const high = hash.to - state.first
    if (high >= 0 && low <= state.days - 1) {
      const year = Number(isoOf(hash.from).slice(0, 4))
      const inWindow = high >= rolling.from && low <= rolling.to
      if (inWindow || !state.years.some(item => item.year === year)) {
        state.mode = 'rolling'
        yearInput.value = 'last'
      } else {
        state.mode = 'year'
        state.year = year
        yearInput.value = String(year)
      }
      buildCalendar()
      choose(low, high, push)
      return
    }
  }
  state.mode = 'rolling'
  yearInput.value = 'last'
  buildCalendar()
  choose(Math.max(0, state.days - 30), state.days - 1, push)
}

async function startSample(hash) {
  try {
    const loaded = loadFeed(await fetchText('./timeline.json'), 200)
    if (loaded.message) throw Error(loaded.message)
    applyLoaded(loaded, SAMPLE)
  } catch {
    status.textContent = 'Could not load the example activity. Reload the page.'
    return
  }
  openCalendar(hash, 'none')
}

async function boot() {
  await loadBundle()
  const hash = parseHash()
  if (!hash || hash.name.toLowerCase() === SAMPLE.toLowerCase()) {
    await startSample(hash)
    return
  }
  if (!await explore(hash.name)) {
    await startSample(null)
    return
  }
  openCalendar(hash, 'none')
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const value = input.value.trim()
  if (!value) return
  const button = form.querySelector('button')
  button.disabled = true
  try {
    if (await explore(value)) openCalendar(null, 'push')
  } finally {
    button.disabled = false
  }
})

yearInput.addEventListener('change', () => {
  if (yearInput.value === 'last') setRolling(true)
  else setYear(Number(yearInput.value))
})

day30.addEventListener('click', () => choose(Math.max(0, state.to - 29), state.to, 'push'))
day90.addEventListener('click', () => choose(Math.max(0, state.to - 89), state.to, 'push'))
year1.addEventListener('click', () => {
  const range = calendarRange()
  if (range) choose(range.from, range.to, 'push')
})

function dateChange() {
  const low = ordinal(startInput.value)
  const high = ordinal(endInput.value)
  if (low == null || high == null) return
  choose(low - state.first, high - state.first, 'push')
}

startInput.addEventListener('change', dateChange)
endInput.addEventListener('change', dateChange)

// Typing a date updates the snapshot feed on the next frame, matching the
// seamless click and month transitions.
let dateFrame = 0
function liveDates() {
  if (dateFrame) cancelAnimationFrame(dateFrame)
  dateFrame = requestAnimationFrame(() => {
    dateFrame = 0
    dateChange()
  })
}
startInput.addEventListener('input', liveDates)
endInput.addEventListener('input', liveDates)

grid.addEventListener('click', event => {
  const label = event.target.closest('.month')
  if (label) {
    choose(Number(label.dataset.from), Number(label.dataset.to), 'push')
    return
  }
  const cell = event.target.closest('.cell')
  if (!cell) return
  const day = ordinal(cell.dataset.iso)
  if (day == null) return
  choose(day - state.first, day - state.first, 'push')
})

function moveFocus(to) {
  const cells = [...grid.querySelectorAll('.cell')]
  const index = cells.indexOf(document.activeElement)
  if (index < 0) return
  const at = Math.max(0, Math.min(cells.length - 1, index + to))
  for (let i = 0; i < cells.length; i++) cells[i].tabIndex = i === at ? 0 : -1
  cells[at].focus()
}

grid.addEventListener('keydown', event => {
  const moves = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -370, End: 370}
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    document.activeElement.closest('.cell')?.click()
    return
  }
  if (!(event.key in moves)) return
  event.preventDefault()
  moveFocus(moves[event.key])
})

addEventListener('popstate', () => {
  const hash = parseHash()
  if (!hash) return
  if (hash.name.toLowerCase() !== state.name.toLowerCase()) {
    void explore(hash.name).then(ok => { if (ok) openCalendar(hash, 'none') })
    return
  }
  choose(hash.from - state.first, hash.to - state.first, 'none')
})

addEventListener('resize', () => fitCalendar())
document.fonts.ready.then(() => fitCalendar())

await boot()
