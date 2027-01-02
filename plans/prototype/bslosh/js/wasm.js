/**
 * WebGL2 mount for a `bsloshcore` wasm module (plans/bslosh.md §6.3, docs/wasm-abi.md).
 *
 * `mount(canvas, options)` fetches `./bslosh.wasm`, winds the arena with exactly one
 * `memory.grow`, drives the §6.3 sequence per frame (`bslosh_step` -> optional `bslosh_project` ->
 * `bslosh_render` -> one `bufferSubData` -> six render passes), and exposes the structural
 * `drawCalls` counter the capture and the done-check read.
 *
 * The renderer itself lives in `web/src/ssfr.ts`; the GLSL in `web/src/shaders.ts`.
 */
import { DEFAULT_PALETTE, SsfrRenderer, paletteNames, startLoop } from './ssfr.js';
const ABI_VERSION = 1;
const RENDER_STRIDE_FLOATS = 8;
const RENDER_STRIDE_BYTES = RENDER_STRIDE_FLOATS * 4;
const DEFAULT_COUNT = 864;
const MAX_COUNT = 2048;
const SEED = 12345;
const DPR_CAP = 1.75;
/** Presets that stand on the floor AABB: `hand_sandbox` and `pour_stream` (§6.7). */
const FLOOR_PRESETS = new Set([1, 2]);
/** The 18 §6.3 params, in the order `bslosh_apply_preset` writes them. */
const PARAM_NAMES = [
    'count', 'h', 'rho0', 'k', 'k_near', 'sigma', 'beta', 'xsph', 'spray_frac',
    'max_disp', 'max_speed', 'gravity_y', 'spine_ax', 'spine_ay', 'spine_bx',
    'spine_by', 'flank_ax', 'flank_ay',
];
const EMPTY_PARAMS = new Float32Array(0);
/** Clamp one live param write so the engine never traps on a bar value. */
function clampParam(name, value, live) {
    const index = PARAM_NAMES.indexOf(name);
    if (index < 0) {
        return { ok: false, reason: `unknown param "${name}"` };
    }
    if (!Number.isFinite(value)) {
        return { ok: false, reason: `${name} must be finite` };
    }
    switch (name) {
        case 'count':
            return value >= 1 && value <= live
                ? { ok: true, value: Math.round(value) }
                : { ok: false, reason: `count must be 1..${live}` };
        case 'h':
        case 'rho0':
        case 'max_disp':
        case 'max_speed':
            return value > 0 ? { ok: true, value } : { ok: false, reason: `${name} must be > 0` };
        case 'spray_frac':
            return value >= 0 && value <= 1 ? { ok: true, value } : { ok: false, reason: 'spray_frac must be 0..1' };
        case 'k':
        case 'k_near':
        case 'sigma':
        case 'beta':
        case 'xsph':
            return value >= 0 ? { ok: true, value } : { ok: false, reason: `${name} must be >= 0` };
        default:
            return { ok: true, value };
    }
}
const u32 = (value) => value >>> 0;
function queryInt(search, name, fallback) {
    const raw = search.get(name);
    if (raw === null) {
        return fallback;
    }
    const value = Number.parseInt(raw, 10);
    return Number.isFinite(value) ? value : fallback;
}
function resolveOptions(options) {
    let search;
    try {
        search = new URLSearchParams(window.location.search);
    }
    catch {
        search = new URLSearchParams();
    }
    const preset = Math.max(0, Math.min(3, options.preset ?? queryInt(search, 'preset', 0)));
    const count = Math.max(1, Math.min(MAX_COUNT, options.count ?? queryInt(search, 'count', DEFAULT_COUNT)));
    const requested = options.palette ?? search.get('palette') ?? DEFAULT_PALETTE;
    const palette = paletteNames().includes(requested) ? requested : DEFAULT_PALETTE;
    const packed = options.packed ?? search.get('packed') === '1';
    return { preset, count, palette, quietLeft: options.quietLeft, bloom: options.bloom, packed };
}
/** Structural counter: only draws made between `beginFrame` and `endFrame` are counted. */
function createSink(gl) {
    let frameCalls = 0;
    let lastFrame = 0;
    let open = false;
    const sink = {
        beginFrame() {
            frameCalls = 0;
            open = true;
        },
        endFrame() {
            lastFrame = frameCalls;
            open = false;
        },
        drawArrays(mode, first, count) {
            if (open) {
                frameCalls += 1;
            }
            gl.drawArrays(mode, first, count);
        },
        drawArraysInstanced(mode, first, count, instances) {
            if (open) {
                frameCalls += 1;
            }
            gl.drawArraysInstanced(mode, first, count, instances);
        },
    };
    return { sink, count: () => lastFrame };
}
/**
 * Wraps the §6.3 arena. One `memory.grow`, then every view is re-read from the grown
 * `memory.buffer`, offsets are 4-byte element offsets, and every `u32` result goes through `>>> 0`.
 */
