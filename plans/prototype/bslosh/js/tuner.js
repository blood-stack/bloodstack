/**
 * The live tuning bar (plans/bslosh.md §6.3 slot order, §6.7 presets, §6.8 renderer knobs; card
 * `tuner-embed`).
 *
 * `web/index.html` imports this module unless `?tune=0`; the module self-registers, builds a
 * `[data-tuner]` bar, opens it when `?tune=1` and toggles it on `T`.
 *
 * Every write passes `checkParam` / `checkLook` first: a value the contract refuses is put back to
 * the previous one and the bar prints the reason. Accepted values go into the page's params
 * `Float32Array` when the mount exposes one, otherwise into `window.bslosh.setParams(name, value)`
 * when the page defines it, and otherwise only into the bar's own mirror — with the caption saying
 * which of the three it is, so nobody has to guess. Copy Preset always emits the full artifact
 * (JSON plus the `bsloshcore.Params` literal plus the look literal), so a bar-only value is still
 * usable.
 */
import { DEFAULT_PALETTE, paletteNames } from './ssfr.js';
/** §6.3 slot order, `count,h,rho0,k,k_near,sigma,beta,xsph,spray_frac,max_disp,max_speed,gravity_y,spine_ax,spine_ay,spine_bx,spine_by,flank_ax,flank_ay`. */
const PARAM_SPECS = [
    { name: 'count', min: 1, max: 2048, step: 1 },
    { name: 'h', min: 0.01, max: 0.2, step: 0.001 },
    { name: 'rho0', min: 1, max: 16, step: 0.1 },
    { name: 'k', min: 0, max: 0.1, step: 0.001 },
    { name: 'k_near', min: 0, max: 0.2, step: 0.001 },
    { name: 'sigma', min: 0, max: 0.1, step: 0.001 },
    { name: 'beta', min: 0, max: 0.05, step: 0.001 },
    { name: 'xsph', min: 0, max: 0.1, step: 0.001 },
    { name: 'spray_frac', min: 0, max: 1, step: 0.01 },
    { name: 'max_disp', min: 0.001, max: 0.1, step: 0.001 },
    { name: 'max_speed', min: 0.1, max: 10, step: 0.1 },
    { name: 'gravity_y', min: -1, max: 0.5, step: 0.01 },
    // The §6.7 spine and flank segments are image coords, so `1.5` covers `spine B` at the top edge.
    { name: 'spine_ax', min: -1, max: 1.5, step: 0.01 },
    { name: 'spine_ay', min: -1, max: 1.5, step: 0.01 },
    { name: 'spine_bx', min: -1, max: 1.5, step: 0.01 },
    { name: 'spine_by', min: -1, max: 1.5, step: 0.01 },
    { name: 'flank_ax', min: -1, max: 1.5, step: 0.01 },
    { name: 'flank_ay', min: -1, max: 1.5, step: 0.01 },
];
const PARAM_COUNT = PARAM_SPECS.length;
const MAX_COUNT = 2048;
const DEFAULT_COUNT = 864;
const MIN_FILM_NM = 180;
const MAX_FILM_NM = 520;
const MAX_AMBER_BOOST = 4;
const MAX_QUIET_LEFT = 1;
/** The four shipped looks, ordered as their preset index (§6.7). */
const PRESET_NAMES = ['c4d_plume', 'hand_sandbox', 'pour_stream', 'splash_basin'];
/** Look defaults, copied from `RendererOptions` in `web/src/ssfr.ts` (§6.8), not from a guess. */
const LOOK_DEFAULTS = {
    filmMin: 180,
    filmMax: 520,
    amberBoost: 1,
    quietLeft: 0.35,
    palette: DEFAULT_PALETTE,
};
const reducedMotion = () => {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    catch {
        return false;
    }
};
function pageHandle() {
    const page = window.bslosh;
    return page ?? null;
}
function routeFor() {
    const page = pageHandle();
    if (page?.params instanceof Float32Array) {
        return 'arena';
    }
    if (typeof page?.setParams === 'function') {
        return 'setParams';
    }
    return 'local';
}
function routeLabel(route) {
    if (route === 'arena') {
        return 'live: mount params view';
    }
    if (route === 'setParams') {
        return 'live: window.bslosh.setParams';
    }
    return 'bar only: the mount exposes no params view';
}
function clamp(value, lo, hi) {
    return Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : lo;
}
function parseNumber(raw, fallback) {
    if (raw === null) {
        return fallback;
    }
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) ? value : fallback;
}
function formatNumber(value) {
    if (!Number.isFinite(value)) {
        return 'n/a';
    }
    return String(Number(value.toFixed(4)));
}
/** A fixed-point literal Blood accepts as `f32`, e.g. `864.000` or `-0.150`. */
function bloodFloat(value) {
    return Number.isFinite(value) ? value.toFixed(3) : '0.000';
}
/** `low..high` for the status line, printed at slider precision. */
function rangeText(lo, hi) {
    return `${formatNumber(lo)}..${formatNumber(hi)}`;
}
/** Contract gate for one §6.3 slot: `count` in `1..n`, every other slot inside its own range. */
function checkParam(spec, raw, arenaCount) {
    if (!Number.isFinite(raw)) {
        return { ok: false, value: NaN, reason: `${spec.name} is not a number` };
    }
    const lo = spec.name === 'count' ? 1 : spec.min;
    const hi = spec.name === 'count' ? Math.min(MAX_COUNT, arenaCount) : spec.max;
    if (raw < lo || raw > hi) {
        return { ok: false, value: raw, reason: `${spec.name} ${formatNumber(raw)} is outside ${rangeText(lo, hi)}` };
    }
    // The contract's hard gates, stated separately so the message names the rule, not the slider.
    if (spec.name === 'h' && raw <= 0) {
        return { ok: false, value: raw, reason: 'h must stay above 0' };
    }
    if (spec.name === 'spray_frac' && (raw < 0 || raw > 1)) {
        return { ok: false, value: raw, reason: 'spray_frac must stay in 0..1' };
    }
    if ((spec.name === 'max_disp' || spec.name === 'max_speed') && raw <= 0) {
        return { ok: false, value: raw, reason: `${spec.name} must stay above 0` };
    }
    return { ok: true, value: raw };
}
/** Contract gate for one look knob: film inside `180..520` with `min <= max`. */
function checkLook(state, name, raw) {
    if (!Number.isFinite(raw)) {
        return { ok: false, value: NaN, reason: `${name} is not a number` };
    }
    if (name === 'film_nm_min' || name === 'film_nm_max') {
        if (raw < MIN_FILM_NM || raw > MAX_FILM_NM) {
            return {
                ok: false,
                value: raw,
                reason: `${name} ${formatNumber(raw)} is outside ${MIN_FILM_NM}..${MAX_FILM_NM} nm`,
            };
        }
        const other = name === 'film_nm_min' ? state.look.filmMax : state.look.filmMin;
        if (name === 'film_nm_min' && raw > other) {
            return { ok: false, value: raw, reason: `film_nm_min ${formatNumber(raw)} is above film_nm_max ${formatNumber(other)}` };
        }
        if (name === 'film_nm_max' && raw < other) {
            return { ok: false, value: raw, reason: `film_nm_max ${formatNumber(raw)} is below film_nm_min ${formatNumber(other)}` };
        }
        return { ok: true, value: raw };
    }
    if (name === 'amber_boost') {
        if (raw < 0 || raw > MAX_AMBER_BOOST) {
            return { ok: false, value: raw, reason: `amber_boost ${formatNumber(raw)} is outside 0..${MAX_AMBER_BOOST}` };
        }
        return { ok: true, value: raw };
    }
    if (name === 'quiet_left') {
        if (raw < 0 || raw > MAX_QUIET_LEFT) {
            return { ok: false, value: raw, reason: `quiet_left ${formatNumber(raw)} is outside 0..${MAX_QUIET_LEFT}` };
        }
        return { ok: true, value: raw };
    }
    return { ok: false, value: raw, reason: `${name} is not a look knob` };
}
/**
 * Writes an accepted parameter to whichever route the page offers, clamped to the slot's own bound
 * one last time so no path can push an out-of-range float into a live arena. Returns the value
 * actually written.
 */
