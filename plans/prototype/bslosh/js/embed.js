/**
 * `mountBslosh`: the embed API for Brightwick (plans/bslosh.md §6.8, card `tuner-embed`).
 *
 * The heavy lifting is `mount` from `web/src/wasm.ts`: one wasm arena, the §6.3 frame sequence and
 * the six-draw renderer loop. This file owns what a host page needs around it — option
 * normalisation, a stable handle and one explicit look-write path — and it never re-implements a
 * pass, a shader or an arena.
 *
 * Idle policy, honestly: `startLoop` in `web/src/ssfr.ts` (driven by `wasm.ts`) already pauses on
 * `visibilitychange` (so `document.hidden` stops the loop), on a canvas scrolled out of view, for
 * 120 ms after the last scroll event, and it draws exactly one static frame and starts no loop under
 * `prefers-reduced-motion`. The `pauseOnScroll` option therefore selects the documented behaviour
 * rather than bolting on a second one; the embed layer cannot reach that loop, so it cannot turn the
 * built-in pause off (`wasm.ts` owns it).
 */
import { DEFAULT_PALETTE, paletteNames } from './ssfr.js';
import { mount } from './wasm.js';
const MAX_COUNT = 2048;
const DEFAULT_COUNT = 864;
const DEFAULT_QUIET_LEFT = 0.35;
const MAX_PRESET = 3;
function clamp(value, lo, hi, fallback) {
    if (!Number.isFinite(value)) {
        return fallback;
    }
    return Math.min(hi, Math.max(lo, value));
}
/** The page's own mount handle, if a later card exposes the renderer on it. */
function pageLookSink() {
    const page = window.bslosh;
    const sink = page?.setLook;
    return typeof sink === 'function' ? sink.bind(page) : null;
}
/**
 * Mounts the fluid on `canvas` and returns the embed handle.
 *
 * `ready` resolves after the first frame, exactly like `mount`'s promise, so a capture never races
 * the loop. Under `prefers-reduced-motion` that first frame is the only frame.
 */
export function mountBslosh(canvas, options = {}) {
    const preset = clamp(options.preset ?? 0, 0, MAX_PRESET, 0);
    const count = clamp(options.count ?? DEFAULT_COUNT, 1, MAX_COUNT, DEFAULT_COUNT);
    const requested = options.palette ?? DEFAULT_PALETTE;
    const palette = paletteNames().includes(requested) ? requested : DEFAULT_PALETTE;
    const quietLeft = clamp(options.quietLeft ?? DEFAULT_QUIET_LEFT, 0, 1, DEFAULT_QUIET_LEFT);
    const pauseOnScroll = options.pauseOnScroll !== false;
    if (!pauseOnScroll) {
        // Honest refusal instead of a fake switch: the loop that would need unpausing lives in
        // `wasm.ts`, which this card does not own.
        console.warn('bslosh embed: the renderer always pauses on scroll for 120 ms; pauseOnScroll=false cannot reach that loop');
    }
    const mounted = mount(canvas, { preset, count, palette, quietLeft: quietLeft });
    return {
        ready: mounted.ready,
        drawCalls: () => mounted.drawCalls(),
        frames: () => mounted.frames(),
        stop() {
            mounted.stop();
        },
        setLook(look) {
            const sink = pageLookSink();
            if (!sink) {
                return {
                    ok: false,
                    reason: 'the running renderer is not reachable from the page: web/src/wasm.ts owns the mount handle',
                };
            }
            sink(look);
            return { ok: true };
        },
    };
}
