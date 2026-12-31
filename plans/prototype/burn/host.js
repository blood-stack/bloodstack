import { EV, A11Y_ACT, ROLE, A11Y_FLAG, CTRL_OVERLAY, EDIT_OP, STRIDE } from './abi.js'
import { bindEditor } from './editor.js'
import { openWindow, compileSurfaceModule } from './window.js'
import { load, renderer } from './render.js'

// Browsers wrap `setTimeout` delays past signed 32-bit int max to 1 ms.
export const MAX_TIMEOUT_MS = 2_147_483_647

export function clampTimeoutMs(delayMs) {
  if (typeof delayMs !== 'number' || Number.isNaN(delayMs) || delayMs <= 0) return 0
  if (!Number.isFinite(delayMs) || delayMs >= MAX_TIMEOUT_MS) return MAX_TIMEOUT_MS
  return Math.ceil(delayMs)
}

function applyOverlayBoxStyle(el) {
  el.style.position = 'absolute'
  el.style.inset = '0'
  el.style.width = '100%'
  el.style.height = '100%'
  el.style.pointerEvents = 'none'
}

// Mounts `#overlay`, `#overlay-labels`, and `#access-overlay` directly after `#access` so
// opaque overlays paint above base HTML inputs while overlay-owned controls stay visible
// above `#overlay-labels` and `pointer-events: none` keeps uncovered controls interactive.
export function ensureOverlayCanvases(surface, access) {
  const createdIds = []
  const scoped = surface.id !== 'surface'
  const placeAfter = (id, tag, ariaHidden, after) => {
    let c = scoped ? surface.querySelector(`[data-blood-layer="${id}"]`) : document.getElementById(id)
    if (!c) {
      c = document.createElement(tag)
      if (scoped) {
        c.dataset.bloodLayer = id
        if (id === 'access-overlay') c.dataset.bloodAccessOverlay = ''
      } else {
        c.id = id
        createdIds.push(id)
      }
    }
    if (ariaHidden) c.setAttribute('aria-hidden', 'true')
    applyOverlayBoxStyle(c)
    const next = after?.parentNode === surface ? after.nextSibling : null
    if (next !== c) {
      if (next) surface.insertBefore(c, next)
      else if (c.parentNode !== surface || c.nextSibling !== null) surface.appendChild(c)
    }
    return c
  }
  const overlayBack = placeAfter('overlay', 'canvas', true, access)
  const overlayLabels = placeAfter('overlay-labels', 'canvas', true, overlayBack)
  const accessOverlay = placeAfter('access-overlay', 'div', false, overlayLabels)
  return { overlayBack, overlayLabels, accessOverlay, createdIds }
}

const HOST_STYLE_ID = 'blood-ui-host-style'
const HOST_STYLE_CSS = `@layer blood-ui-host {
  :is(#surface, [data-blood-surface]) { position: relative; width: 100%; height: 100%; outline: none; touch-action: none; user-select: none; }
  :is(#surface, [data-blood-surface]) > :is(canvas, #access, #access-overlay, [data-blood-access], [data-blood-access-overlay]),
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) button { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) button { margin: 0; background: none; border: 0; padding: 0; color: transparent; border-radius: 6px; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) button:focus-visible { outline: 1.5px solid #dee2e7; outline-offset: -5px; border-radius: 12px; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) :is(input, textarea) { position: absolute; top: 0; left: 0; margin: 0; pointer-events: auto; user-select: text; touch-action: auto; cursor: text; background: transparent; border: 0; padding: 0 10px; font: var(--blood-field-font, 14px BloodInter,system-ui,sans-serif); color: var(--blood-field-ink, #efeff1); caret-color: var(--blood-field-caret, #b9d5ff); border-radius: 6px; min-width: 0; box-sizing: border-box; outline: none; resize: none; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) :is(input, textarea):disabled { cursor: default; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) :is(input, textarea)[data-hidden-ink="1"] { color: transparent !important; caret-color: transparent !important; }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]):not(.blood-focus) :is(input, textarea):focus-visible,
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]).no-shapes :is(input, textarea):focus-visible { outline: 1.5px solid #dee2e7; outline-offset: 2px; }
  @media (forced-colors: none) {
    :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]).blood-focus:not(.no-shapes) button:focus-visible { outline: none; }
  }
  @media (forced-colors: active) {
    :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]) :is(input, textarea):focus { outline: 2px solid Highlight; }
  }
  :is(#access, #access-overlay, [data-blood-access], [data-blood-access-overlay]).pointer-focus :is(input, textarea, button):focus { outline: none; }
  .blood-ui-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; pointer-events: none; }
}`
const hostStyleState = new WeakMap()

// Prepends layered fallback CSS for the invisible accessibility mirror so host pages do not need
// to duplicate mirror positioning/hiding rules; both later host @layers and unlayered CSS win.
export function ensureHostStyle() {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const doc = document
  const head = doc.head
  let state = hostStyleState.get(doc)
  if (!state) {
    state = { refs: 0, ownedEl: null }
    hostStyleState.set(doc, state)
  }
  const existingStyle = doc.getElementById(HOST_STYLE_ID)
  if (!existingStyle) {
    const styleEl = doc.createElement('style')
    styleEl.id = HOST_STYLE_ID
    styleEl.textContent = HOST_STYLE_CSS
    head.insertBefore(styleEl, head.firstChild ?? null)
    state.ownedEl = styleEl
  } else if (state.ownedEl && existingStyle !== state.ownedEl) {
    state.ownedEl = null
  }
  state.refs++
  let released = false
  return () => {
    if (released) return
    released = true
    state.refs = Math.max(0, state.refs - 1)
    if (state.refs === 0) {
      if (state.ownedEl && state.ownedEl.isConnected !== false) state.ownedEl.remove()
      state.ownedEl = null
      hostStyleState.delete(doc)
    }
  }
}

function applySrOnlyStyle(el) {
  el.style.position = 'absolute'
  el.style.width = '1px'
  el.style.height = '1px'
  el.style.padding = '0'
  el.style.margin = '-1px'
  el.style.overflow = 'hidden'
  el.style.clipPath = 'inset(50%)'
  el.style.whiteSpace = 'nowrap'
  el.style.border = '0'
  el.style.pointerEvents = 'none'
}

// Pre-mounts polite/assertive live regions as siblings before `surface` (outside `#access` and
// `#access-overlay`) so modal `inert` masking never silences announcements and `surface.children`
// ordering stays unchanged.
export function ensureLiveRegions(surface) {
  const parent = surface?.parentNode
  if (typeof document === 'undefined' || !parent) {
    return { polite: null, assertive: null, createdIds: [] }
  }
  const createdIds = []
  const mount = (id, politeness) => {
    let node = document.getElementById(id)
    let created = false
    if (!node) {
      node = document.createElement('div')
      node.id = id
      applySrOnlyStyle(node)
      createdIds.push(id)
      created = true
    }
    if (node.classList && !node.classList.contains('blood-ui-sr-only')) node.classList.add('blood-ui-sr-only')
    if (node.getAttribute?.('aria-live') == null) node.setAttribute?.('aria-live', politeness)
    if (node.getAttribute?.('aria-atomic') == null) node.setAttribute?.('aria-atomic', 'true')
    if ((created || !node.parentNode) && node.parentNode !== parent) parent.insertBefore(node, surface)
    return node
  }
  try {
    const polite = mount('blood-ui-live-polite', 'polite')
    const assertive = mount('blood-ui-live-assertive', 'assertive')
    return { polite, assertive, createdIds }
  } catch (err) {
    for (const id of createdIds) document.getElementById(id)?.remove()
    throw err
  }
}

// Clears synchronously and writes on a 0 ms timer (not requestAnimationFrame, which suspends in
// hidden tabs) so repeated identical messages re-announce and same-tick messages coalesce.
export function createAnnouncer(politeEl, assertiveEl) {
  let destroyed = false
  const makeSlot = el => ({ el, pending: [], timer: null })
  const politeSlot = makeSlot(politeEl)
  const assertiveSlot = makeSlot(assertiveEl)
  const flush = slot => {
    slot.timer = null
    if (destroyed || !slot.el || !slot.pending.length) { slot.pending.length = 0; return }
    const msg = slot.pending.join('\n')
    slot.pending.length = 0
    slot.el.textContent = msg
  }
  const announce = (text, polite = true) => {
    if (destroyed || typeof text !== 'string') return false
    const cleaned = text.replace(/\u200B+$/g, '')
    if (!cleaned.trim()) return false
    const slot = polite ? politeSlot : assertiveSlot
    if (!slot.el) return false
    slot.pending.push(cleaned)
    if (slot.timer === null) {
      slot.el.textContent = ''
      if (typeof setTimeout === 'function') {
        slot.timer = setTimeout(() => flush(slot), 0)
      } else {
        flush(slot)
      }
    }
    return true
  }
  const destroy = () => {
    destroyed = true
    for (const slot of [politeSlot, assertiveSlot]) {
      if (slot.timer !== null && typeof clearTimeout === 'function') clearTimeout(slot.timer)
      slot.timer = null
      slot.pending.length = 0
    }
  }
  return { announce, destroy }
}

const encoder = new TextEncoder()

