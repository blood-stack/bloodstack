import {connect} from './bridge.js'

const form = document.querySelector('form')
const input = form.querySelector('input')
const button = form.querySelector('button')
const status = document.querySelector('[role=status]')
const name = new URLSearchParams(location.search).get('u')
if (name) input.value = name
const preview = document.querySelector('#poster')
const download = document.querySelector('#download')
const startInput = document.querySelector('#start')
const endInput = document.querySelector('#end')
const presets = [document.querySelector('#day30'), document.querySelector('#day90'), document.querySelector('#year1')]

const video = document.querySelector('.stage video')
const play = document.querySelector('#play')
const movie = document.querySelector('#movie')
const prompt = document.querySelector('textarea')
const copy = document.querySelector('#copy')
const feedback = document.querySelector('output')
let template = ''
let handle = 'YOUR-USERNAME'

// The first preview is the saved Kevin-Mok sample rendered over the last 365
// days, so its dates lead the form and roll forward with today.
const iso = date => date.toISOString().slice(0, 10)
const sampleEnd = new Date()
const sampleStart = new Date(sampleEnd)
sampleStart.setUTCDate(sampleStart.getUTCDate() - 364)
const sample = {start: iso(sampleStart), end: iso(sampleEnd)}
const SAMPLE_HANDLE = 'Kevin-Mok'
startInput.value = sample.start
endInput.value = sample.end
const today = iso(new Date())
endInput.max = today
startInput.max = today

function preset(days) {
  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - (days - 1))
  startInput.value = iso(start)
  endInput.value = iso(end)
}

presets[0].onclick = () => preset(30)
presets[1].onclick = () => preset(90)
presets[2].onclick = () => preset(365)

function personalize() {
  prompt.value = template.replaceAll('YOUR-USERNAME', handle)
  feedback.textContent = ''
}

fetch('./beat-film.md').then(response => {
  if (!response.ok) throw Error()
  return response.text()
}).then(text => {
  template = text
  personalize()
  copy.disabled = false
}).catch(() => { feedback.textContent = 'Prompt unavailable. Reload to retry.' })

copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(prompt.value)
    feedback.textContent = 'Copied'
  } catch {
    prompt.focus()
    prompt.select()
    feedback.textContent = 'Copy the selected text manually.'
  }
}

let worker

function autoplay() {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {})
}
play.onclick = () => video.paused ? video.play() : video.pause()
video.onplay = () => { play.textContent = 'Pause' }
video.onpause = () => { play.textContent = 'Play' }
autoplay()

const highlight = document.querySelector('#highlight')
const observer = new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio < 0.5) return
  observer.disconnect()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) highlight.play().catch(() => {})
}, {threshold: 0.5})
observer.observe(highlight)

function resetVideo() {
  worker?.terminate()
  video.pause()
  URL.revokeObjectURL(movie.href)
  movie.removeAttribute('href')
  video.removeAttribute('src')
  video.load()
  play.disabled = true
  movie.textContent = 'Download MP4'
}

function animate(bytes) {
  const unavailable = () => {
    worker?.terminate()
    movie.textContent = 'MP4 unavailable'
    status.textContent = 'Video needs Chrome with H.264 encoding over HTTPS or localhost. PNG is ready.'
  }
  if (!window.VideoEncoder) return unavailable()
  movie.textContent = 'Rendering…'
  worker = new Worker('./encode.js',{type:'module'})
  worker.onerror = unavailable
  worker.onmessage = ({data}) => {
    if (data.progress) {
      movie.textContent = 'Rendering ' + Math.round(data.progress*100) + '%'
      return
    }
    if (!data.mp4) return unavailable()
    worker.terminate()
    movie.download = download.download.replace(/\.png$/,'.mp4')
    video.src = movie.href = URL.createObjectURL(new Blob([data.mp4],{type:'video/mp4'}))
    movie.textContent = 'Download MP4'
    play.disabled = false
    autoplay()
  }
  worker.postMessage(bytes.slice())
}

function display(view) {
  button.disabled = input.disabled = startInput.disabled = endInput.disabled = view.busy
  for (const element of presets) element.disabled = view.busy
  status.textContent = view.message
  if (!view.file) download.removeAttribute('href')
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (button.disabled) return
  resetVideo()
  handle = 'YOUR-USERNAME'
  if (template) personalize()
  button.disabled = input.disabled = startInput.disabled = endInput.disabled = true
  for (const element of presets) element.disabled = true
  if (!startInput.value || !endInput.value) {
    status.textContent = 'Enter a start and end date.'
    button.disabled = input.disabled = false
    return
  }
  if (startInput.value > endInput.value) {
    status.textContent = 'Start date must be on or before the end date.'
    button.disabled = input.disabled = false
    return
  }
  try {
    const module = await WebAssembly.compileStreaming(fetch('./beat.wasm'))
    const app = await connect(module, input.value, startInput.value, endInput.value)
    display(app.initial)
    if (!app.initial.url) return
    const font = await fetch('./hack.png').then(response => response.bytes())
    let code = 0, body = new Uint8Array()
    // The bundled Kevin-Mok contribution feed is the saved sample, so a
    // selected range never waits on the network for that account.
    const asked = input.value.trim().replace(/^@/, '')
    const source = asked.toLowerCase() === SAMPLE_HANDLE.toLowerCase() ? './timeline.json' : app.initial.url
    try {
      const response = await fetch(source, {signal: AbortSignal.timeout(15000), credentials: 'omit'})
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
      handle = view.file.slice('beat-'.length, -'.png'.length)
      if (template) personalize()
      animate(bytes)
    }
  } catch {
    status.textContent = 'Could not load Beat. Reload the page and try again.'
    button.disabled = input.disabled = startInput.disabled = endInput.disabled = false
    for (const element of presets) element.disabled = false
    download.removeAttribute('href')
  }
})
