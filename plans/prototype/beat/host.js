import {connect} from './bridge.js'

const form = document.querySelector('form')
const input = form.querySelector('input')
const button = form.querySelector('button')
const status = document.querySelector('[role=status]')
const preview = document.querySelector('#poster')
const download = document.querySelector('#download')

function display(view) {
  button.disabled = input.disabled = view.busy
  status.textContent = view.message
  if (!view.file) download.removeAttribute('href')
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (button.disabled) return
  button.disabled = input.disabled = true
  try {
    const module = await WebAssembly.compileStreaming(fetch('./beat.wasm'))
    const app = await connect(module, input.value)
    display(app.initial)
    if (!app.initial.url) return
    const font = await fetch('./hack.png').then(response => response.bytes())
    let code = 0, body = new Uint8Array()
    try {
      const response = await fetch(app.initial.url, {signal: AbortSignal.timeout(15000), credentials: 'omit'})
      body = await response.bytes()
      code = response.status
    } catch { /* Blood handles transport failures as status zero. */ }
    const {view, bytes} = app.receive(code, body, font)
    display(view)
    if (view.file) {
      URL.revokeObjectURL(preview.src)
      preview.src = download.href = URL.createObjectURL(new Blob([bytes], {type:'image/png'}))
      preview.alt = view.alt
      download.download = view.file
    }
  } catch {
    status.textContent = 'Could not load Beat. Reload the page and try again.'
    button.disabled = input.disabled = false
    download.removeAttribute('href')
  }
})