function commitParam(state, index, value, route) {
    const spec = PARAM_SPECS[index];
    const lo = spec.name === 'count' ? 1 : spec.min;
    const hi = spec.name === 'count' ? Math.min(MAX_COUNT, state.arenaCount) : spec.max;
    const safe = Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : state.params[index];
    state.params[index] = safe;
    const page = pageHandle();
    if (route === 'arena') {
        page?.params?.set([safe], index);
    }
    else if (route === 'setParams') {
        page?.setParams?.(spec.name, safe);
    }
    return safe;
}
/** Pushes the whole look to the page, through the renderer hook when one exists. */
function commitLook(state) {
    const page = pageHandle();
    const look = {
        palette: state.look.palette,
        quietLeft: state.look.quietLeft,
        filmMin: state.look.filmMin,
        filmMax: state.look.filmMax,
        amberBoost: state.look.amberBoost,
    };
    if (typeof page?.setLook === 'function') {
        page.setLook(look);
        return true;
    }
    return false;
}
/** Preset defaults straight from `bslosh_apply_preset` on a throwaway module instance. */
const presetDefaults = new Map();
async function loadPresetDefaults(preset) {
    const cached = presetDefaults.get(preset);
    if (cached) {
        return cached;
    }
    try {
        const response = await fetch('./bslosh.wasm');
        if (!response.ok) {
            throw new Error(`./bslosh.wasm answered ${response.status}`);
        }
        const module = await WebAssembly.instantiate(await response.arrayBuffer(), {});
        const exports = module.instance.exports;
        exports.__wasm_call_ctors?.();
        const paramCount = Number(exports.bslosh_param_count()) >>> 0;
        if (paramCount <= 0) {
            throw new Error('bslosh_param_count reported no slots');
        }
        const memory = exports.memory;
        // Same rule as `windArena`: the module owns the memory below its initial size, so grow once and
        // put the scratch block above it. This instance is thrown away after the read.
        const base = memory.buffer.byteLength;
        memory.grow(Math.ceil((paramCount * 4) / 65536));
        const block = new Float32Array(memory.buffer, base, paramCount);
        exports.bslosh_apply_preset(base, paramCount, preset);
        const values = Float32Array.from(block.subarray(0, PARAM_COUNT));
        presetDefaults.set(preset, values);
        return values;
    }
    catch (error) {
        console.warn(`bslosh tuner: preset defaults unavailable (${String(error)})`);
        return null;
    }
}
const STYLE = `
.bslosh-tuner {
  position: fixed; top: 12px; right: 12px; width: 328px; max-height: calc(100vh - 24px);
  overflow-y: auto; padding: 12px 14px 14px; box-sizing: border-box;
  background: #0d1117; color: #c9d1d9; border: 1px solid #30363d; border-radius: 10px;
  font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; z-index: 10;
}
.bslosh-tuner header { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.bslosh-tuner h2 { margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee; }
.bslosh-tuner .caption { display: block; color: #8b949e; margin-bottom: 8px; }
.bslosh-tuner .caption.live { color: #3fb950; }
.bslosh-tuner .row { display: grid; grid-template-columns: 78px minmax(0, 1fr) 54px; gap: 6px; align-items: center; }
.bslosh-tuner .row label { color: #c9d1d9; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bslosh-tuner .row output { color: #8b949e; text-align: right; font-variant-numeric: tabular-nums; }
.bslosh-tuner input[type="range"] { width: 100%; accent-color: #22d3ee; }
.bslosh-tuner select, .bslosh-tuner input[type="number"] {
  width: 100%; box-sizing: border-box; background: #161b22; color: #c9d1d9;
  border: 1px solid #30363d; border-radius: 6px; font: inherit; padding: 2px 4px;
}
.bslosh-tuner .divider { height: 1px; background: #30363d; margin: 10px 0 8px; }
.bslosh-tuner footer { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.bslosh-tuner button {
  flex: 1 1 auto; padding: 4px 8px; background: #21262d; color: #c9d1d9;
  border: 1px solid #30363d; border-radius: 6px; font: inherit; cursor: pointer;
}
.bslosh-tuner button:hover { border-color: #22d3ee; color: #e6edf3; }
.bslosh-tuner .status { display: block; min-height: 1.4em; margin-top: 8px; color: #d29922; overflow-wrap: anywhere; }
`;
function styleOnce() {
    if (document.querySelector('style[data-bslosh-tuner-style]')) {
        return;
    }
    const style = document.createElement('style');
    style.setAttribute('data-bslosh-tuner-style', '1');
    style.textContent = STYLE;
    document.head.append(style);
}
function row(container, labelText) {
    const line = document.createElement('div');
    line.className = 'row';
    const label = document.createElement('label');
    label.textContent = labelText;
    line.append(label);
    container.append(line);
    return line;
}
function buildBar(state) {
    styleOnce();
    const root = document.createElement('div');
    root.className = 'bslosh-tuner';
    root.setAttribute('data-tuner', '1');
    root.hidden = true;
    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.textContent = 'bslosh · tune';
    header.append(title);
    const caption = document.createElement('span');
    caption.className = 'caption';
    header.append(caption);
    root.append(header);
    const inputs = [];
    const outputs = [];
    const rows = document.createElement('div');
    root.append(rows);
    PARAM_SPECS.forEach((spec, index) => {
        const line = row(rows, spec.name);
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(spec.min);
        input.max = spec.name === 'count' ? String(Math.min(MAX_COUNT, state.arenaCount)) : String(spec.max);
        input.step = String(spec.step);
        input.value = formatNumber(state.params[index]);
        input.setAttribute('data-param', spec.name);
        line.append(input);
        const output = document.createElement('output');
        output.textContent = formatNumber(state.params[index]);
        line.append(output);
        inputs.push(input);
        outputs.push(output);
    });
    const divider = document.createElement('div');
    divider.className = 'divider';
    root.append(divider);
    const lookInputs = new Map();
    const lookOutputs = new Map();
    const filmMinLine = row(root, 'film_nm_min');
    const filmMin = document.createElement('input');
    filmMin.type = 'number';
    filmMin.min = String(MIN_FILM_NM);
    filmMin.max = String(MAX_FILM_NM);
    filmMin.step = '1';
    filmMin.value = String(state.look.filmMin);
    filmMin.setAttribute('data-look', 'film_nm_min');
    filmMinLine.append(filmMin);
    const filmMinOut = document.createElement('output');
    filmMinOut.textContent = formatNumber(state.look.filmMin);
    filmMinLine.append(filmMinOut);
    lookInputs.set('film_nm_min', filmMin);
    lookOutputs.set('film_nm_min', filmMinOut);
    const filmMaxLine = row(root, 'film_nm_max');
    const filmMax = document.createElement('input');
    filmMax.type = 'number';
    filmMax.min = String(MIN_FILM_NM);
    filmMax.max = String(MAX_FILM_NM);
    filmMax.step = '1';
    filmMax.value = String(state.look.filmMax);
    filmMax.setAttribute('data-look', 'film_nm_max');
    filmMaxLine.append(filmMax);
    const filmMaxOut = document.createElement('output');
    filmMaxOut.textContent = formatNumber(state.look.filmMax);
    filmMaxLine.append(filmMaxOut);
    lookInputs.set('film_nm_max', filmMax);
    lookOutputs.set('film_nm_max', filmMaxOut);
    const amberLine = row(root, 'amber_boost');
    const amber = document.createElement('input');
    amber.type = 'range';
    amber.min = '0';
    amber.max = String(MAX_AMBER_BOOST);
    amber.step = '0.05';
    amber.value = String(state.look.amberBoost);
    amber.setAttribute('data-look', 'amber_boost');
    amberLine.append(amber);
    const amberOut = document.createElement('output');
    amberOut.textContent = formatNumber(state.look.amberBoost);
    amberLine.append(amberOut);
    lookInputs.set('amber_boost', amber);
    lookOutputs.set('amber_boost', amberOut);
    const quietLine = row(root, 'quiet_left');
    const quiet = document.createElement('input');
    quiet.type = 'range';
    quiet.min = '0';
    quiet.max = String(MAX_QUIET_LEFT);
    quiet.step = '0.01';
    quiet.value = String(state.look.quietLeft);
    quiet.setAttribute('data-look', 'quiet_left');
    quietLine.append(quiet);
    const quietOut = document.createElement('output');
    quietOut.textContent = formatNumber(state.look.quietLeft);
    quietLine.append(quietOut);
    lookInputs.set('quiet_left', quiet);
    lookOutputs.set('quiet_left', quietOut);
    const paletteLine = row(root, 'palette');
    const paletteSelect = document.createElement('select');
    paletteSelect.setAttribute('data-look', 'palette');
    for (const name of paletteNames()) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        if (name === state.look.palette) {
            option.selected = true;
        }
        paletteSelect.append(option);
    }
    paletteLine.append(paletteSelect);
    const paletteOut = document.createElement('output');
    paletteOut.textContent = state.look.palette;
    paletteLine.append(paletteOut);
    lookInputs.set('palette', paletteSelect);
    lookOutputs.set('palette', paletteOut);
    const status = document.createElement('span');
    status.className = 'status';
    status.setAttribute('data-tuner-status', '1');
    const footer = document.createElement('footer');
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.textContent = 'Copy Preset';
    copyButton.setAttribute('data-tuner-copy', '1');
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.textContent = 'Reset';
    resetButton.setAttribute('data-tuner-reset', '1');
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.textContent = 'Close';
    closeButton.setAttribute('data-tuner-close', '1');
    footer.append(copyButton, resetButton, closeButton);
    root.append(footer);
    root.append(status);
    return { root, status, caption, inputs, outputs, lookInputs, lookOutputs, copyButton, resetButton, closeButton };
}
/** `{ preset, preset_name, params, look }`, one key per §6.3 slot, plus the two Blood literals. */
function presetArtifact(state) {
    const params = {};
    PARAM_SPECS.forEach((spec, index) => {
        params[spec.name] = Number(state.params[index].toFixed(6));
    });
    const look = {
        film_nm_min: state.look.filmMin,
        film_nm_max: state.look.filmMax,
        amber_boost: state.look.amberBoost,
        quiet_left: state.look.quietLeft,
        palette: state.look.palette,
    };
    const presetName = PRESET_NAMES[state.preset] ?? 'c4d_plume';
    const json = JSON.stringify({ preset: state.preset, preset_name: presetName, params, look }, null, 2);
    const paramLines = PARAM_SPECS.map((spec, index) => `    ${spec.name}: ${bloodFloat(state.params[index])},`);
    const blood = `bsloshcore.Params {\n${paramLines.join('\n')}\n}`;
    const lookLiteral = [
        'Look {',
        `    film_nm_min: ${bloodFloat(look.film_nm_min)},`,
        `    film_nm_max: ${bloodFloat(look.film_nm_max)},`,
        `    amber_boost: ${bloodFloat(look.amber_boost)},`,
        `    quiet_left: ${bloodFloat(look.quiet_left)},`,
        `    palette: "${look.palette}",`,
        '}',
    ].join('\n');
    const text = [
        `// bslosh preset ${state.preset} (${presetName}), tuned on the live bar`,
        json,
        '',
        '// plans/bslosh.md §6.3 slot order',
        blood,
        '',
        '// plans/bslosh.md §6.8 look knobs',
        lookLiteral,
        '',
    ].join('\n');
    return { json, blood, look: lookLiteral, text };
}
async function copyText(text) {
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            return true;
        }
    }
    catch {
        // Permission, focus or a missing transient activation: fall through to the old path.
    }
    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
    }
    catch {
        return false;
    }
}
function wire(app) {
    const { state, bar } = app;
    const note = (text) => {
        bar.status.textContent = text;
    };
    const setInput = (index, value) => {
        bar.inputs[index].value = formatNumber(value);
        bar.outputs[index].textContent = formatNumber(value);
    };
    const setLookInput = (name, value) => {
        const input = bar.lookInputs.get(name);
        const output = bar.lookOutputs.get(name);
        if (input) {
            input.value = String(value);
        }
        if (output) {
            output.textContent = typeof value === 'number' ? formatNumber(value) : String(value);
        }
    };
    const paintCaption = () => {
        const route = routeFor();
        bar.caption.textContent = routeLabel(route);
        bar.caption.className = route === 'local' ? 'caption' : 'caption live';
    };
    bar.inputs.forEach((input, index) => {
        const spec = PARAM_SPECS[index];
        input.addEventListener('input', () => {
            const raw = Number.parseFloat(input.value);
            const checked = checkParam(spec, raw, state.arenaCount);
            if (!checked.ok) {
                // A rejected write restores the previous value and says why.
                setInput(index, state.params[index]);
                note(`rejected: ${checked.reason ?? 'out of range'} — restored ${formatNumber(state.params[index])}`);
                return;
            }
            const route = routeFor();
            const written = commitParam(state, index, checked.value, route);
            setInput(index, written);
            note(`${spec.name} = ${formatNumber(written)}${route === 'local' ? ' (bar only)' : ''}`);
            paintCaption();
        });
    });
    bar.lookInputs.forEach((input, name) => {
        const apply = () => {
            if (name === 'palette') {
                const value = input.value;
                if (!paletteNames().includes(value)) {
                    note(`rejected: ${value} is not a palette — restored ${state.look.palette}`);
                    setLookInput('palette', state.look.palette);
                    return;
                }
                state.look.palette = value;
                setLookInput('palette', value);
                const live = commitLook(state);
                note(`palette = ${value}${live ? '' : ' (bar only: no renderer hook)'}`);
                return;
            }
            const raw = Number.parseFloat(input.value);
            const checked = checkLook(state, name, raw);
            if (!checked.ok) {
                const previous = name === 'film_nm_min' ? state.look.filmMin
                    : name === 'film_nm_max' ? state.look.filmMax
                        : name === 'amber_boost' ? state.look.amberBoost
                            : state.look.quietLeft;
                setLookInput(name, previous);
                note(`rejected: ${checked.reason ?? 'out of range'} — restored ${formatNumber(previous)}`);
                return;
            }
            if (name === 'film_nm_min') {
                state.look.filmMin = checked.value;
            }
            else if (name === 'film_nm_max') {
                state.look.filmMax = checked.value;
            }
            else if (name === 'amber_boost') {
                state.look.amberBoost = checked.value;
            }
            else {
                state.look.quietLeft = checked.value;
            }
            setLookInput(name, checked.value);
            const live = commitLook(state);
            note(`${name} = ${formatNumber(checked.value)}${live ? '' : ' (bar only: no renderer hook)'}`);
        };
        input.addEventListener('input', apply);
        input.addEventListener('change', apply);
    });
    const setOpen = (open) => {
        bar.root.hidden = !open;
        return open;
    };
    app.toggle = (open) => {
        if (typeof open === 'boolean') {
            return setOpen(open);
        }
        // `hidden` is `boolean | 'until-found'` in the DOM lib, so read it as an attribute.
        return setOpen(bar.root.hasAttribute('hidden'));
    };
    app.copy = async () => {
        const artifact = presetArtifact(state);
        app.lastCopy = artifact;
        // `console.log` is part of the contract, so a capture without a clipboard permission still sees
        // the exact text.
        console.log(artifact.text);
        const ok = await copyText(artifact.text);
        note(ok ? 'copied: JSON + bsloshcore.Params + look literal' : 'copy failed: clipboard unavailable (text is in the console)');
        return ok;
    };
    app.reset = async () => {
        const defaults = await loadPresetDefaults(state.preset);
        if (!defaults) {
            note('reset failed: preset defaults unavailable (see console)');
            return;
        }
        defaults.forEach((value, index) => {
            state.params[index] = value;
            setInput(index, value);
        });
        // The mount owns the live count: it seeds `min(presetCount, arena n)` (web/src/wasm.ts).
        state.params[0] = Math.min(state.params[0], state.arenaCount);
        setInput(0, state.params[0]);
        state.look.filmMin = LOOK_DEFAULTS.filmMin;
        state.look.filmMax = LOOK_DEFAULTS.filmMax;
        state.look.amberBoost = LOOK_DEFAULTS.amberBoost;
        state.look.quietLeft = LOOK_DEFAULTS.quietLeft;
        state.look.palette = LOOK_DEFAULTS.palette;
        setLookInput('film_nm_min', state.look.filmMin);
        setLookInput('film_nm_max', state.look.filmMax);
        setLookInput('amber_boost', state.look.amberBoost);
        setLookInput('quiet_left', state.look.quietLeft);
        setLookInput('palette', state.look.palette);
        commitLook(state);
        const route = routeFor();
        if (route === 'arena') {
            const page = pageHandle();
            page?.params?.set(state.params);
        }
        else if (route === 'setParams') {
            PARAM_SPECS.forEach((spec, index) => pageHandle()?.setParams?.(spec.name, state.params[index]));
        }
        note(`reset to preset ${state.preset} (${PRESET_NAMES[state.preset] ?? 'c4d_plume'}) via bslosh_apply_preset`);
        paintCaption();
    };
    app.snapshot = () => ({
        preset: state.preset,
        params: Array.from(state.params),
        look: { ...state.look },
        route: routeFor(),
        visible: !bar.root.hidden,
    });
    bar.copyButton.addEventListener('click', () => {
        void app.copy();
    });
    bar.resetButton.addEventListener('click', () => {
        void app.reset();
    });
    bar.closeButton.addEventListener('click', () => app.toggle(false));
    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        if (event.key !== 'T' && event.key !== 't') {
            return;
        }
        const target = event.target;
        if (target instanceof HTMLSelectElement || (target instanceof HTMLInputElement && target.type === 'number')) {
            return;
        }
        app.toggle();
    });
    paintCaption();
}
async function start() {
    const search = new URLSearchParams(window.location.search);
    const preset = Math.round(clamp(parseNumber(search.get('preset'), 0), 0, PRESET_NAMES.length - 1));
    const arenaCount = Math.round(clamp(parseNumber(search.get('count'), DEFAULT_COUNT), 1, MAX_COUNT));
    const state = {
        preset,
        arenaCount,
        params: new Float32Array(PARAM_COUNT),
        look: { ...LOOK_DEFAULTS },
    };
    const defaults = await loadPresetDefaults(preset);
    if (defaults) {
        state.params.set(defaults.subarray(0, PARAM_COUNT));
        state.params[0] = Math.min(state.params[0], arenaCount);
    }
    const bar = buildBar(state);
    document.body.append(bar.root);
    const app = {
        state,
        bar,
        lastCopy: { json: '', blood: '', look: '', text: '' },
        copy: async () => false,
        reset: async () => undefined,
        toggle: () => false,
        snapshot: () => ({ preset: state.preset, params: Array.from(state.params), look: { ...state.look }, route: 'local', visible: false }),
    };
    wire(app);
    window.__bsloshTuner = app;
    if (!defaults) {
        bar.status.textContent = 'preset defaults unavailable: sliders start at 0 until the module loads';
    }
    if (search.get('tune') === '1') {
        app.toggle(true);
    }
    if (reducedMotion()) {
        // The bar itself draws nothing animated: the static frame is the renderer's job (§6.8).
        bar.status.textContent = 'prefers-reduced-motion: the page is a single static frame';
    }
}
start().catch((error) => {
    console.warn(`bslosh tuner: ${String(error)}`);
});
