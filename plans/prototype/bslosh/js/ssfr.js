/**
 * Half-res SSFR plume renderer (plans/bslosh.md §6.8, docs/render-spec.md).
 *
 * Six passes in exactly six draw calls per frame, counted by the host's structural `DrawSink`:
 * depth splats, additive thickness splats, narrow-range filter H, narrow-range filter V, fused
 * composite, bloom. `web/src/wasm.ts` owns the wasm arena and the sink; this file owns every GL
 * object, the palette and the idle / resolution / context-loss policy.
 *
 * Nothing here calls `getError`, `readPixels` or `getParameter` inside the frame: the G3 probe
 * result arrives through the constructor (`floatTargets`), and shader compilation is the only place
 * a failure can surface, once, at mount.
 */
import { BLOOM_FRAGMENT, COMPOSITE_FRAGMENT, DEPTH_FRAGMENT, FILTER_FRAGMENT, FULLSCREEN_VERTEX, SPLAT_VERTEX, THICKNESS_FRAGMENT, } from './shaders.js';
const PALETTE_HEX = {
    iridescent_c4d: {
        ground: '#05060c',
        indigo: '#120a2e',
        cobalt: '#1d4ed8',
        cyan: '#22d3ee',
        violet: '#7c3aed',
        magenta: '#e11d8f',
        crimson: '#dc2626',
        orange: '#f97316',
        amber: '#fbbf24',
    },
    // The documented `obsidian_crimson` four (ground, core, highlight, amber) mapped onto the nine
    // slots: core is the dark body, highlight the crimson rim, amber the flank.
    obsidian_crimson: {
        ground: '#0a0507',
        indigo: '#1a070b',
        cobalt: '#3b0a12',
        cyan: '#e11d2e',
        violet: '#3b0a12',
        magenta: '#e11d2e',
        crimson: '#e11d2e',
        orange: '#f59e0b',
        amber: '#f59e0b',
    },
};
export const DEFAULT_PALETTE = 'iridescent_c4d';
export function paletteNames() {
    return Object.keys(PALETTE_HEX);
}
/** sRGB hex to linear light, so the tone map and the sRGB encode round-trip the palette. */
function hexToLinear(hex) {
    const value = Number.parseInt(hex.replace('#', ''), 16);
    const channel = (shift) => {
        const s = ((value >> shift) & 0xff) / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return [channel(16), channel(8), channel(0)];
}
export function palette(name) {
    const key = PALETTE_HEX[name] ? name : DEFAULT_PALETTE;
    const hex = PALETTE_HEX[key];
    return {
        name: key,
        ground: hexToLinear(hex.ground),
        indigo: hexToLinear(hex.indigo),
        cobalt: hexToLinear(hex.cobalt),
        cyan: hexToLinear(hex.cyan),
        violet: hexToLinear(hex.violet),
        magenta: hexToLinear(hex.magenta),
        crimson: hexToLinear(hex.crimson),
        orange: hexToLinear(hex.orange),
        amber: hexToLinear(hex.amber),
    };
}
const RENDER_STRIDE = 8;
const Z_HALF = 0.3;
const FILTER_TAPS = 4;
const FILTER_SIGMA = 2.6;
const DELTA_LOW = 0.015;
const DELTA_HIGH = 0.03;
const DELTA_MU = 0.008;
const SPEED_FULL_SCALE = 1.2;
const STRETCH_GAIN = 0.8;
const BODY_GAIN = 1.0;
const SPRAY_GAIN = 1.25;
/**
 * Tuned look constants (card `look-pass`). Each one was measured against
 * `docs/look/c4d-gemini.jpeg` through `scripts/look-check`; the reasoning is in
 * `docs/render-spec.md` under "Tuned look constants". They are plain scalars, so `setLook` can move
 * any of them live without changing the six-pass structure.
 */
const GROUND_GAIN = 0.35;
const INDIGO_GLOW = 0.12;
const HAZE = 0.055;
const HAZE_RIGHT = 0.70;
const WASH_LEFT = 0.52;
const WASH_TOP = 0.42;
const WASH_GAIN = 0.34;
const WASH_ORANGE = 0.22;
const WASH_BLUE = 0.10;
const WASH_CORNER = 0.60;
const WASH_HOT = 0.30;
const WASH_HOT_SIGMA = 0.10;
const SURF_WASH = 0.15;
const FLANK_SIGMA = 0.07;
const IRI_GAIN = 1.0;
function compile(gl, type, source, name) {
    const shader = gl.createShader(type);
    if (!shader) {
        throw new Error(`bslosh: could not create the ${name} shader`);
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`bslosh: ${name} shader failed to compile: ${gl.getShaderInfoLog(shader) ?? 'no log'}`);
    }
    return shader;
}
function link(gl, vertex, fragment, name) {
    const program = gl.createProgram();
    if (!program) {
        throw new Error(`bslosh: could not create the ${name} program`);
    }
    const vs = compile(gl, gl.VERTEX_SHADER, vertex, `${name} vertex`);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment, `${name} fragment`);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(`bslosh: ${name} program failed to link: ${gl.getProgramInfoLog(program) ?? 'no log'}`);
    }
    return { program };
}
export class SsfrRenderer {
    gl;
    canvas;
    sink;
    floatTargets;
    instanceCount;
    bloomEnabled;
    // Writable only so `setLook` (card `tuner-embed`) can retune them live; the constructor still
    // writes them once from the mount options and nothing else changes them.
    filmMin;
    filmMax;
    exposure;
    glow;
    amberBoost;
    quietLeft;
    flankSigma;
    groundGain;
    indigoGlow;
    haze;
    hazeRight;
    washLeft;
    washTop;
    washGain;
    washOrange;
    washBlue;
    washCorner;
    washHot;
    washHotSigma;
    surfWash;
    iriGain;
    paletteValue;
    depthPass;
    thicknessPass;
    filterPass;
    compositePass;
    bloomPass;
    cornerBuffer;
    viewBuffer;
    splatVao;
    fullscreenVao;
    locations = new Map();
    depthTarget = null;
    thicknessTarget = null;
    filterHTarget = null;
    filterVTarget = null;
    compositeTarget = null;
    scale = 1;
    disposed = false;
    constructor(gl, canvas, sink, options) {
        this.gl = gl;
        this.canvas = canvas;
        this.sink = sink;
        this.floatTargets = options.floatTargets;
        this.instanceCount = Math.max(1, options.count);
        this.bloomEnabled = options.bloom !== false;
        this.filmMin = options.filmMin ?? 180;
        this.filmMax = options.filmMax ?? 520;
        this.exposure = options.exposure ?? 1.35;
        this.glow = options.glow ?? 1.0;
        this.amberBoost = options.amberBoost ?? 1.0;
        this.quietLeft = options.quietLeft ?? 0.36;
        this.flankSigma = FLANK_SIGMA;
        this.groundGain = GROUND_GAIN;
        this.indigoGlow = INDIGO_GLOW;
        this.haze = HAZE;
        this.hazeRight = HAZE_RIGHT;
        this.washLeft = WASH_LEFT;
        this.washTop = WASH_TOP;
        this.washGain = WASH_GAIN;
        this.washOrange = WASH_ORANGE;
        this.washBlue = WASH_BLUE;
        this.washCorner = WASH_CORNER;
        this.washHot = WASH_HOT;
        this.washHotSigma = WASH_HOT_SIGMA;
        this.surfWash = SURF_WASH;
        this.iriGain = IRI_GAIN;
        this.paletteValue = palette(options.palette ?? DEFAULT_PALETTE);
        this.depthPass = link(gl, SPLAT_VERTEX, DEPTH_FRAGMENT, 'depth');
        this.thicknessPass = link(gl, SPLAT_VERTEX, THICKNESS_FRAGMENT, 'thickness');
        this.filterPass = link(gl, FULLSCREEN_VERTEX, FILTER_FRAGMENT, 'filter');
        this.compositePass = link(gl, FULLSCREEN_VERTEX, COMPOSITE_FRAGMENT, 'composite');
        this.bloomPass = link(gl, FULLSCREEN_VERTEX, BLOOM_FRAGMENT, 'bloom');
        const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
        const cornerBuffer = gl.createBuffer();
        const viewBuffer = gl.createBuffer();
        if (!cornerBuffer || !viewBuffer) {
            throw new Error('bslosh: could not create the splat vertex buffers');
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, viewBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, this.instanceCount * RENDER_STRIDE * 4, gl.DYNAMIC_DRAW);
        const splatVao = gl.createVertexArray();
        const fullscreenVao = gl.createVertexArray();
        if (!splatVao || !fullscreenVao) {
            throw new Error('bslosh: could not create the vertex arrays');
        }
        gl.bindVertexArray(splatVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.vertexAttribDivisor(0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, viewBuffer);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, RENDER_STRIDE * 4, 0);
        gl.vertexAttribDivisor(1, 1);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, RENDER_STRIDE * 4, 16);
        gl.vertexAttribDivisor(2, 1);
        gl.bindVertexArray(null);
        this.cornerBuffer = cornerBuffer;
        this.viewBuffer = viewBuffer;
        this.splatVao = splatVao;
        this.fullscreenVao = fullscreenVao;
    }
    /** The persistent view goes to the GPU once per frame, never reallocated. */
    upload(view) {
        if (this.disposed) {
            return;
        }
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.viewBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, view, 0, this.instanceCount * RENDER_STRIDE);
    }
    setPalette(name) {
        this.paletteValue = palette(name);
    }
    setQuietLeft(fraction) {
        this.quietLeft = fraction;
    }
    /**
     * Live look knobs (card `tuner-embed`): palette, thin-film range, amber flank and quiet band.
     * Additive: nothing in the constructor or the frame path changes, and a mount that never calls
     * this draws exactly what it drew before. Film values clamp into the §6.8 `180..520` nm window,
     * and a call that would invert the range pushes the maximum up to the minimum.
     */
    setLook(look) {
        if (this.disposed) {
            return;
        }
        if (look.palette !== undefined) {
            this.paletteValue = palette(look.palette);
        }
        if (look.quietLeft !== undefined) {
            this.quietLeft = Math.min(1, Math.max(0, look.quietLeft));
        }
        if (look.amberBoost !== undefined) {
            this.amberBoost = Math.max(0, look.amberBoost);
        }
        if (look.flankSigma !== undefined) {
            this.flankSigma = Math.min(0.5, Math.max(0.005, look.flankSigma));
        }
        if (look.groundGain !== undefined) {
            this.groundGain = Math.min(4, Math.max(0, look.groundGain));
        }
        if (look.indigoGlow !== undefined) {
            this.indigoGlow = Math.min(4, Math.max(0, look.indigoGlow));
        }
        if (look.haze !== undefined) {
            this.haze = Math.min(1, Math.max(0, look.haze));
        }
        if (look.hazeRight !== undefined) {
            this.hazeRight = Math.min(4, Math.max(0, look.hazeRight));
        }
        if (look.washLeft !== undefined) {
            this.washLeft = Math.min(1, Math.max(0, look.washLeft));
        }
        if (look.washTop !== undefined) {
            this.washTop = Math.min(1, Math.max(0, look.washTop));
        }
        if (look.washGain !== undefined) {
            this.washGain = Math.max(0, look.washGain);
        }
        if (look.washOrange !== undefined) {
            this.washOrange = Math.min(1, Math.max(0, look.washOrange));
        }
        if (look.washBlue !== undefined) {
            this.washBlue = Math.max(0, look.washBlue);
        }
        if (look.washCorner !== undefined) {
            this.washCorner = Math.max(0, look.washCorner);
        }
        if (look.washHot !== undefined) {
            this.washHot = Math.max(0, look.washHot);
        }
        if (look.washHotSigma !== undefined) {
            this.washHotSigma = Math.min(1, Math.max(0.01, look.washHotSigma));
        }
        if (look.surfWash !== undefined) {
            this.surfWash = Math.max(0, look.surfWash);
        }
        if (look.iriGain !== undefined) {
            this.iriGain = Math.max(0, look.iriGain);
        }
        if (look.filmMin !== undefined) {
            this.filmMin = Math.min(520, Math.max(180, look.filmMin));
        }
        if (look.filmMax !== undefined) {
            this.filmMax = Math.min(520, Math.max(180, look.filmMax));
        }
        if (this.filmMax < this.filmMin) {
            this.filmMax = this.filmMin;
        }
    }
    resolutionScale() {
        return this.scale;
    }
    /** Dynamic resolution only ever steps down, and rebuilds the half-res and composite targets. */
    setResolutionScale(scale) {
        const next = Math.min(1, Math.max(0.5, scale));
        if (next >= this.scale) {
            return;
        }
        this.scale = next;
        this.releaseTargets();
    }
    location(pass, name) {
        let cache = this.locations.get(pass.program);
        if (!cache) {
            cache = new Map();
            this.locations.set(pass.program, cache);
        }
        if (cache.has(name)) {
            return cache.get(name) ?? null;
        }
        const location = this.gl.getUniformLocation(pass.program, name);
        cache.set(name, location);
        return location;
    }
    u1f(pass, name, value) {
        const location = this.location(pass, name);
        if (location) {
            this.gl.uniform1f(location, value);
        }
    }
    u1i(pass, name, value) {
        const location = this.location(pass, name);
        if (location) {
            this.gl.uniform1i(location, value);
        }
    }
    u2f(pass, name, x, y) {
        const location = this.location(pass, name);
        if (location) {
            this.gl.uniform2f(location, x, y);
        }
    }
    u4f(pass, name, x, y, z, w) {
        const location = this.location(pass, name);
        if (location) {
            this.gl.uniform4f(location, x, y, z, w);
        }
    }
    u3v(pass, name, colour) {
        const location = this.location(pass, name);
        if (location) {
            this.gl.uniform3f(location, colour[0], colour[1], colour[2]);
        }
    }
    createTarget(width, height, colour, withDepth) {
        const gl = this.gl;
        const texture = gl.createTexture();
        const framebuffer = gl.createFramebuffer();
        if (!texture || !framebuffer) {
            throw new Error('bslosh: could not create a render target');
        }
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, colour, width, height);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        let depth = null;
        if (withDepth) {
            depth = gl.createRenderbuffer();
            if (!depth) {
                throw new Error('bslosh: could not create the depth renderbuffer');
            }
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
            gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { texture, framebuffer, colour, depth, width, height };
    }
    releaseTargets() {
        const gl = this.gl;
        for (const target of [this.depthTarget, this.thicknessTarget, this.filterHTarget, this.filterVTarget, this.compositeTarget]) {
            if (!target) {
                continue;
            }
            gl.deleteFramebuffer(target.framebuffer);
            gl.deleteTexture(target.texture);
            if (target.depth) {
                gl.deleteRenderbuffer(target.depth);
            }
        }
        this.depthTarget = null;
        this.thicknessTarget = null;
        this.filterHTarget = null;
        this.filterVTarget = null;
        this.compositeTarget = null;
    }
    /** Half-float targets when the G3 probe found a float colour buffer, packed `RGBA8` otherwise. */
    colourFormat() {
        return this.floatTargets ? this.gl.RGBA16F : this.gl.RGBA8;
    }
    /** Canvas-sized targets; recreated only when the drawing buffer or the resolution scale changes. */
    ensureTargets() {
        const gl = this.gl;
        const width = Math.max(1, this.canvas.width);
        const height = Math.max(1, this.canvas.height);
        const halfWidth = Math.max(1, Math.floor(width * 0.5));
        const halfHeight = Math.max(1, Math.floor(height * 0.5));
        const colour = this.colourFormat();
        if (this.depthTarget &&
            this.compositeTarget &&
            this.depthTarget.width === halfWidth &&
            this.depthTarget.height === halfHeight &&
            this.depthTarget.colour === colour &&
            this.compositeTarget.width === width &&
            this.compositeTarget.height === height) {
            return;
        }
        this.releaseTargets();
        this.depthTarget = this.createTarget(halfWidth, halfHeight, colour, true);
        this.thicknessTarget = this.createTarget(halfWidth, halfHeight, colour, false);
        this.filterHTarget = this.createTarget(halfWidth, halfHeight, colour, false);
        this.filterVTarget = this.createTarget(halfWidth, halfHeight, colour, false);
        this.compositeTarget = this.createTarget(width, height, colour, false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    /** Six passes, six counted draw calls. `timeSeconds` drives the thin-film waves. */
    draw(timeSeconds) {
        if (this.disposed) {
            return;
        }
        this.ensureTargets();
        const gl = this.gl;
        const depth = this.depthTarget;
        const thickness = this.thicknessTarget;
        const filterH = this.filterHTarget;
        const filterV = this.filterVTarget;
        const composite = this.compositeTarget;
        const width = Math.max(1, this.canvas.width);
        const height = Math.max(1, this.canvas.height);
        const halfWidth = depth.width;
        const halfHeight = depth.height;
        const aspect = width / height;
        const amp = this.paletteValue;
        this.sink.beginFrame();
        // --- pass 1: front-surface depth splats, half res ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, depth.framebuffer);
        gl.viewport(0, 0, halfWidth, halfHeight);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.clearColor(1.0, 0.0, 0.0, 0.0);
        gl.clearDepth(1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.depthPass.program);
        gl.bindVertexArray(this.splatVao);
        this.u1f(this.depthPass, 'uAspect', aspect);
        this.u1f(this.depthPass, 'uStretch', STRETCH_GAIN);
        this.u1f(this.depthPass, 'uBodyGain', BODY_GAIN);
        this.u1f(this.depthPass, 'uSprayGain', SPRAY_GAIN);
        this.u1f(this.depthPass, 'uDepthInv', 1 / (2 * Z_HALF));
        this.u1f(this.depthPass, 'uDepthCurve', 1.0);
        this.u1f(this.depthPass, 'uSpeedInv', 1 / SPEED_FULL_SCALE);
        this.sink.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.instanceCount);
        // --- pass 2: additive thickness splats, half res ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, thickness.framebuffer);
        gl.viewport(0, 0, halfWidth, halfHeight);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clearColor(0.0, 0.0, 0.0, 0.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(this.thicknessPass.program);
        gl.bindVertexArray(this.splatVao);
        this.u1f(this.thicknessPass, 'uAspect', aspect);
        this.u1f(this.thicknessPass, 'uStretch', STRETCH_GAIN);
        this.u1f(this.thicknessPass, 'uBodyGain', BODY_GAIN);
        this.u1f(this.thicknessPass, 'uSprayGain', SPRAY_GAIN);
        this.u1f(this.thicknessPass, 'uThicknessScale', 1.0);
        this.u1f(this.thicknessPass, 'uSpeedInv', 1 / SPEED_FULL_SCALE);
        this.sink.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.instanceCount);
        // --- passes 3 and 4: separable narrow-range filter, half res ---
        gl.disable(gl.BLEND);
        gl.bindVertexArray(this.fullscreenVao);
        gl.useProgram(this.filterPass.program);
        this.u1i(this.filterPass, 'uZTex', 0);
        this.u1i(this.filterPass, 'uValueTex', 1);
        this.u1i(this.filterPass, 'uTaps', FILTER_TAPS);
        this.u1f(this.filterPass, 'uSigma', FILTER_SIGMA);
        this.u1f(this.filterPass, 'uDeltaLow', DELTA_LOW);
        this.u1f(this.filterPass, 'uDeltaHigh', DELTA_HIGH);
        this.u1f(this.filterPass, 'uMu', DELTA_MU);
        this.u2f(this.filterPass, 'uTexel', 1 / halfWidth, 1 / halfHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, filterH.framebuffer);
        gl.viewport(0, 0, halfWidth, halfHeight);
        gl.clearColor(0.0, 0.0, 0.0, 0.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, depth.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, thickness.texture);
        this.u4f(this.filterPass, 'uZSelect', 1.0, 0.0, 0.0, 0.0);
        this.u2f(this.filterPass, 'uDir', 1.0, 0.0);
        this.sink.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, filterV.framebuffer);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, filterH.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, filterH.texture);
        this.u4f(this.filterPass, 'uZSelect', 0.0, 1.0, 0.0, 0.0);
        this.u2f(this.filterPass, 'uDir', 0.0, 1.0);
        this.sink.drawArrays(gl.TRIANGLES, 0, 3);
        // --- pass 5: fused composite, full res ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, composite.framebuffer);
        gl.viewport(0, 0, width, height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(this.compositePass.program);
        this.u1i(this.compositePass, 'uFilter', 0);
        this.u1i(this.compositePass, 'uFlow', 1);
        this.u2f(this.compositePass, 'uFilterTexel', 1 / halfWidth, 1 / halfHeight);
        this.u3v(this.compositePass, 'uGround', amp.ground);
        this.u3v(this.compositePass, 'uIndigo', amp.indigo);
        this.u3v(this.compositePass, 'uCobalt', amp.cobalt);
        this.u3v(this.compositePass, 'uCyan', amp.cyan);
        this.u3v(this.compositePass, 'uViolet', amp.violet);
        this.u3v(this.compositePass, 'uMagenta', amp.magenta);
        this.u3v(this.compositePass, 'uCrimson', amp.crimson);
        this.u3v(this.compositePass, 'uOrange', amp.orange);
        this.u3v(this.compositePass, 'uAmber', amp.amber);
        this.u1f(this.compositePass, 'uQuietLeft', this.quietLeft);
        this.u1f(this.compositePass, 'uAmberBoost', this.amberBoost);
        this.u1f(this.compositePass, 'uAoSigma', 1.8);
        this.u1f(this.compositePass, 'uThicknessScale', 1.0);
        this.u1f(this.compositePass, 'uNormalScale', 60.0);
        this.u1f(this.compositePass, 'uFilmMin', this.filmMin);
        this.u1f(this.compositePass, 'uFilmMax', this.filmMax);
        this.u1f(this.compositePass, 'uFilmN', 1.45);
        this.u1f(this.compositePass, 'uTime', timeSeconds);
        this.u1f(this.compositePass, 'uExposure', this.exposure);
        this.u1f(this.compositePass, 'uGlow', this.glow);
        this.u1f(this.compositePass, 'uGroundGain', this.groundGain);
        this.u1f(this.compositePass, 'uIndigoGlow', this.indigoGlow);
        this.u1f(this.compositePass, 'uHaze', this.haze);
        this.u1f(this.compositePass, 'uHazeRight', this.hazeRight);
        this.u1f(this.compositePass, 'uWashLeft', this.washLeft);
        this.u1f(this.compositePass, 'uWashTop', this.washTop);
        this.u1f(this.compositePass, 'uWashGain', this.washGain);
        this.u1f(this.compositePass, 'uWashOrange', this.washOrange);
        this.u1f(this.compositePass, 'uWashBlue', this.washBlue);
        this.u1f(this.compositePass, 'uWashCorner', this.washCorner);
        this.u1f(this.compositePass, 'uWashHot', this.washHot);
        this.u1f(this.compositePass, 'uWashHotSigma', this.washHotSigma);
        this.u1f(this.compositePass, 'uSurfWash', this.surfWash);
        this.u1f(this.compositePass, 'uFlankSigma', this.flankSigma);
        this.u1f(this.compositePass, 'uIriGain', this.iriGain);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, filterV.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, depth.texture);
        this.sink.drawArrays(gl.TRIANGLES, 0, 3);
        // --- pass 6: one-draw bloom to the canvas (gain 0 when bloom is off) ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, width, height);
        gl.useProgram(this.bloomPass.program);
        this.u1i(this.bloomPass, 'uSource', 0);
        this.u2f(this.bloomPass, 'uTexel', 1 / width, 1 / height);
        this.u1f(this.bloomPass, 'uThreshold', 0.55);
        this.u1f(this.bloomPass, 'uGain', this.bloomEnabled ? 0.55 : 0.0);
        this.u3v(this.bloomPass, 'uTint', mixColour(amp.violet, amp.amber, 0.28));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, composite.texture);
        this.sink.drawArrays(gl.TRIANGLES, 0, 3);
        this.sink.endFrame();
        gl.bindVertexArray(null);
    }
    dispose() {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        const gl = this.gl;
        this.releaseTargets();
        gl.deleteVertexArray(this.splatVao);
        gl.deleteVertexArray(this.fullscreenVao);
        gl.deleteBuffer(this.cornerBuffer);
        gl.deleteBuffer(this.viewBuffer);
        for (const pass of [this.depthPass, this.thicknessPass, this.filterPass, this.compositePass, this.bloomPass]) {
            gl.deleteProgram(pass.program);
        }
        this.locations.clear();
    }
}
function mixColour(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
const SCROLL_DEBOUNCE_MS = 120;
const MOBILE_BUDGET_MS = 14;
const DESKTOP_BUDGET_MS = 16.8;
const RESOLUTION_STEPS = [1, 0.75, 0.5];
/**
 * RAF driver: 120 ms scroll debounce, `visibilitychange` pause, scrolled-out pause, a rolling
 * 30-frame budget that steps resolution `1.0 -> 0.75 -> 0.5` and never back up, and
 * `webglcontextlost` / `webglcontextrestored` recovery. `prefers-reduced-motion` is handled by the
 * host, which draws one static frame and never starts this loop.
 */
export function startLoop(canvas, target, options = {}) {
    const sampleWindow = options.sampleWindow ?? 30;
    const budget = options.mobile ? MOBILE_BUDGET_MS : DESKTOP_BUDGET_MS;
    const samples = [];
    let frameCount = 0;
    let stopped = false;
    let lost = false;
    let scrolled = false;
    let stepIndex = 0;
    let handle = 0;
    let last = performance.now();
    let debounce;
    const visible = () => {
        if (document.visibilityState === 'hidden' || scrolled) {
            return false;
        }
        const rect = canvas.getBoundingClientRect();
        const viewport = window.innerHeight || 0;
        return rect.bottom > 0 && rect.top < viewport;
    };
    const measure = (elapsed) => {
        samples.push(elapsed);
        if (samples.length < sampleWindow) {
            return;
        }
        let total = 0;
        for (const value of samples) {
            total += value;
        }
        const average = total / samples.length;
        samples.length = 0;
        if (average <= budget) {
            return;
        }
        const nextIndex = Math.min(stepIndex + 1, RESOLUTION_STEPS.length - 1);
        if (nextIndex > stepIndex) {
            stepIndex = nextIndex;
            target.setResolutionScale(RESOLUTION_STEPS[stepIndex]);
        }
    };
    const schedule = () => {
        if (!stopped && !lost) {
            cancelAnimationFrame(handle);
            handle = requestAnimationFrame(tick);
        }
    };
    const tick = (now) => {
        if (stopped || lost) {
            return;
        }
        handle = requestAnimationFrame(tick);
        if (!visible()) {
            last = now;
            return;
        }
        const elapsed = now - last;
        last = now;
        if (elapsed > 0 && elapsed < 250) {
            measure(elapsed);
        }
        frameCount += 1;
        target.frame(Math.min(Math.max(elapsed / 1000, 1 / 240), 1 / 30));
    };
    const onScroll = () => {
        scrolled = true;
        if (debounce !== undefined) {
            clearTimeout(debounce);
        }
        debounce = setTimeout(() => {
            scrolled = false;
            last = performance.now();
        }, SCROLL_DEBOUNCE_MS);
    };
    const onVisibility = () => {
        last = performance.now();
    };
    const onLost = (event) => {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(handle);
    };
    const onRestored = () => {
        lost = false;
        target.rebuild();
        last = performance.now();
        schedule();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);
    schedule();
    return {
        stop() {
            stopped = true;
            cancelAnimationFrame(handle);
            if (debounce !== undefined) {
                clearTimeout(debounce);
            }
            window.removeEventListener('scroll', onScroll);
            document.removeEventListener('visibilitychange', onVisibility);
            canvas.removeEventListener('webglcontextlost', onLost, false);
            canvas.removeEventListener('webglcontextrestored', onRestored, false);
        },
        frames() {
            return frameCount;
        },
    };
}