const ev = { resize: EV.resize, move: EV.move, down: EV.down, up: EV.up, scroll: EV.scroll, key: EV.key, cancel: EV.blur, access: EV.a11yAction }
const press = A11Y_ACT.press, focus = A11Y_ACT.focus
const el = id => document.getElementById(id)
const setText = (id, text) => { const n = el(id); if (n) n.textContent = text }
const posFinite = v => Number.isFinite(v) && v > 0 ? v : 0
const clampI32 = v => v > 0x7fffffff ? 0x7fffffff : v < -0x80000000 ? -0x80000000 : (Math.round(v) || 0)
const isInputElement = node => !!node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA')
const isEditableTarget = node => isInputElement(node) || (!!node && (node.tagName === 'TEXTAREA' || !!node.isContentEditable))
const isTextTarget = node => isEditableTarget(node) || (!!node && node.tagName === 'SELECT')
const isNodeComposing = node => typeof node?.isComposing === 'function' && !!node.isComposing()
const isFocusVisible = node => {
  if (typeof node?.matches !== 'function') return false
  try { return !!node.matches(':focus-visible') } catch { return false }
}
const INTERACTIVE_SELECTOR = 'a,button,summary,details,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[tabindex]:not([tabindex="-1"])'
const INTERACTIVE_TAGS = new Set(['A', 'BUTTON', 'SUMMARY', 'DETAILS', 'INPUT', 'TEXTAREA', 'SELECT'])
const isInteractiveOutside = node => {
  for (let cur = node; cur; cur = cur.parentNode) {
    if (typeof cur.closest === 'function') return !!cur.closest(INTERACTIVE_SELECTOR)
    if (INTERACTIVE_TAGS.has(cur.tagName) || cur.isContentEditable) return true
    const ce = cur.attrs?.contenteditable
    if (ce !== undefined && ce !== 'false') return true
    const ti = cur.attrs?.tabindex ?? (typeof cur.tabIndex === 'number' && cur.tabIndex >= 0 ? String(cur.tabIndex) : undefined)
    if (ti !== undefined && ti !== '' && ti !== '-1') return true
  }
  return false
}
const f32Scratch = new Float32Array(1)
const u32Scratch = new Uint32Array(f32Scratch.buffer)

// Dual 32-bit FNV-1a snapshot of the rendered frame's geometry, text, and metadata planes,
// evaluated only around synchronous `EV.scroll` steps when `captureScroll` is false so unconsumed
// wheel/page-key events fall through to the host page without changing the ABI v2 wire contract.
function frameDigest(frame) {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  const mix = v => {
    const x = v >>> 0
    h1 = Math.imul(h1 ^ x, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ ((x >>> 16) | (x << 16)), 0x85ebca6b) >>> 0
  }
  const mixF32 = v => { f32Scratch[0] = v; mix(u32Scratch[0]) }
  const mixBytes = (view, count, stride) => {
    const n = (count || 0) * stride
    mix(n)
    if (!n || !view) return
    const len = Math.min(n, view.byteLength)
    const u8 = view instanceof Uint8Array ? view : new Uint8Array(view.buffer, view.byteOffset, len)
    let i = 0
    for (; i + 4 <= len; i += 4) {
      mix(u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24))
    }
    for (; i < len; i++) mix(u8[i])
  }
  const mixStr = s => {
    if (!s) { mix(0); return }
    mix(s.length)
    for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i))
  }
  mixBytes(frame.quads, frame.count, STRIDE.quad)
  mixBytes(frame.tris, frame.triCount, STRIDE.tri)
  mixBytes(frame.icons, frame.iconCount, STRIDE.icon)
  mixBytes(frame.glyphs, frame.glyphCount, STRIDE.glyph)
  mixBytes(frame.strokes, frame.strokeCount, STRIDE.stroke)
  mixBytes(frame.images, frame.imageCount, STRIDE.image)
  mixBytes(frame.clips, frame.clipCount, STRIDE.clip)
  mixBytes(frame.text, frame.textBytes, 1)
  mixBytes(frame.names, frame.nameBytes, 1)
  mixBytes(frame.runBytes, frame.runBytes ? frame.runBytes.byteLength : 0, 1)
  const runs = frame.runs
  mix(runs ? runs.length : 0)
  if (runs) {
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i]
      mixF32(r.x); mixF32(r.y); mixF32(r.w); mixF32(r.h)
      if (r.bounds) { mix(1); mixF32(r.bounds[0]); mixF32(r.bounds[1]); mixF32(r.bounds[2]); mixF32(r.bounds[3]) } else mix(0)
      if (r.radii) { mix(1); mixF32(r.radii[0]); mixF32(r.radii[1]); mixF32(r.radii[2]); mixF32(r.radii[3]) } else mix(0)
      mixF32(r.size); mix(r.face); mix(r.align); mix(r.overlay ? 1 : 0)
      mixStr(r.ink); mixStr(r.text)
    }
  }
  const ctrls = frame.controls
  mix(ctrls ? ctrls.length : 0)
  if (ctrls) {
    for (let i = 0; i < ctrls.length; i++) {
      const c = ctrls[i]
      mix(Number(c.id & 0xffffffffn)); mix(Number((c.id >> 32n) & 0xffffffffn))
      mix(c.role); mix(c.flags); mix(c.posInSet || 0); mix(c.setSize || 0)
      mixF32(c.rect[0]); mixF32(c.rect[1]); mixF32(c.rect[2]); mixF32(c.rect[3])
      mixStr(c.name); mixStr(c.value)
    }
  }
  mix(frame.modal ? 1 : 0)
  const surfs = frame.surfaces
  mix(surfs ? surfs.length : 0)
  if (surfs) {
    for (let i = 0; i < surfs.length; i++) {
      const s = surfs[i]
      mix(s.slotId); mix((s.visible ? 1 : 0) | (s.overlay ? 2 : 0))
      mixF32(s.rect[0]); mixF32(s.rect[1]); mixF32(s.rect[2]); mixF32(s.rect[3])
      mixF32(s.clip[0]); mixF32(s.clip[1]); mixF32(s.clip[2]); mixF32(s.clip[3])
      if (s.radii) { mix(1); mixF32(s.radii[0]); mixF32(s.radii[1]); mixF32(s.radii[2]); mixF32(s.radii[3]) } else mix(0)
    }
  }
  mix(frame.wakeup?.kind === 'now' ? 2 : frame.wakeup?.kind === 'at' ? 1 : 0)
  return `${h1}:${h2}`
}
const isNavKey = key => typeof key === 'string' && (
  key === 'Tab' || key === 'Enter' || key === ' ' ||
  key.startsWith('Arrow') || key === 'Home' || key === 'End' || key === 'PageUp' || key === 'PageDown'
)
const navCodes = Object.freeze({ ArrowUp:63232, ArrowDown:63233, ArrowLeft:63234, ArrowRight:63235, Home:63273, End:63275, PageUp:63276, PageDown:63277 })
const keyCode = key => Object.hasOwn(navCodes, key) ? navCodes[key] : key === 'Enter' ? 13
  : key === 'Escape' ? 27
  : typeof key === 'string' && key.length === 1 ? key.codePointAt(0)
  : 0

