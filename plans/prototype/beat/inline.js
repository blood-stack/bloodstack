// Mount Beat's real calendar inside the catalog's #beat section.
// /beat/?embed hides the page frame and reports its own height; this module owns
// the username field, so the heatmap reads the same WASM and snapshot as /beat/.
const SAMPLE = 'Kevin-Mok'
const MAX_HEIGHT = 720

// GitHub logins are alphanumeric with inner hyphens, up to 39 characters.
export function openName(value) {
  const name = value.trim().replace(/^@/, '')
  return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(name) && name.length <= 39 ? name : ''
}

function frameURL(name) {
  const url = new URL('/beat/', location.origin)
  url.searchParams.set('embed', '1')
  url.hash = name
  return url.href
}

const element = (tag, text) => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function markup(root) {
  const form = document.createElement('form')
  form.className = 'beat-form'
  const input = document.createElement('input')
  input.type = 'text'
  input.setAttribute('aria-label', 'GitHub username')
  input.placeholder = '@GitHub username'
  input.autocomplete = 'off'
  input.setAttribute('autocapitalize', 'none')
  input.spellcheck = false
  input.maxLength = 40
  form.append(input, element('button', 'Show heatmap'))

  const meta = element('p', '')
  meta.className = 'beat-meta'
  const account = element('b', '')
  const link = element('a', 'Open the full feed ↗')
  link.href = '/beat/'
  meta.append('Reading ', account, ' · ', link)

  const frame = document.createElement('iframe')
  frame.className = 'beat-frame'
  frame.title = 'Beat contribution heatmap'
  frame.loading = 'eager'

  root.replaceChildren(form, meta, frame)
  return { form, input, account, frame }
}

export function mount(root) {
  const { form, input, account, frame } = markup(root)
  let started = false

  function show(name) {
    started = true
    frame.src = frameURL(name)
    frame.title = 'Beat contribution heatmap for @' + name
    account.textContent = '@' + name
  }

  form.onsubmit = event => {
    event.preventDefault()
    const name = openName(input.value)
    if (!name) {
      input.setAttribute('aria-invalid', 'true')
      return
    }
    input.removeAttribute('aria-invalid')
    input.value = ''
    show(name)
  }

  // One 663 KB WASM compile belongs after the section is in reach, not in the
  // hero's first paint.
  const load = () => {
    if (!started) show(SAMPLE)
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      load()
    }, { rootMargin: '400px' })
    observer.observe(root)
  } else {
    load()
  }

  // The embedded page reports its own height so the frame never scrolls.
  window.addEventListener('message', event => {
    const height = event.data?.height
    if (event.data?.type !== 'beat-embed-height' || event.source !== frame.contentWindow) return
    if (!Number.isFinite(height) || height <= 0) return
    frame.style.height = Math.min(MAX_HEIGHT, Math.ceil(height)) + 'px'
  })

  return { show }
}

for (const root of document.querySelectorAll('#beat [data-beat]')) mount(root)
