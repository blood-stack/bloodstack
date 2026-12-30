// One implementation behind /blink/ and the inline #blink demo.
// Fill a root element with the form, platform tabs, preview card and source audit,
// then load the default Bullet preview automatically.
const element = (tag, text) => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function webURL(value, base) {
  const url = new URL(value, base)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new Error('Enter a public HTTP or HTTPS URL.')
  return url
}

async function readPage(url, signal) {
  if (url.origin !== location.origin) {
    const response = await fetch('/api/blink?url=' + encodeURIComponent(url.href), { signal })
    if (!response.ok) throw new Error('Could not read this page.')
    return response.json()
  }
  const response = await fetch(url, { signal })
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
    throw new Error('Expected an HTML page.')
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
  const tags = {}
  for (const tag of doc.querySelectorAll('meta[content]')) {
    const key = tag.getAttribute('property') || tag.name
    tags[key.toLowerCase()] ||= tag.content
  }
  return { url: response.url, title: doc.title, tags }
}

function markup(root) {
  const serial = markup.count = (markup.count || 0) + 1
  const prefix = root.id || 'blink-viewer-' + serial
  const form = document.createElement('form')
  form.className = 'bv-form'
  const input = document.createElement('input')
  input.type = 'text'
  input.inputMode = 'url'
  input.setAttribute('aria-label', 'URL to preview')
  input.placeholder = 'Enter your URL to preview'
  input.autocomplete = 'url'
  input.setAttribute('autocapitalize', 'none')
  input.spellcheck = false
  input.maxLength = 4096
  const submit = element('button', 'Preview')
  form.append(input, submit)

  const meta = element('p', '')
  meta.className = 'bv-meta'
  const example = element('span', 'Example')
  example.className = 'bv-example'
  const target = element('a', 'bloodstack.dev/bullet/ ↗')
  target.className = 'bv-target'
  target.href = '/bullet/'
  meta.append(example, ' ', target)

  const tabs = element('nav', '')
  tabs.className = 'bv-tabs'
  tabs.setAttribute('role', 'tablist')
  tabs.setAttribute('aria-label', 'Platform')
  for (const name of ['Facebook', 'X', 'LinkedIn', 'Slack', 'Google']) {
    const tab = element('button', name)
    tab.type = 'button'
    tab.className = 'bv-tab'
    tab.setAttribute('role', 'tab')
    tab.setAttribute('aria-controls', 'card')
    tab.setAttribute('aria-selected', name === 'Slack')
    tabs.append(tab)
  }

  const stage = element('section', '')
  stage.className = 'bv-stage'
  const head = element('div', 'LINK PREVIEW ')
  head.className = 'bv-head'
  const image = element('a', 'View image ↗')
  image.className = 'bv-image'
  image.hidden = true
  head.append(image)
  const card = element('div', 'Loading Bullet…')
  card.className = 'bv-card'
  card.id = prefix + '-card'
  card.setAttribute('role', 'tabpanel')
  card.setAttribute('aria-live', 'polite')
  for (const tab of [...tabs.children]) tab.setAttribute('aria-controls', card.id)
  stage.append(head, card)

  const audit = element('details', '')
  audit.className = 'bv-audit'
  audit.append(element('summary', 'Metadata sources'), element('ul', ''))

  root.replaceChildren(form, meta, tabs, stage, audit)
  return { form, input, example, target, tabs: [...tabs.children], image, card, sources: audit.querySelector('ul') }
}

export function mount(root) {
  const ui = markup(root)
  const { form, input, example, target, tabs, image, card, sources } = ui
  let page
  let pending

  async function load() {
    pending?.abort()
    pending = new AbortController()
    const { signal } = pending
    page = null
    example.hidden = target.hidden = image.hidden = true
    sources.replaceChildren()
    card.textContent = 'Loading preview…'
    try {
      const value = input.value.trim()
      if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) throw new Error('Expected HTTP or HTTPS')
      const url = value ? webURL(/^https?:\/\//i.test(value) ? value : 'https://' + value)
        : new URL('/bullet/', location.origin)
      const result = await readPage(url, signal)
      if (signal.aborted) return
      const destination = webURL(result.url)
      target.href = destination
      target.textContent = destination.host + destination.pathname + destination.search + ' ↗'
      example.hidden = Boolean(value)
      target.hidden = false
      page = result
      select(tabs.find(tab => tab.getAttribute('aria-selected') === 'true'))
    } catch {
      if (!signal.aborted) card.textContent = 'Could not load preview. Check the public URL and try again.'
    }
  }

  function select(tab) {
    for (const item of tabs) {
      item.setAttribute('aria-selected', item === tab)
      item.tabIndex = item === tab ? 0 : -1
    }
    const platform = tab.textContent.toLowerCase()
    card.className = 'bv-card ' + platform
    card.setAttribute('aria-label', tab.textContent)
    sources.replaceChildren()
    if (!page) return
    const meta = key => page.tags[key]
    function field(label, ...keys) {
      const key = keys.find(k => k === 'title' || meta(k))
      sources.append(element('li', label + ' from ' + (key || 'missing tag')))
      return key === 'title' ? page.title : meta(key)
    }
    const title = platform === 'google' ? field('Title', 'title') : field('Title', 'og:title', 'title')
    const description = field('Description', 'og:description', 'description')
    const src = platform === 'x' ? field('Image', 'twitter:image', 'og:image') : field('Image', 'og:image')
    const url = webURL(page.url)
    sources.append(element('li', 'Destination from page URL'))
    const link = document.createElement('a')
    link.href = url
    // External destinations open beside the page; the example stays on this site.
    const offsite = url.origin !== location.origin
    link.target = offsite ? '_blank' : '_self'
    link.rel = offsite ? 'noopener' : ''
    const copy = element('div', '')
    copy.className = 'bv-copy'
    copy.append(element('small', platform === 'google' ? url.host + url.pathname : url.host),
      element('strong', title || url.host), element('p', description || ''))
    let artwork
    if (src) {
      try { artwork = webURL(src, url) } catch { /* Ignore malformed image tags. */ }
    }
    image.hidden = !artwork
    if (artwork) {
      const img = new Image()
      img.alt = meta('og:image:alt') || title || url.host
      img.referrerPolicy = 'no-referrer'
      img.src = artwork
      image.href = img.src
      const offsite = artwork.origin !== location.origin
      image.target = offsite ? '_blank' : '_self'
      image.rel = offsite ? 'noopener' : ''
      link.append(img)
    }
    link.append(copy)
    card.replaceChildren(link)
  }

  tabs.forEach((tab, i) => {
    tab.onclick = () => select(tab)
    tab.onkeydown = event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      const next = tabs[(i + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length]
      next.focus()
      select(next)
    }
  })
  form.onsubmit = event => {
    event.preventDefault()
    load()
  }
  load()
  return { load, select }
}