// The DOM is a keyboard and accessibility surface split between base (`#access`) and overlay
// (`#access-overlay`) containers. Pointer hits are resolved inside Window.input, even when
// controls cross in the middle of a spring.
export function semantics(
  access, accessOverlay, send, commit, getPointerMode = null, onUserFocus = null, getViewScale = null,
) {
  const containers = accessOverlay ? [access, accessOverlay] : [access]
  const nodes = new Map()
  const pendingMoves = new Map()
  const pendingBlurDrops = new Map()
  const parked = new Set()
  let syncing = false, destroyed = false, lastFocus = 0n, syncedFocus = 0n, blurring = null
  let lastSyncOwned = false, hadExternalBlur = false
  let focusVisibleSupported = false, unverifiedPointerFocus = null
  const focusEl = (el, pointerMode = !!(getPointerMode && getPointerMode())) => {
    if (!el || typeof el.focus !== 'function') return
    if (!pointerMode) {
      unverifiedPointerFocus = null
      el.focus({ preventScroll: true })
      return
    }
    const wasActive = typeof document !== 'undefined' && document.activeElement === el
    let probing = !focusVisibleSupported
    try {
      el.focus(focusVisibleSupported
        ? { preventScroll: true, focusVisible: false }
        : {
          preventScroll: true,
          get focusVisible() { if (probing) focusVisibleSupported = true; return false },
        })
    } finally {
      probing = false
    }
    // Browsers without FocusOptions.focusVisible ignore it, and Chromium skips updating
    // :focus-visible when focus() targets the already-active element.
    const stale = !focusVisibleSupported || (wasActive && isFocusVisible(el))
    unverifiedPointerFocus = stale ? el : null
  }
  let pendingTab = null, pendingTabTimer = null
  const noteTab = evOrOn => {
    if (pendingTabTimer !== null && typeof clearTimeout === 'function') {
      clearTimeout(pendingTabTimer)
      pendingTabTimer = null
    }
    pendingTab = (evOrOn && !destroyed) ? evOrOn : null
    // Sequential focus navigation runs as the keydown default action (after microtasks,
    // before the next task), so expire an unconsumed Tab on a 0 ms timer.
    if (pendingTab && typeof setTimeout === 'function') {
      pendingTabTimer = setTimeout(() => {
        pendingTabTimer = null
        pendingTab = null
      }, 0)
    }
  }
  let modalOpen = false, modalReturnId = 0n, modalReturnEl = null
  let prevAccessInert = false, prevAccessAriaHidden = null
  let prevOverlayRole = null, prevOverlayAriaModal = null, prevOverlayTabIndex = null, prevOverlayAriaLabel = null
  const restoreModalAttrs = () => {
    if (!modalOpen || !accessOverlay) return
    modalOpen = false
    access.inert = !!prevAccessInert
    if (prevAccessAriaHidden === null) access.removeAttribute?.('aria-hidden')
    else access.setAttribute?.('aria-hidden', prevAccessAriaHidden)
    if (prevOverlayRole === null) accessOverlay.removeAttribute?.('role')
    else accessOverlay.setAttribute?.('role', prevOverlayRole)
    if (prevOverlayAriaModal === null) accessOverlay.removeAttribute?.('aria-modal')
    else accessOverlay.setAttribute?.('aria-modal', prevOverlayAriaModal)
    if (prevOverlayTabIndex === null) accessOverlay.removeAttribute?.('tabindex')
    else accessOverlay.setAttribute?.('tabindex', prevOverlayTabIndex)
    if (prevOverlayAriaLabel === null) accessOverlay.removeAttribute?.('aria-label')
    else accessOverlay.setAttribute?.('aria-label', prevOverlayAriaLabel)
  }
  const action = (kind, id) => send(ev.access, kind, Number(id & 0xffffffffn), Number(id >> 32n))
  const inAccess = target => !!target && containers.some(c => c.contains(target))
  const setClass = (name, on) => { for (const c of containers) c.classList.toggle(name, on) }
  const parkNode = b => {
    b.dataset.offscreen = '1'
    b.style.position = 'fixed'
    b.style.left = '-9999px'
    b.style.top = '-9999px'
    b.style.width = '1px'
    b.style.height = '1px'
    b.style.opacity = '0'
    b.style.pointerEvents = 'none'
    b.style.overflow = 'hidden'
    b.style.transform = ''
    b._bx = b._by = b._bw = b._bh = NaN
  }
  const unparkNode = b => {
    delete b.dataset.offscreen
    b.style.position = ''
    b.style.left = ''
    b.style.top = ''
    b.style.width = ''
    b.style.height = ''
    b.style.opacity = ''
    b.style.pointerEvents = ''
    b.style.overflow = ''
  }
  const clearBlurDrop = b => {
    const entry = pendingBlurDrops.get(b)
    if (!entry) return undefined
    pendingBlurDrops.delete(b)
    if (entry.timer !== null && typeof clearTimeout === 'function') clearTimeout(entry.timer)
    return entry.id
  }
  const dropNode = (id, b) => {
    parked.delete(id)
    pendingMoves.delete(id)
    clearBlurDrop(b)
    if (unverifiedPointerFocus === b) unverifiedPointerFocus = null
    if (nodes.get(id) === b) nodes.delete(id)
    b.remove()
  }
  const scheduleBlurDrop = (id, b) => {
    if (!inAccess(b)) {
      const shouldClear = !syncing && lastFocus === id && !inAccess(document.activeElement)
      dropNode(id, b)
      if (shouldClear) action(focus, 0n)
      return
    }
    clearBlurDrop(b)
    // Keep `b` attached until `focusout` bubbles to `#access` / `#access-overlay` so an
    // external blur emits `action(focus, 0n)` before detaching; sweep on a macrotask (not a
    // microtask, which browsers run between `blur` and `focusout` while `activeElement` is
    // `body`) if a synthetic `blur` fires without a matching `focusout`.
    const entry = { id, timer: null }
    pendingBlurDrops.set(b, entry)
    if (typeof setTimeout === 'function') {
      entry.timer = setTimeout(() => {
        entry.timer = null
        if (destroyed || pendingBlurDrops.get(b) !== entry) return
        pendingBlurDrops.delete(b)
        if (!syncing && parked.has(id) && nodes.get(id) === b && !b.isComposing?.() && document.activeElement !== b) {
          const shouldClear = lastFocus === id && !inAccess(document.activeElement)
          dropNode(id, b)
          if (shouldClear) action(focus, 0n)
        }
      }, 0)
    }
  }
  const dropParked = (id, b) => {
    if (blurring === b) {
      scheduleBlurDrop(id, b)
      return
    }
    const shouldClear = !syncing && lastFocus === id && !inAccess(document.activeElement)
    dropNode(id, b)
    if (shouldClear) action(focus, 0n)
  }

  function insertPreservingFocus(b, host, ref, pointerMode) {
    const wasFocused = document.activeElement === b
    let saved = null, savedScroll = null
    if (wasFocused) {
      if (typeof b.setSelectionRange === 'function' && b.selectionStart != null && b.selectionEnd != null) {
        saved = { start: b.selectionStart, end: b.selectionEnd, dir: b.selectionDirection }
      }
      if (typeof b.scrollLeft === 'number') savedScroll = b.scrollLeft
    }
    b.setReparenting?.(true)
    try {
      host.insertBefore(b, ref)
      if (wasFocused) {
        focusEl(b, pointerMode)
        if (saved) b.setSelectionRange(saved.start, saved.end, saved.dir)
        if (savedScroll !== null) b.scrollLeft = savedScroll
      }
    } finally {
      b.setReparenting?.(false)
    }
  }

  function flushPendingMove(id, b) {
    const pending = pendingMoves.get(id)
    if (!pending || destroyed || nodes.get(id) !== b || b.isComposing?.()) return
    pendingMoves.delete(id)
    const { host, idx } = pending
    const ref = host.children[idx] ?? null
    if (b.parentNode === host && (ref === b || b.nextSibling === ref)) return
    const prevSyncing = syncing
    syncing = true
    try {
      insertPreservingFocus(b, host, ref === b ? b.nextSibling : ref)
    } finally {
      syncing = prevSyncing
    }
  }

  function create(id, input, multiline) {
    const b = document.createElement(multiline ? 'textarea' : input ? 'input' : 'button')
    if (input) {
      b.syncEditor = bindEditor(
        b,
        id,
        (cid, op, anchor, caret, text, basis) => {
          if (destroyed || nodes.get(id) !== b) return
          if (lastFocus !== id && document.activeElement === b && b.isConnected && !b.disabled && !b.readOnly) {
            action(focus, id)
            if (lastFocus !== id || nodes.get(id) !== b) return false
          }
          return commit(cid, op, anchor, caret, text, basis)
        },
        () => {
          if (destroyed || nodes.get(id) !== b) return
          if (parked.has(id) && !b.isComposing?.() && (document.activeElement !== b || lastFocus !== id)) {
            dropParked(id, b)
            return
          }
          flushPendingMove(id, b)
        },
      )
      const prevBlur = b.onblur
      b.onblur = e => {
        const prevBlurring = blurring
        blurring = b
        try {
          prevBlur?.(e)
        } finally {
          blurring = prevBlurring
        }
        if (!syncing && parked.has(id) && nodes.get(id) === b && !b.isComposing?.() && !pendingBlurDrops.has(b)) {
          scheduleBlurDrop(id, b)
        }
      }
    } else b.type = 'button'
    b.dataset.id = id.toString(16).padStart(16, '0')
    b.onfocus = () => {
      if (syncing) return
      const fromTab = !!pendingTab
        && !(typeof pendingTab === 'object' && pendingTab.defaultPrevented)
      noteTab(false)
      hadExternalBlur = false
      clearBlurDrop(b)
      for (const pid of [...parked]) {
        if (pid === id) continue
        const pb = nodes.get(pid)
        if (pb && !pb.isComposing?.()) dropNode(pid, pb)
      }
      const preValue = input ? b.value : ''
      const preSelectedAll = input && preValue.length > 0
        && b.selectionStart === 0 && b.selectionEnd === preValue.length
      const ambiguous = !fromTab && unverifiedPointerFocus === b
      if (fromTab || unverifiedPointerFocus !== b) unverifiedPointerFocus = null
      const focusMode = onUserFocus ? onUserFocus(b, input, fromTab, ambiguous) : null
      const pointerMode = focusMode
        ? focusMode.pointerMode
        : !!(getPointerMode && getPointerMode())
      const postBlur = !!(focusMode && focusMode.postBlur)
      setClass('pointer-focus', pointerMode)
      action(focus, id)
      if (input && !destroyed && nodes.get(id) === b && !b.readOnly && !b.isComposing?.()) {
        const end = encoder.encode(b.value).length
        const selectAll = (!pointerMode || postBlur)
          && (fromTab || (preSelectedAll && b.value === preValue))
        commit(id, EDIT_OP.select, selectAll ? 0 : end, end, '', b.syncEditor.rev())
      }
    }
    if (!input) b.onclick = () => action(press, id)
    nodes.set(id, b)
    return b
  }

  const onFocusOut = e => {
    const target = e.target
    const dropId = target ? clearBlurDrop(target) : undefined
    // Window blur keeps activeElement === target; in-page blur (e.g. clicking a div) moves it.
    const leftTarget = !!e.relatedTarget
      || (typeof document !== 'undefined' && document.activeElement !== target)
    if (!syncing && leftTarget && target === unverifiedPointerFocus) {
      unverifiedPointerFocus = null
    }
    if (!syncing && !inAccess(e.relatedTarget) && e.relatedTarget !== access.parentNode) {
      hadExternalBlur = true
    }
    const emitClear = !syncing && !inAccess(e.relatedTarget) && (dropId === undefined || lastFocus === dropId)
    if (dropId !== undefined && !syncing && parked.has(dropId) && !target.isComposing?.() && nodes.get(dropId) === target) {
      dropNode(dropId, target)
    }
    if (emitClear) action(focus, 0n)
  }
  const trapModalTab = (e, wasPointer) => {
    if (!modalOpen || !accessOverlay || e.key !== 'Tab') return false
    const items = [...accessOverlay.children].filter(ch =>
      !ch.disabled && !ch.hidden && ch.dataset?.offscreen !== '1' &&
      ch.getAttribute?.('aria-hidden') !== 'true' && ch.tabIndex >= 0 && typeof ch.focus === 'function')
    if (!items.length) return false
    const cur = items.indexOf(document.activeElement)
    const next = e.shiftKey
      ? (cur <= 0 ? items[items.length - 1] : items[cur - 1])
      : (cur < 0 || cur >= items.length - 1 ? items[0] : items[cur + 1])
    e.preventDefault()
    setClass('pointer-focus', false)
    noteTab(true)
    if (wasPointer) send(ev.key, 0, 0)
    next.focus({ preventScroll: true })
    return true
  }
  const onKeyDown = e => {
    if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.isComposing) {
      noteTab(false)
      return
    }
    const wasPointer = !!(getPointerMode && getPointerMode())
    if (isTextTarget(e.target)) {
      if (isNodeComposing(e.target) || e.keyCode === 229) {
        noteTab(false)
        return
      }
      const forward = inAccess(e.target) && (
        (e.key === 'Escape' && isEditableTarget(e.target)) ||
        (e.key === 'Enter' && isInputElement(e.target))
      )
      if (forward) {
        noteTab(false)
        e.preventDefault()
        if (e.key !== 'Escape') setClass('pointer-focus', false)
        if (!e.repeat) send(ev.key, e.shiftKey ? 2 : 0, keyCode(e.key))
        else if (wasPointer) send(ev.key, 0, 0)
        return
      }
      if (e.key === 'Tab') {
        if (trapModalTab(e, wasPointer)) return
        setClass('pointer-focus', false)
        noteTab(e)
        if (wasPointer) send(ev.key, 0, 0)
      } else {
        noteTab(false)
      }
      return
    }
    noteTab(e.key === 'Tab' && e.keyCode !== 229 ? e : false)
    const code = keyCode(e.key)
    if (code && e.target === document.activeElement && e.target.dataset?.id && !e.target.disabled) {
      const owner = BigInt('0x' + e.target.dataset.id)
      if (lastFocus !== owner && nodes.get(owner) === e.target) action(focus, owner)
    }
    if (trapModalTab(e, wasPointer)) return
    if ((code && code !== 27) || isNavKey(e.key)) setClass('pointer-focus', false)
    if (!code) {
      // Emit zero-key sentinel when switching from pointer to keyboard so Blood clears
      // pointer modality without preventing native Tab/Shift+Tab or arrow navigation.
      if (wasPointer && isNavKey(e.key)) send(ev.key, 0, 0)
      return
    }
    e.preventDefault()
    if (!e.repeat) send(ev.key, e.shiftKey ? 2 : 0, code)
    else if (wasPointer) send(ev.key, 0, 0)
  }
  for (const c of containers) {
    c.addEventListener('focusout', onFocusOut)
    c.onkeydown = onKeyDown
  }

  const sync = (frame, pointerDown) => {
    const prevSyncing = syncing
    syncing = true
    let clearedParkedFocus = false
    let restoredFocusId = 0n
    const active = document.activeElement
    const prevFocus = lastFocus
    const nextFocus = frame.focus ?? 0n
    const surfaceEl = access.parentNode
    const isSurfaceOwned = node => !!node && (inAccess(node) || (surfaceEl != null && node === surfaceEl))
    const activeWasOwned = isSurfaceOwned(active)
    const activeWasInBase = !!(active && access.contains(active))
    const activeWasInAccess = inAccess(active)
    const activeComposing = !!(activeWasInAccess && active.isComposing?.())
    // Capture the active control's ID before control reconciliation drops occluded/removed nodes.
    let activeId = 0n
    if (activeWasInAccess) {
      for (const [id, b] of nodes) {
        if (b === active) { activeId = id; break }
      }
    }
    if (activeWasOwned) hadExternalBlur = false
    try {
      lastFocus = nextFocus
      const pointerFocus = !!(pointerDown || frame.pointerFocus || (getPointerMode && getPointerMode()))
      setClass('blood-focus', !!frame.ring && !pointerFocus)
      if (pointerFocus) setClass('pointer-focus', true)
      else if (getPointerMode || frame.pointerFocus === false || frame.ring || !frame.focus) setClass('pointer-focus', false)
      const live = new Set()
      let baseIx = 0, ovIx = 0
      for (const c of frame.controls) {
        live.add(c.id)
        const isOverlay = !!(c.flags & CTRL_OVERLAY)
        const host = (isOverlay && accessOverlay) ? accessOverlay : access
        const idx = host === accessOverlay ? ovIx++ : baseIx++
        const input = c.role === ROLE.textField
        const multiline = input && c.multiline
        let b = nodes.get(c.id)
        if (b && (input !== isInputElement(b) || multiline !== (b.tagName === 'TEXTAREA'))) { dropNode(c.id, b); b = null }
        b ??= create(c.id, input, multiline)
        if (parked.delete(c.id)) {
          clearBlurDrop(b)
          unparkNode(b)
        }
        const [x, y, w, h] = c.rect
        const [vx, vy] = getViewScale ? getViewScale() : [1, 1]
        const vs = Math.min(vx, vy)
        const sx = x * vx, sy = y * vy, sw = w * vx, sh = h * vy
        if (b._bx !== sx || b._by !== sy) { b._bx = sx; b._by = sy; b.style.transform = `translate3d(${sx}px,${sy}px,0)` }
        if (b._bw !== sw) { b._bw = sw; b.style.width = `${sw}px` }
        if (b._bh !== sh) { b._bh = sh; b.style.height = `${sh}px` }
        const disabled = !!(c.flags & A11Y_FLAG.disabled)
        if (b.disabled !== disabled) b.disabled = disabled
        const readOnly = !!(c.flags & A11Y_FLAG.readOnly)
        if (input) {
          if (b.readOnly !== readOnly) b.readOnly = readOnly
          // Match View.field: empty editable fields show their label as hint;
          // read-only fields stay blank. A11yNode carries field_label only.
          const placeholder = readOnly ? '' : (c.name ?? '')
          if (b.placeholder !== placeholder) b.placeholder = placeholder
        }
        const name = c.name || c.value
        if (b.ariaLabel !== name) b.ariaLabel = name
        if (input) {
          const align = c.textAlign === 1 ? 'center' : c.textAlign === 2 ? 'right' : 'left'
          if (b.style.textAlign !== align) b.style.textAlign = align
          const dir = c.rtl ? 'rtl' : ''
          if (b.dir !== dir) b.dir = dir
          const wantSize = vs !== 1 ? `${14 * vs}px` : ''
          if (b.style.fontSize !== wantSize) b.style.fontSize = wantSize
          const wantRadius = vs !== 1 ? `${12 * vs}px` : ''
          if (b.style.borderRadius !== wantRadius) b.style.borderRadius = wantRadius
          const pad = c.pad ? `${c.pad[0] * vy}px ${c.pad[1] * vx}px ${c.pad[2] * vy}px ${c.pad[3] * vx}px` : ''
          if (b._bloodPad !== pad) { b._bloodPad = pad; b.style.padding = pad }
          if (c.hiddenInk) { if (!b.dataset.hiddenInk) b.dataset.hiddenInk = '1' }
          else if (b.dataset.hiddenInk) delete b.dataset.hiddenInk
          b.syncEditor(c, frame)
        }
        if (!input && (c.flags & 8) && c.value === 'Busy') b.setAttribute('aria-busy','true')
        else b.removeAttribute('aria-busy')
        if (c.invalid) b.setAttribute('aria-invalid','true')
        else b.removeAttribute('aria-invalid')
        const isRadio = !input && c.role !== ROLE.switch && !!(c.flags & A11Y_FLAG.selectable) && c.value === 'Radio option'
        const isPlainButton = !input && c.role !== ROLE.switch && !isRadio
        const isCombobox = input && (!!(c.flags & (A11Y_FLAG.expanded | A11Y_FLAG.selectable)) || c.value === 'Collapsed')
        if (isPlainButton && (c.flags & A11Y_FLAG.selectable)) b.ariaPressed = String(!!(c.flags & A11Y_FLAG.selected))
        else b.removeAttribute('aria-pressed')
        // Only emit aria-expanded="true" on plain buttons: the 6-bit A11Y_FLAG ABI has no EXPANDABLE
        // bit, and ARIA 1.2 disallows aria-expanded on textbox/switch (and aria-posinset/aria-setsize
        // on button/switch/checkbox/textbox; posInSet/setSize stay decoded for Phase 1 set roles).
        if ((isPlainButton || isCombobox) && (c.flags & A11Y_FLAG.expanded)) b.setAttribute('aria-expanded', 'true')
        else if ((isPlainButton && c.value === 'Collapsed') || isCombobox) b.setAttribute('aria-expanded', 'false')
        else b.removeAttribute('aria-expanded')
        b.removeAttribute('aria-posinset')
        b.removeAttribute('aria-setsize')
        const isMixedSwitch = c.role === ROLE.switch && c.value === 'mixed'
        if (c.role === ROLE.switch || isRadio) {
          const wantRole = isRadio ? 'radio' : isMixedSwitch || !c.value ? 'checkbox' : 'switch'
          const checked = isMixedSwitch ? 'mixed' : String(!!(c.flags & A11Y_FLAG.checked))
          if (b.role !== wantRole) b.role = wantRole
          if (b.ariaChecked !== checked) b.ariaChecked = checked
        } else if (isCombobox) {
          if (b.role !== 'combobox') b.role = 'combobox'
          b.removeAttribute('aria-checked')
        } else if (b.role) {
          b.removeAttribute('role')
          b.removeAttribute('aria-checked')
        }
        const desc = isPlainButton && c.value && c.value !== c.name ? c.value : ''
        if (desc) b.setAttribute('aria-description', desc)
        else b.removeAttribute('aria-description')
        const ref = host.children[idx] ?? null
        if (b.parentNode === host && (ref === b || b.nextSibling === ref)) {
          pendingMoves.delete(c.id)
        } else if (b.parentNode && typeof host.moveBefore === 'function' && b.isConnected && host.isConnected && (!b.getRootNode || !host.getRootNode || b.getRootNode() === host.getRootNode())) {
          pendingMoves.delete(c.id)
          b.setReparenting?.(true)
          try {
            host.moveBefore(b, ref === b ? b.nextSibling : ref)
          } finally {
            b.setReparenting?.(false)
          }
        } else if (b.parentNode && b.isComposing?.()) {
          pendingMoves.set(c.id, { host, idx })
        } else {
          pendingMoves.delete(c.id)
          insertPreservingFocus(b, host, ref === b ? b.nextSibling : ref, pointerFocus)
        }
      }
      for (const [id, b] of nodes) {
        if (live.has(id)) continue
        if (isInputElement(b) && frame.focus === id && frame.focusValue === null) {
          if (!b.readOnly) b.readOnly = true
          b.cancelComposition?.(false)
        }
        const composing = !!b.isComposing?.()
        if (isEditableTarget(b) && (composing || (document.activeElement === b && frame.focus === id))) {
          pendingMoves.delete(id)
          if (!parked.has(id)) {
            parked.add(id)
            parkNode(b)
          }
          if (frame.focus === id && frame.focusValue !== undefined && frame.focusValue !== null) {
            if (b.readOnly) b.readOnly = false
            b.syncEditor({ value: frame.focusValue }, frame)
          }
          continue
        }
        if (parked.has(id) && !composing && frame.focus === id && !inAccess(document.activeElement)) {
          clearedParkedFocus = true
        }
        dropNode(id, b)
      }
      const activeStillComposing = !!(activeWasInAccess && active.isComposing?.())
      const wantModal = !!(frame.modal && accessOverlay)
      let modalJustOpened = false
      let modalRestoreTarget = null
      let modalRestoreId = 0n
      if (wantModal && !modalOpen) {
        modalOpen = true
        modalJustOpened = true
        prevAccessInert = !!access.inert
        prevAccessAriaHidden = access.getAttribute?.('aria-hidden') ?? null
        prevOverlayRole = accessOverlay.getAttribute?.('role') ?? null
        prevOverlayAriaModal = accessOverlay.getAttribute?.('aria-modal') ?? null
        prevOverlayTabIndex = accessOverlay.getAttribute?.('tabindex') ?? null
        prevOverlayAriaLabel = accessOverlay.getAttribute?.('aria-label') ?? null
        modalReturnId = 0n
        modalReturnEl = null
        if (active && (activeWasInBase || (surfaceEl != null && active === surfaceEl))) {
          modalReturnEl = active
          modalReturnId = activeId
        } else if (activeWasInAccess) {
          modalReturnEl = surfaceEl ?? null
        }
        access.inert = true
        access.setAttribute?.('aria-hidden', 'true')
        accessOverlay.setAttribute?.('role', 'dialog')
        accessOverlay.setAttribute?.('aria-modal', 'true')
        if (prevOverlayAriaLabel === null && accessOverlay.getAttribute?.('aria-labelledby') == null) {
          accessOverlay.setAttribute?.('aria-label', 'Dialog')
        }
      } else if (!wantModal && modalOpen) {
        restoreModalAttrs()
        const savedId = modalReturnId
        const savedEl = modalReturnEl
        modalReturnId = 0n
        modalReturnEl = null
        const body = typeof document !== 'undefined' ? document.body : null
        const docEl = typeof document !== 'undefined' ? document.documentElement : null
        const canRestore = !activeStillComposing && (
          activeWasOwned || (lastSyncOwned && !hadExternalBlur && (active == null || active === body || active === docEl))
        )
        if (canRestore && (nextFocus === 0n || nextFocus === savedId)) {
          const byId = savedId !== 0n && !parked.has(savedId) ? nodes.get(savedId) ?? null : null
          let cand = savedId !== 0n ? byId : savedEl
          if (!cand || cand.dataset?.offscreen === '1' || cand.disabled || cand.isConnected === false || !isSurfaceOwned(cand)) {
            cand = surfaceEl ?? null
          }
          if (cand && typeof cand.focus === 'function') {
            modalRestoreTarget = cand
            if (byId && cand === byId) modalRestoreId = savedId
          }
        }
      }

      const focusMoved = nextFocus !== prevFocus
      if (focusMoved) syncedFocus = 0n
      const target = nextFocus !== 0n && !parked.has(nextFocus) ? nodes.get(nextFocus) ?? null : null
      const targetUsable = !!(target && !target.disabled && (!modalOpen || !access.contains(target)))
      const effectiveComposing = activeStillComposing && !(modalOpen && activeWasInBase)
      const focusDom = el => {
        if (!el || typeof el.focus !== 'function') return
        el.setReparenting?.(true)
        try {
          focusEl(el, pointerFocus)
        } finally {
          el.setReparenting?.(false)
        }
      }
      const focusOverlayFallback = () => {
        if (!accessOverlay) return
        const firstOv = [...(accessOverlay.children ?? [])].find(ch => !ch.disabled && !ch.dataset?.offscreen && typeof ch.focus === 'function')
        if (firstOv) {
          if (document.activeElement !== firstOv) focusDom(firstOv)
          for (const [id, b] of nodes) {
            if (b === firstOv) { syncedFocus = id; if (nextFocus !== id) restoredFocusId = id; break }
          }
        } else if (typeof accessOverlay.focus === 'function') {
          if (prevOverlayTabIndex === null) accessOverlay.setAttribute?.('tabindex', '-1')
          if (document.activeElement !== accessOverlay) focusDom(accessOverlay)
        } else if (surfaceEl && document.activeElement !== surfaceEl) {
          focusDom(surfaceEl)
        }
      }
      if (pointerDown) {
        if (targetUsable) {
          focusEl(target, true)
          syncedFocus = nextFocus
        } else if (modalJustOpened && activeWasInBase) {
          focusOverlayFallback()
        }
      } else if (!effectiveComposing) {
        if (targetUsable && syncedFocus !== nextFocus && activeWasOwned) {
          if (document.activeElement !== target) focusDom(target)
          syncedFocus = nextFocus
        } else if (targetUsable && document.activeElement === target) {
          syncedFocus = nextFocus
        } else if (modalJustOpened && activeWasOwned && (!accessOverlay.contains(active) || active.isConnected === false)) {
          focusOverlayFallback()
        } else if (modalRestoreTarget && document.activeElement !== modalRestoreTarget) {
          focusDom(modalRestoreTarget)
          if (modalRestoreId !== 0n) {
            syncedFocus = modalRestoreId
            if (nextFocus === 0n) restoredFocusId = modalRestoreId
          }
        } else if (focusMoved && nextFocus === 0n && activeWasInAccess) {
          if (modalOpen) focusOverlayFallback()
          else if (surfaceEl && typeof surfaceEl.focus === 'function') focusDom(surfaceEl)
          else active.blur?.()
        } else if (modalOpen && activeWasOwned && (!accessOverlay.contains(document.activeElement) || document.activeElement?.isConnected === false)) {
          focusOverlayFallback()
        }
      }
      lastSyncOwned = isSurfaceOwned(document.activeElement)
    } finally {
      syncing = prevSyncing
    }
    if (clearedParkedFocus && !destroyed && !syncing) action(focus, 0n)
    else if (restoredFocusId !== 0n && !destroyed && !syncing) action(focus, restoredFocusId)
  }
  sync.noteTab = noteTab
  sync.focusEl = focusEl
  sync.destroy = () => {
    destroyed = true
    unverifiedPointerFocus = null
    noteTab(false)
    restoreModalAttrs()
    lastSyncOwned = false
    hadExternalBlur = false
    modalReturnId = 0n
    modalReturnEl = null
    for (const c of containers) {
      c.removeEventListener('focusout', onFocusOut)
      c.onkeydown = null
    }
    for (const b of [...pendingBlurDrops.keys()]) clearBlurDrop(b)
    for (const id of [...parked]) nodes.get(id)?.remove()
    parked.clear()
    pendingMoves.clear()
    nodes.clear()
  }
  return sync
}