function windArena(exports, n, preset) {
    const memory = exports.memory;
    const stateLen = u32(exports.bslosh_state_len(n));
    const cellsLen = u32(exports.bslosh_cells_len(n, preset));
    const paramsLen = u32(exports.bslosh_param_count());
    const viewLen = u32(exports.bslosh_stride()) / 4 * n;
    if (viewLen !== RENDER_STRIDE_FLOATS * n) {
        throw new Error(`bslosh: render view is ${viewLen} floats, expected ${RENDER_STRIDE_FLOATS * n}`);
    }
    if (stateLen === 0 || cellsLen === 0 || paramsLen === 0) {
        throw new Error('bslosh: the module reported an empty arena');
    }
    const base = memory.buffer.byteLength;
    const offsets = {
        state: 0,
        scratch: 0,
        cells: 0,
        params: 0,
        view: 0,
    };
    offsets.scratch = offsets.state + stateLen * 4;
    offsets.cells = offsets.scratch + stateLen * 4;
    offsets.params = offsets.cells + cellsLen * 4;
    offsets.view = offsets.params + paramsLen * 4;
    const needBytes = stateLen * 2 * 4 + cellsLen * 4 + paramsLen * 4 + viewLen * 4;
    const pages = Math.ceil(needBytes / 65536);
    memory.grow(pages);
    const state = new Float32Array(memory.buffer, base + offsets.state, stateLen);
    const scratch = new Float32Array(memory.buffer, base + offsets.scratch, stateLen);
    const cells = new Uint32Array(memory.buffer, base + offsets.cells, cellsLen);
    const params = new Float32Array(memory.buffer, base + offsets.params, paramsLen);
    const view = new Float32Array(memory.buffer, base + offsets.view, viewLen);
    return {
        base,
        state,
        scratch,
        cells,
        params,
        view,
        statePtr: base + offsets.state,
        stateLen,
        scratchPtr: base + offsets.scratch,
        cellsPtr: base + offsets.cells,
        cellsLen,
        paramsPtr: base + offsets.params,
        paramsLen,
        viewPtr: base + offsets.view,
        viewLen,
    };
}
async function boot(canvas, options, stats) {
    const host = resolveOptions(options);
    const response = await fetch('./bslosh.wasm');
    if (!response.ok) {
        throw new Error(`bslosh: ./bslosh.wasm answered ${response.status}; run "node scripts/build.mjs"`);
    }
    const bytes = await response.arrayBuffer();
    const module = await WebAssembly.instantiate(bytes, {});
    const exports = module.instance.exports;
    exports.__wasm_call_ctors?.();
    if (u32(exports.bslosh_version()) !== ABI_VERSION) {
        throw new Error(`bslosh: ABI revision ${u32(exports.bslosh_version())}, expected ${ABI_VERSION}`);
    }
    if (u32(exports.bslosh_stride()) !== RENDER_STRIDE_BYTES) {
        throw new Error(`bslosh: render stride ${u32(exports.bslosh_stride())}, expected ${RENDER_STRIDE_BYTES}`);
    }
    const n = host.count;
    const arena = windArena(exports, n, host.preset);
    stats.arena = arena;
    stats.live = n;
    exports.bslosh_apply_preset(arena.paramsPtr, arena.paramsLen, host.preset);
    // The host owns the live count: never seed more drops than the arena holds (§6.3).
    const presetCount = arena.params[0];
    if (Number.isFinite(presetCount)) {
        arena.params[0] = Math.min(presetCount, n);
    }
    const seeded = u32(exports.bslosh_reset(arena.statePtr, arena.stateLen, arena.paramsPtr, arena.paramsLen, n, SEED));
    if (seeded !== n) {
        throw new Error(`bslosh: bslosh_reset seeded ${seeded} of ${n} drops`);
    }
    const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
    });
    if (!gl) {
        throw new Error('bslosh: WebGL2 is unavailable in this browser');
    }
    // G3: float targets when `EXT_color_buffer_float` is present, packed RGBA8 otherwise.
    // `?packed=1` forces the fallback so it stays exercised.
    const floatTargets = !host.packed && gl.getExtension('EXT_color_buffer_float') !== null;
    const { sink, count: drawCount } = createSink(gl);
    stats.lastDrawCalls = drawCount;
    const rendererOptions = {
        count: n,
        floatTargets,
        palette: host.palette,
        quietLeft: host.quietLeft,
        bloom: host.bloom,
    };
    let renderer = new SsfrRenderer(gl, canvas, sink, rendererOptions);
    // DPR cap 1.75, then the dynamic resolution scale the loop may step down.
    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
        const scale = renderer.resolutionScale();
        const cssWidth = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
        const cssHeight = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
        const width = Math.max(1, Math.round(cssWidth * dpr * scale));
        const height = Math.max(1, Math.round(cssHeight * dpr * scale));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
    };
    window.addEventListener('resize', resize);
    resize();
    const runFrame = (dt) => {
        resize();
        exports.bslosh_step(arena.statePtr, arena.stateLen, arena.scratchPtr, arena.stateLen, arena.cellsPtr, arena.cellsLen, arena.paramsPtr, arena.paramsLen, n, dt);
        if (FLOOR_PRESETS.has(host.preset)) {
            exports.bslosh_project(arena.statePtr, arena.stateLen, n, -2, -1, -2, 2, 0.05, 2, 0, 1, 0, 0, 0, 0, 0, 0);
        }
        exports.bslosh_render(arena.statePtr, arena.stateLen, arena.viewPtr, arena.viewLen, n);
        renderer.upload(arena.view);
        renderer.draw(performance.now() / 1000);
        stats.frames += 1;
    };
    // The bar can re-tune the look in place; the renderer is reassigned on a context restore, so
    // the closure reads the live `renderer` binding rather than a captured instance.
    stats.look = (look) => {
        try {
            renderer.setLook(look);
            runFrame(1 / 60);
            return { ok: true, reason: '' };
        }
        catch (error) {
            return { ok: false, reason: `look write failed: ${error.message}` };
        }
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.matchMedia('(pointer: coarse)').matches;
    // First frame before `ready` resolves, so a capture never races the loop.
    runFrame(1 / 60);
    if (!reducedMotion) {
        stats.handle = startLoop(canvas, {
            frame: runFrame,
            setResolutionScale: (scale) => {
                renderer.setResolutionScale(scale);
                resize();
            },
            rebuild: () => {
                // A lost context invalidates every GL object, and a restore drops the enabled
                // extensions with it: probe `EXT_color_buffer_float` again before choosing formats.
                // Build a fresh renderer on the live context rather than reusing dead handles.
                renderer = new SsfrRenderer(gl, canvas, sink, {
                    ...rendererOptions,
                    floatTargets: !host.packed && gl.getExtension('EXT_color_buffer_float') !== null,
                });
                resize();
                runFrame(1 / 60);
            },
        }, { mobile });
    }
}
export function mount(canvas, options = {}) {
    const stats = {
        lastDrawCalls: () => 0,
        frames: 0,
        handle: null,
        arena: null,
        live: 0,
        look: null,
    };
    const ready = boot(canvas, options, stats);
    return {
        ready,
        drawCalls: () => stats.lastDrawCalls(),
        frames: () => stats.frames,
        get params() {
            return stats.arena?.params ?? EMPTY_PARAMS;
        },
        setParams(name, value) {
            const arena = stats.arena;
            if (arena === null) {
                return { ok: false, reason: 'the arena is not ready' };
            }
            const clamped = clampParam(name, value, stats.live);
            if (!clamped.ok) {
                return clamped;
            }
            arena.params[PARAM_NAMES.indexOf(name)] = clamped.value;
            return { ok: true, reason: '' };
        },
        setLook(look) {
            if (stats.look === null) {
                return { ok: false, reason: 'the renderer is not ready' };
            }
            return stats.look(look);
        },
        stop() {
            stats.handle?.stop();
            stats.handle = null;
        },
    };
}