const liveRegionRefs = new WeakMap()
function acquireLiveRegions(surface) {
  const doc = typeof document !== 'undefined' ? document : null
  if (!doc) return { polite: null, assertive: null, release: () => {} }
  let st = liveRegionRefs.get(doc)
  if (!st) {
    const live = ensureLiveRegions(surface)
    st = { refs: 0, polite: live.polite, assertive: live.assertive, createdIds: live.createdIds }
    liveRegionRefs.set(doc, st)
  }
  st.refs++
  let done = false
  return {
    polite: st.polite,
    assertive: st.assertive,
    release: () => {
      if (done) return
      done = true
      st.refs = Math.max(0, st.refs - 1)
      if (st.refs === 0) {
        for (const id of st.createdIds) doc.getElementById(id)?.remove()
        liveRegionRefs.delete(doc)
      }
    },
  }
}

function resolveCursor(frame, lx, ly, w, h, policy) {
  if (!frame || lx === null || ly === null) return ''
  const ctrls = frame.controls
  if (!ctrls || !ctrls.length) return ''
  const match = wantOverlay => {
    for (let i = ctrls.length - 1; i >= 0; i--) {
      const c = ctrls[i]
      if (!!c.overlay !== wantOverlay) continue
      const r = c.rect
      if (!r || lx < r[0] || lx > r[0] + r[2] || ly < r[1] || ly > r[1] + r[3]) continue
      if (wantOverlay && r[2] >= w - 2 && r[3] >= h - 2 && c.role === ROLE.button) continue
      return c
    }
    return null
  }
  const hit = match(true) ?? (!frame.modal ? match(false) : null)
  if (!hit) return ''
  if (hit.flags & A11Y_FLAG.disabled) return 'default'
  if (hit.role === ROLE.textField) return 'text'
  const interactive = hit.role === ROLE.button || hit.role === ROLE.switch ||
    hit.role === ROLE.listItem || !!(hit.flags & A11Y_FLAG.selectable)
  if (!interactive) return 'default'
  return policy === 'default' ? 'default' : 'pointer'
}

export async function start(opts = {}) {
  let surface, access, back, labelsEl, ownsSurface = false
  if (opts?.container) {
    ownsSurface = true
    surface = document.createElement('div')
    surface.dataset.bloodSurface = ''
    surface.tabIndex = 0
    if (opts.logicalWidth) surface.dataset.logicalWidth = String(opts.logicalWidth)
    if (opts.logicalHeight) surface.dataset.logicalHeight = String(opts.logicalHeight)
    back = document.createElement('canvas')
    back.dataset.bloodLayer = 'back'
    back.setAttribute('aria-hidden', 'true')
    labelsEl = document.createElement('canvas')
    labelsEl.dataset.bloodLayer = 'labels'
    labelsEl.setAttribute('aria-hidden', 'true')
    access = document.createElement('div')
    access.dataset.bloodAccess = ''
    surface.append(back, labelsEl, access)
    opts.container.replaceChildren(surface)
  } else {
    surface = el('surface'); access = el('access'); back = el('back'); labelsEl = el('labels')
    const missing = [
      ['#surface', surface],
      ['#access', access],
      ['#back', back],
      ['#labels', labelsEl],
    ].filter(([, node]) => !node).map(([id]) => id)
    if (missing.length) {
      throw Error(`Missing required surface element: ${missing.join(', ')}`)
    }
  }
  if (opts?.font) surface.style.setProperty('--blood-field-font', opts.font)
  const captureScroll = opts?.captureScroll !== undefined
    ? !!opts.captureScroll : surface.dataset.captureScroll === 'true'
  const fixedHeight = surface.dataset.height && surface.dataset.height !== 'auto'
    ? posFinite(Number(surface.dataset.height)) : 0
  if (fixedHeight > 0) surface.style.height = `${fixedHeight}px`
  const ink = labelsEl.getContext('2d')
  const { overlayBack, overlayLabels, accessOverlay, createdIds: createdOverlayIds } = ensureOverlayCanvases(surface, access)
  const overlayInk = overlayLabels.getContext('2d')
  let releaseHostStyle = () => {}
  let releaseLive = () => {}
  let announcer = createAnnouncer(null, null)
  const removeCreatedOverlays = () => {
    announcer.destroy()
    for (const id of createdOverlayIds) el(id)?.remove()
    releaseLive()
    releaseHostStyle()
    if (ownsSurface) surface.remove()
  }
  try {
    releaseHostStyle = ensureHostStyle()
    const live = acquireLiveRegions(surface)
    releaseLive = live.release
    announcer = createAnnouncer(live.polite, live.assertive)
  } catch (err) {
    removeCreatedOverlays()
    throw err
  }

  let startupLoss = null
  let runtimeReady = false
  const onDeviceLost = err => {
    if (!runtimeReady) {
      startupLoss ??= err
      return
    }
    failRuntime(err, true)
  }
  const [wasmRes, renRes] = await Promise.allSettled([
    compileSurfaceModule(opts?.wasmUrl ?? new URL('surface.wasm', import.meta.url).href),
    renderer(back, onDeviceLost, overlayBack),
  ])
  let destroyRenderer = renRes.status === 'fulfilled' ? renRes.value[2] : () => {}
  if (wasmRes.status === 'rejected') { destroyRenderer(); removeCreatedOverlays(); throw wasmRes.reason }
  if (renRes.status === 'rejected') { removeCreatedOverlays(); throw renRes.reason }
  if (startupLoss) { destroyRenderer(); removeCreatedOverlays(); throw startupLoss }
  const bytes = wasmRes.value
  const [kind, draw] = renRes.value
  let width = 0, height = fixedHeight || posFinite(surface.clientHeight) || 134
  let scale = 1, viewX = 1, viewY = 1, backW = 0, backH = 0, serial = 0, sendSeq = 0, raf = 0, timer = 0, pointer = null, pointerCaptured = false
  let detachWindowPointer = null, observer = null, sync = null, tornDown = false
  let lastInputWasPointer = false, bloodPointerMode = false
  let blurredSinceInput = false, syncKeyModeOnFocus = false
  let lastFrame = null, lastStepNow = 0
  const standaloneControls = opts?.standaloneControls !== false && !ownsSurface
  let showShapes = standaloneControls ? el('back-toggle')?.checked !== false : true
  let showLabels = standaloneControls ? el('labels-toggle')?.checked !== false : true
  let lastInterleaved = false, paused = false, pendingWake = false, cachedBox = null
  let lastPointerLx = null, lastPointerLy = null, appliedCursor = ''
  const invalidateBox = () => { cachedBox = null }
  const isSuspended = () => paused || (typeof document !== 'undefined' && document.visibilityState === 'hidden')
  const updateCursor = frame => {
    const policy = opts?.cursorPolicy ?? frame?.cursorPolicy ?? 'auto'
    const next = resolveCursor(frame ?? lastFrame, lastPointerLx, lastPointerLy, width, height, policy)
    if (next !== appliedCursor) { appliedCursor = next; surface.style.cursor = next }
  }
  // Fields are real inputs over the canvas, so they need the theme's own text and focus colors.
  let fieldInk = ''
  const paintFieldInk = frame => {
    const ink = frame.dark ? '#fcfcfc' : '#18181b', caret = '#' + (frame.focusRGB >>> 0).toString(16).padStart(6, '0')
    if (ink + caret === fieldInk) return
    fieldInk = ink + caret
    surface.style.setProperty('--blood-field-ink', ink)
    surface.style.setProperty('--blood-field-caret', caret)
  }
  function applyShapesVis() {
    const vis = showShapes ? 'visible' : 'hidden'
    if (back) back.style.visibility = vis
    if (overlayBack) overlayBack.style.visibility = vis
    access.classList.toggle('no-shapes', !showShapes)
    accessOverlay.classList.toggle('no-shapes', !showShapes)
  }
  function applyLabelsVis() {
    const vis = showLabels ? 'visible' : 'hidden'
    if (labelsEl) labelsEl.style.visibility = vis
    if (overlayLabels) overlayLabels.style.visibility = vis
  }
  const cleanups = []
  const listen = (target, type, fn, opts) => {
    if (!target) return
    target.addEventListener(type, fn, opts)
    cleanups.push(() => target.removeEventListener(type, fn, opts))
  }
  let ui
  try {
    ui = await openWindow(bytes, posFinite(Number(surface.dataset?.logicalWidth)) || posFinite(surface.clientWidth), fixedHeight || posFinite(Number(surface.dataset?.logicalHeight)) || height, matchMedia('(prefers-reduced-motion: reduce)').matches)
  } catch (err) {
    destroyRenderer()
    removeCreatedOverlays()
    throw err
  }
  if (startupLoss) {
    destroyRenderer()
    removeCreatedOverlays()
    try { ui?.close() } catch {}
    throw startupLoss
  }
  runtimeReady = true

  function clearSchedule() {
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
    if (timer) { clearTimeout(timer); timer = 0 }
  }

  function paint(frame) {
    lastInterleaved = !!draw(frame, width, height, scale, { baseInk: ink, overlayInk, showShapes, showLabels })
  }

  function releasePointer() {
    if (detachWindowPointer) {
      const detach = detachWindowPointer
      detachWindowPointer = null
      detach()
    }
    if (pointer === null) return
    const id = pointer
    const wasCaptured = pointerCaptured
    pointer = null
    pointerCaptured = false
    if (!wasCaptured || typeof surface.releasePointerCapture !== 'function') return
    try {
      if (typeof surface.hasPointerCapture !== 'function' || surface.hasPointerCapture(id)) {
        surface.releasePointerCapture(id)
      }
    } catch {}
  }

  function teardown() {
    if (tornDown) return
    tornDown = true
    lastFrame = null
    lastInterleaved = false
    releasePointer()
    observer?.disconnect()
    clearSchedule()
    sync?.destroy()
    while (cleanups.length) cleanups.pop()()
    destroyRenderer()
    while (access.firstChild) access.firstChild.remove()
    while (accessOverlay.firstChild) accessOverlay.firstChild.remove()
    removeCreatedOverlays()
    try { ui?.close() } catch {}
  }

  function failRuntime(err, forceTeardown = false) {
    lastFrame = null
    lastInterleaved = false
    if (forceTeardown || ui?.dead) teardown()
    else clearSchedule()
    opts.onError?.(err)
    fail(err)
  }

  function send(type = 0, mods = 0, a = 0, b = 0, now = performance.now()) {
    const syncFocusKeyMode = syncKeyModeOnFocus
    syncKeyModeOnFocus = false
    if (tornDown || ui.dead) return null
    const mySeq = ++sendSeq
    const prevFrame = lastFrame
    const prevInterleaved = lastInterleaved
    const prevPointerFocus = prevFrame ? !!prevFrame.pointerFocus : null
    const prevFontGen = prevFrame ? prevFrame.fontGeneration : undefined
    let frame
    lastFrame = null
    lastInterleaved = false
    try {
      let preQuit = false
      if (type === ev.down) {
        bloodPointerMode = true
        blurredSinceInput = false
      } else if (type === ev.key) {
        if (a !== 27) lastInputWasPointer = false
        bloodPointerMode = false
        blurredSinceInput = false
      } else if (type === ev.access && mods === focus && syncFocusKeyMode && bloodPointerMode
          && (a !== 0 || b !== 0)) {
        // Post-blur keyboard focus (such as address-bar Tab with no keydown) drops JS
        // pointer mode inside onfocus; sync Blood's last_was_pointer before focusing.
        bloodPointerMode = false
        frame = ui.step(now, ev.key, 0, 0, 0)
        preQuit = !!frame.quit
      }
      lastStepNow = now
      if (!preQuit) frame = ui.step(now, type, mods, a, b)
      if (frame.quit) {
        setText('status', 'Closed')
        setText('counter', `${++serial} · closed`)
        teardown()
        return null
      }
      lastFrame = frame
      frame.pointerFocus = lastInputWasPointer
      if (opts?.displayScrim) frame.displayScrim = !!frame.modal
      const curFontGen = typeof opts?.fontGeneration === 'function'
        ? opts.fontGeneration() : opts?.fontGeneration
      if (typeof opts?.resolveFont === 'function') {
        frame.resolveFont = opts.resolveFont
        frame.fontGeneration = curFontGen ?? 0
      }
      const sameFrame = !!frame.unchanged && prevFrame !== null && type !== ev.down && type !== ev.resize && prevPointerFocus === lastInputWasPointer && prevFontGen === frame.fontGeneration
      if (sameFrame) {
        lastInterleaved = prevInterleaved
      } else {
        paint(frame)
        sync(frame, type === ev.down)
      }
      updateCursor(frame)
      paintFieldInk(frame)
      opts.onFrame?.(frame, kind)
    } catch (err) {
      failRuntime(err, serial === 0)
      return null
    }
    if (tornDown || ui.dead) return null
    if (sendSeq !== mySeq) return lastFrame
    if (standaloneControls) {
      const state = frame.wakeup.kind === 'now' ? 'moving' : frame.wakeup.kind === 'at' ? 'waiting' : 'at rest'
      setText('counter', `${++serial} · ${state}`)
      setText('stats', `${frame.count} shapes · ${frame.runs.length} labels · ${frame.controls.length} HTML controls`)
    } else {
      ++serial
    }
    clearSchedule()
    if (frame.wakeup.kind === 'now') {
      if (isSuspended()) pendingWake = true
      else raf = requestAnimationFrame(() => { raf = 0; send() })
    } else if (frame.wakeup.kind === 'at') {
      const waitMs = clampTimeoutMs(frame.wakeup.deadline - performance.now())
      timer = setTimeout(() => { timer = 0; send() }, waitMs)
    }
    return frame
  }

  function repaintIfInterleaved() {
    if (!lastInterleaved || !lastFrame || tornDown || ui.dead || !(width > 0 && height > 0)) return
    try {
      paint(lastFrame)
    } catch (err) {
      failRuntime(err)
    }
  }

  // Reuses the same timestamp for the preceding `EV.move` and `EV.scroll` so `route_event_tick`
  // never injects a `Tick` between them; an unconsumed scroll leaves `FrameBuffers` untouched.
  function dispatchScroll(movePt, sx, sy, mods = 0) {
    const now = movePt ? performance.now() : lastStepNow
    if (movePt && !send(ev.move, 0, movePt[0], movePt[1], now)) return false
    if (tornDown || ui.dead) return false
    const before = !captureScroll && lastFrame ? frameDigest(lastFrame) : null
    const after = send(ev.scroll, mods, sx, sy, now)
    if (!after) return false
    if (after.unchanged) return captureScroll
    return captureScroll || (before !== null && frameDigest(after) !== before)
  }

  function resize() {
    cachedBox = null
    if (tornDown || ui.dead) return
    const nextW = posFinite(surface.clientWidth)
    const nextH = fixedHeight || posFinite(surface.clientHeight)
    const rawDpr = typeof devicePixelRatio === 'number' ? posFinite(devicePixelRatio) : 0
    const cssW = nextW
    const cssH = nextH
    const dispW = posFinite(surface.getBoundingClientRect().width) || cssW
    const dispH = posFinite(surface.getBoundingClientRect().height) || cssH
    const logicalW = posFinite(Number(surface.dataset?.logicalWidth)) || cssW
    const logicalH = fixedHeight || posFinite(Number(surface.dataset?.logicalHeight)) || cssH
    const nextViewX = logicalW > 0 ? dispW / logicalW : 1
    const nextViewY = logicalH > 0 ? dispH / logicalH : 1
    const zoom = Math.max(nextViewX, nextViewY)
    const cap = Math.min(8192 / Math.max(1, logicalW, logicalH),
      Math.sqrt(8388608 / Math.max(1, logicalW * logicalH)))
    const nextS = Math.min((rawDpr || 1) * zoom, cap)
    const nextBW = ((rawDpr || 1) * zoom <= cap) ? Math.max(1, Math.round(dispW * (rawDpr || 1))) : Math.max(1, Math.round(logicalW * nextS))
    const nextBH = ((rawDpr || 1) * zoom <= cap) ? Math.max(1, Math.round(dispH * (rawDpr || 1))) : Math.max(1, Math.round(logicalH * nextS))
    if (!logicalW || !logicalH || (logicalW === width && logicalH === height && nextS === scale &&
        nextViewX === viewX && nextViewY === viewY && nextBW === backW && nextBH === backH)) return
    width = logicalW
    height = logicalH
    scale = nextS
    viewX = nextViewX
    viewY = nextViewY
    backW = nextBW
    backH = nextBH
    for (const canvas of surface.querySelectorAll('canvas')) {
      canvas.width = nextBW
      canvas.height = nextBH
    }
    send(ev.resize, 0, Math.round(width * 16), Math.round(height * 16))
  }

  function readPoint(e) {
    const box = cachedBox ?? (cachedBox = surface.getBoundingClientRect())
    const bw = posFinite(box?.width)
    const bh = posFinite(box?.height)
    if (!bw || !bh) { cachedBox = null; return null }
    const x = Math.round(16 * (e.clientX - box.left) * width / bw)
    const y = Math.round(16 * (e.clientY - box.top) * height / bh)
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null
  }

  function point(type, e) {
    const pt = readPoint(e)
    if (!pt) return false
    send(type, 0, pt[0], pt[1])
    return true
  }

  try {
    const hasTabIndex = (typeof surface.getAttribute === 'function'
      ? surface.getAttribute('tabindex')
      : surface.attrs?.tabindex) != null
    const addAttrOnce = (node, name, val) => {
      const had = (typeof node.getAttribute === 'function' ? node.getAttribute(name) : node.attrs?.[name]) != null
      if (!had && typeof node.setAttribute === 'function') {
        node.setAttribute(name, val)
        cleanups.push(() => node.removeAttribute?.(name))
      }
    }
    if (!hasTabIndex && typeof surface.setAttribute === 'function') {
      surface.setAttribute('tabindex', '-1')
      cleanups.push(() => surface.removeAttribute?.('tabindex'))
    }
    addAttrOnce(back, 'aria-hidden', 'true')
    addAttrOnce(labelsEl, 'aria-hidden', 'true')
    for (const c of [access, accessOverlay]) {
      addAttrOnce(c, 'translate', 'no')
      if (c.classList && !c.classList.contains('notranslate')) {
        c.classList.add('notranslate')
        cleanups.push(() => c.classList.remove('notranslate'))
      }
    }
    const resolveFocusMode = (node, input, fromTab, ambiguous = false) => {
      const postBlur = blurredSinceInput
      blurredSinceInput = false
      if (postBlur && lastInputWasPointer
          && (fromTab || (!input && !ambiguous && isFocusVisible(node)))) {
        lastInputWasPointer = false
        syncKeyModeOnFocus = bloodPointerMode
      }
      return { pointerMode: lastInputWasPointer, postBlur }
    }
    sync = semantics(access, accessOverlay, send, (id, op, anchor, caret, text, basis) => {
      if (tornDown || ui.dead) return false
      lastFrame = null
      lastInterleaved = false
      try {
        const editNow = performance.now()
        const runEdit = () => ui.edit(editNow, id, op, anchor, caret, text, basis)
        const ok = typeof opts?.onEdit === 'function'
          ? !!opts.onEdit({ now: editNow, id, op, anchor, caret, text, basis }, runEdit)
          : runEdit()
        send()
        return ok
      } catch (err) {
        failRuntime(err)
        return false
      }
    }, () => lastInputWasPointer, resolveFocusMode, () => [viewX, viewY])
    setText('status', `Blood / Wasm / ${kind}`)
    setText('renderer', kind === 'WebGPU' ? 'WebGPU uses the shared WGSL shader' : 'Canvas 2D draws the shapes here')
    const onPointerUp = e => {
      if (pointer === null || pointer !== e.pointerId) return
      releasePointer()
      if (!point(ev.up, e)) send(ev.cancel)
    }
    const onPointerCancel = e => {
      if (pointer === null || e.pointerId !== pointer) return
      releasePointer()
      send(ev.cancel)
    }
    // Clear post-blur and pending-Tab state on any pointerdown (including outside #surface)
    // without forwarding external clicks to Blood.
    listen(window, 'pointerdown', () => {
      if (tornDown) return
      blurredSinceInput = false
      sync?.noteTab(false)
    }, { capture: true })
    listen(surface, 'pointerdown', e => {
      if (tornDown) return
      lastInputWasPointer = true
      blurredSinceInput = false
      sync?.noteTab(false)
      access.classList.add('pointer-focus')
      accessOverlay.classList.add('pointer-focus')
      if (pointer !== null || e.button !== 0 || !e.isPrimary) return
      if (isInputElement(e.target)) {
        const prevParent = e.target.parentNode
        if (point(ev.down, e)) send(ev.cancel)
        // Moving an input from #access to #access-overlay during pointerdown makes Chromium
        // target the compatibility mousedown at the old parent and steal focus to #surface.
        if (e.target.parentNode !== prevParent) e.preventDefault()
        return
      }
      e.preventDefault()
      const pt = readPoint(e)
      if (!pt) return
      let captured = false
      if (typeof surface.setPointerCapture === 'function') {
        try {
          surface.setPointerCapture(e.pointerId)
          captured = true
        } catch {}
      }
      pointer = e.pointerId
      pointerCaptured = captured
      if (!captured) {
        const capture = { capture: true }
        window.addEventListener('pointerup', onPointerUp, capture)
        window.addEventListener('pointercancel', onPointerCancel, capture)
        detachWindowPointer = () => {
          window.removeEventListener('pointerup', onPointerUp, capture)
          window.removeEventListener('pointercancel', onPointerCancel, capture)
        }
      }
      const frame = send(ev.down, 0, pt[0], pt[1])
      if (frame && !tornDown && !access.contains(e.target) && !accessOverlay.contains(e.target)
          && (!frame.focus || (!access.contains(document.activeElement) && !accessOverlay.contains(document.activeElement)))
          && document.activeElement !== surface) {
        sync?.focusEl(surface, true)
      }
    })
    let pendingMove = null, moveRaf = 0, lastMoveNow = 0
    const cancelMove = () => {
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0 }
      pendingMove = null
    }
    const flushMove = () => {
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0 }
      if (!pendingMove || tornDown || ui.dead) { pendingMove = null; return }
      const pt = pendingMove
      pendingMove = null
      lastMoveNow = performance.now()
      send(ev.move, 0, pt[0], pt[1])
    }
    cleanups.push(cancelMove)
    listen(surface, 'pointerdown', flushMove, { capture: true })
    listen(surface, 'pointerup', flushMove, { capture: true })
    listen(surface, 'wheel', flushMove, { capture: true, passive: true })
    listen(surface, 'pointermove', e => {
      const pt = readPoint(e)
      if (!pt) return
      lastPointerLx = pt[0] / 16
      lastPointerLy = pt[1] / 16
      if (isInputElement(e.target)) { cancelMove(); updateCursor(lastFrame); return }
      if (e.isPrimary && (pointer === null || e.pointerId === pointer)) {
        const now = performance.now()
        if (!moveRaf && now - lastMoveNow >= 15) {
          lastMoveNow = now
          send(ev.move, 0, pt[0], pt[1])
        } else {
          pendingMove = pt
          if (!moveRaf) moveRaf = requestAnimationFrame(flushMove)
        }
      } else {
        updateCursor(lastFrame)
      }
    })
    listen(surface, 'pointerup', onPointerUp)
    listen(surface, 'pointerleave', () => {
      cancelMove()
      lastPointerLx = lastPointerLy = null
      if (appliedCursor) { appliedCursor = ''; surface.style.cursor = '' }
      if (pointer === null) send(ev.move, 0, -16, -16)
    })
    listen(surface, 'lostpointercapture', onPointerCancel)
    listen(surface, 'pointercancel', onPointerCancel)
    let wheelRemX = 0, wheelRemY = 0, wheelFracX = 0, wheelFracY = 0
    let wheelRaf = 0, wheelLastNow = 0, lastWheelTs = 0, wheelPt = [0, 0], wheelMods = 0
    const stopWheelSmooth = () => {
      if (wheelRaf) { cancelAnimationFrame(wheelRaf); wheelRaf = 0 }
      wheelRemX = wheelRemY = wheelFracX = wheelFracY = 0
    }
    cleanups.push(stopWheelSmooth)
    const tickWheelSmooth = now => {
      wheelRaf = 0
      if (tornDown || ui.dead) { stopWheelSmooth(); return }
      const dt = Math.min(32, Math.max(1, wheelLastNow ? now - wheelLastNow : 16.6667))
      wheelLastNow = now
      const alpha = 1 - Math.exp(-dt / 55)
      const stepX = Math.abs(wheelRemX) < 0.35 ? wheelRemX : wheelRemX * alpha
      const stepY = Math.abs(wheelRemY) < 0.35 ? wheelRemY : wheelRemY * alpha
      const rawSx = stepX * 16 + wheelFracX
      const rawSy = stepY * 16 + wheelFracY
      const sx = clampI32(Math.trunc(rawSx))
      const sy = clampI32(Math.trunc(rawSy))
      wheelFracX = rawSx - sx
      wheelFracY = rawSy - sy
      wheelRemX -= sx / 16
      wheelRemY -= sy / 16
      if (sx !== 0 || sy !== 0) {
        if (!dispatchScroll(wheelPt, sx, sy, wheelMods)) { stopWheelSmooth(); return }
      }
      if (Math.abs(wheelRemX) >= 0.06 || Math.abs(wheelRemY) >= 0.06) {
        wheelRaf = requestAnimationFrame(tickWheelSmooth)
      } else {
        stopWheelSmooth()
      }
    }
    listen(surface, 'pointerdown', stopWheelSmooth, { capture: true })
    listen(surface, 'wheel', e => {
      if (tornDown || ui.dead || e.defaultPrevented || e.ctrlKey || e.metaKey) return
      if (!Number.isFinite(e.deltaX) || !Number.isFinite(e.deltaY)) return
      const mult = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? (height || 600) : 1
      // EV_SCROLL uses content-motion sign (+a content right, +b content down); DOM wheel is viewport-offset.
      const dx = -e.deltaX * mult
      const dy = -e.deltaY * mult
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
      if (dx === 0 && dy === 0) return
      const pt = readPoint(e)
      // Charts zoom on Option or Alt with the wheel. Control and Command stay with the browser's page zoom.
      const mods = e.altKey ? 4 : 0
      if (mods !== wheelMods) stopWheelSmooth()
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      const policy = opts?.scrollBehavior ?? lastFrame?.scrollBehavior ?? 'smooth'
      const gap = e.timeStamp - lastWheelTs
      lastWheelTs = e.timeStamp
      const discrete = policy !== 'instant' && !reduced && (
        e.deltaMode !== 0 ||
        (e.deltaX === 0 && Math.abs(e.deltaY) >= 40 && (gap > 32 || Math.abs(e.deltaY) % 40 === 0 || Math.abs(e.deltaY) % 50 === 0))
      )
      if (!discrete) {
        stopWheelSmooth()
        const sx = clampI32(dx * 16), sy = clampI32(dy * 16)
        if ((sx !== 0 || sy !== 0) && dispatchScroll(pt, sx, sy, mods)) e.preventDefault()
        return
      }
      if (wheelRemY !== 0 && Math.sign(dy) !== Math.sign(wheelRemY)) { wheelRemY = 0; wheelFracY = 0 }
      if (wheelRemX !== 0 && Math.sign(dx) !== Math.sign(wheelRemX)) { wheelRemX = 0; wheelFracX = 0 }
      const firstDx = dx === 0 ? 0 : Math.sign(dx) * Math.min(Math.abs(dx), Math.max(1, Math.abs(dx) * 0.18))
      const firstDy = dy === 0 ? 0 : Math.sign(dy) * Math.min(Math.abs(dy), Math.max(1, Math.abs(dy) * 0.18))
      const fsx = clampI32(Math.round(firstDx * 16)), fsy = clampI32(Math.round(firstDy * 16))
      if (!dispatchScroll(pt, fsx, fsy, mods)) { stopWheelSmooth(); return }
      e.preventDefault()
      wheelPt = pt
      wheelMods = mods
      wheelRemX += dx - fsx / 16
      wheelRemY += dy - fsy / 16
      if (!wheelRaf && (Math.abs(wheelRemX) >= 0.06 || Math.abs(wheelRemY) >= 0.06)) {
        wheelLastNow = performance.now()
        wheelRaf = requestAnimationFrame(tickWheelSmooth)
      }
    }, { passive: false })
    const isRootTarget = node => !node || node === window || node === document
      || (document.body != null && node === document.body)
      || (document.documentElement != null && node === document.documentElement)
    const inSurface = node => !!node && (surface.contains(node) || access.contains(node) || accessOverlay.contains(node))
    listen(window, 'keydown', e => {
      if (tornDown || ui.dead) return
      const noMod = !e.metaKey && !e.ctrlKey && !e.altKey
      const isTab = noMod && !e.isComposing && !e.defaultPrevented && e.key === 'Tab'
        && e.keyCode !== 229 && !isNodeComposing(e.target)
      sync?.noteTab(isTab ? e : false)
      let needKeyModeSync = false
      if (noMod && !e.isComposing && !e.defaultPrevented && (e.key === 'Tab' || (!isTextTarget(e.target) && isNavKey(e.key)))) {
        needKeyModeSync = lastInputWasPointer || bloodPointerMode
        lastInputWasPointer = false
        blurredSinceInput = false
        access.classList.remove('pointer-focus')
        accessOverlay.classList.remove('pointer-focus')
      }
      const syncKeyMode = () => {
        if (needKeyModeSync && !tornDown && !ui.dead) {
          needKeyModeSync = false
          send(ev.key, 0, 0)
        }
      }
      if (e.defaultPrevented || !noMod || e.isComposing) return
      if (isTextTarget(e.target)) {
        if (isNodeComposing(e.target) || e.keyCode === 229) return
        if (inSurface(e.target) && isInputElement(e.target) && e.target.tagName !== 'TEXTAREA' && ['ArrowDown','ArrowUp','Enter'].includes(e.key)) {
          e.preventDefault()
          send(ev.key, e.shiftKey ? 2 : 0, keyCode(e.key))
          return
        }
        syncKeyMode()
        return
      }
      if (e.key === 'PageDown' || e.key === 'PageUp') {
        syncKeyMode()
        if (e.shiftKey) return
        const active = document.activeElement
        if (active && !isRootTarget(active) && !inSurface(active)) return
        if (!inSurface(e.target) && !(captureScroll && isRootTarget(e.target))) return
        // PageDown scrolls the viewport down -> negative EV_SCROLL content-motion delta.
        const delta = (e.key === 'PageDown' ? -1 : 1) * Math.round((height || 600) * 0.85)
        const sy = clampI32(delta * 16)
        if (sy === 0) return
        if (dispatchScroll([Math.round(width * 8), Math.round(height * 8)], 0, sy)) {
          e.preventDefault()
        }
        return
      }
      if (access.contains(e.target) || accessOverlay.contains(e.target)) { syncKeyMode(); return }
      const active = document.activeElement
      const targetIn = inSurface(e.target)
      const activeIn = inSurface(active)
      const hasOverlay = [...accessOverlay.children].some(ch => ch.dataset?.offscreen !== '1')
      const escapeOverlay = e.key === 'Escape' && hasOverlay
      const ownsKeys = (targetIn || ((captureScroll || escapeOverlay) && isRootTarget(e.target)))
        && (!active || activeIn || ((captureScroll || escapeOverlay) && isRootTarget(active)))
        && (targetIn || !isInteractiveOutside(e.target))
        && (!active || activeIn || !isInteractiveOutside(active))
      if (!ownsKeys) { syncKeyMode(); return }
      if (e.key === 'Escape') {
        e.preventDefault()
        if (!e.repeat) send(ev.key, e.shiftKey ? 2 : 0, 27)
        else syncKeyMode()
      } else if (typeof e.key === 'string' && e.key.length === 1) {
        e.preventDefault()
        if (!e.repeat) send(ev.key, e.shiftKey ? 2 : 0, e.key.codePointAt(0))
        else syncKeyMode()
      } else {
        syncKeyMode()
      }
    })
    listen(window, 'blur', () => {
      cancelMove()
      lastPointerLx = lastPointerLy = null
      if (appliedCursor) { appliedCursor = ''; surface.style.cursor = '' }
      stopWheelSmooth()
      sync?.noteTab(false)
      releasePointer()
      send(ev.cancel)
      blurredSinceInput = true
    })
    observer = new ResizeObserver(resize)
    observer.observe(surface)
    listen(window, 'resize', resize)
    listen(window, 'pagehide', e => {
      if (e.persisted) return
      teardown()
    })
    if (standaloneControls) {
      listen(el('back-toggle'), 'change', e => {
        showShapes = !!e.target.checked
        applyShapesVis()
        repaintIfInterleaved()
      })
      listen(el('labels-toggle'), 'change', e => {
        showLabels = !!e.target.checked
        applyLabelsVis()
        repaintIfInterleaved()
      })
      showShapes = el('back-toggle')?.checked !== false
      showLabels = el('labels-toggle')?.checked !== false
      listen(el('inspect'), 'change', e => {
        access.classList.toggle('inspect', e.target.checked)
        accessOverlay.classList.toggle('inspect', e.target.checked)
      })
    }
    teardown.announce = announcer.announce
    teardown.surface = surface
    teardown.resize = resize
    teardown.setPaused = next => {
      const want = !!next
      if (paused === want) return
      paused = want
      if (paused) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; pendingWake = true }
      } else if (pendingWake && !isSuspended() && !tornDown && !ui.dead) {
        pendingWake = false
        send()
      }
    }
    if (typeof document !== 'undefined') {
      listen(document, 'visibilitychange', () => {
        if (isSuspended()) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; pendingWake = true }
        } else if (pendingWake && !tornDown && !ui.dead) {
          pendingWake = false
          send()
        }
      })
    }
    listen(window, 'scroll', invalidateBox, { capture: true, passive: true })
    listen(surface, 'pointerenter', invalidateBox)
    teardown.repaint = () => {
      if (tornDown || ui.dead || !lastFrame || !(width > 0 && height > 0)) return
      try { paint(lastFrame) } catch (err) { failRuntime(err) }
    }
    if (typeof opts?.onTeardown === 'function') cleanups.push(() => opts.onTeardown())
    opts?.onStart?.({ ui, teardown, surface, send, ev, cleanups, bytes, kind, stopWheelSmooth, inSurface, listen })
    if (!showShapes) applyShapesVis()
    if (!showLabels) applyLabelsVis()
    resize()
    return teardown
  } catch (err) {
    teardown()
    throw err
  }
}

function fail(err) {
  setText('status', 'Preview unavailable')
  const errEl = el('error')
  if (errEl) {
    errEl.hidden = false
    errEl.textContent = err?.message ?? String(err)
  }
}


