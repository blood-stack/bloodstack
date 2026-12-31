// The Canvas 2D fallback for Blood's triangle plane (`TriInst`, 64 bytes).
//
// Canvas 2D has no Gouraud fill, and path fills antialias shared edges, which leaves
// hairline seams across a translucent mesh. Rasterize runs of triangles instead with the
// same top-left rule the GPU uses, so every pixel inside a mesh is covered exactly once.

export const TRI = Object.freeze({ a: 0, inkA: 24, clip: 48, flags: 52 })

const LUT_SIZE = 4096
const toDisplay = new Float32Array(LUT_SIZE + 1)
for (let i = 0; i <= LUT_SIZE; i++) {
  const c = i / LUT_SIZE
  toDisplay[i] = c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
}
const display = c => toDisplay[c <= 0 ? 0 : c >= 1 ? LUT_SIZE : (c * LUT_SIZE + 0.5) | 0]
// Canvas 2D blends in display sRGB while Blood blends in linear light. This is the least
// alpha that can move the backdrop `bg` to the linear result `out`.
const alphaFor = (bg, out) => out < bg && bg > 0 ? (bg - out) / bg : out > bg && bg < 1 ? (out - bg) / (1 - bg) : 0

let scratch = null
let plane = new Float32Array(0)

/// Accumulates one triangle in linear premultiplied color. Coordinates are device pixels.
export function rasterize(out, width, height, points, inks) {
  const [ax, ay, bx, by, cx, cy] = points
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  if (!Number.isFinite(area) || Math.abs(area) < 1e-9) return 0
  // Walk each edge from its upper end, so two triangles sharing it compute the same x.
  const edges = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]]
    .filter(e => e[1] !== e[3]).map(e => e[1] < e[3] ? e : [e[2], e[3], e[0], e[1]])
  const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5))
  const bottom = Math.min(height, Math.ceil(Math.max(ay, by, cy) - 0.5))
  let covered = 0
  for (let row = top; row < bottom; row++) {
    const y = row + 0.5
    let lo = Infinity, hi = -Infinity
    for (const [x0, y0, x1, y1] of edges) {
      if (y < y0 || y >= y1) continue
      const x = x0 + (y - y0) * (x1 - x0) / (y1 - y0)
      if (x < lo) lo = x
      if (x > hi) hi = x
    }
    if (!(hi >= lo)) continue
    const first = Math.max(0, Math.ceil(lo - 0.5)), last = Math.min(width, Math.ceil(hi - 0.5))
    for (let col = first; col < last; col++) {
      const x = col + 0.5
      const wb = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area
      const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area
      const wa = 1 - wb - wc
      const p = (row * width + col) * 4
      const a = inks[3] * wa + inks[7] * wb + inks[11] * wc
      const keep = 1 - Math.min(1, Math.max(0, a))
      for (let k = 0; k < 3; k++) out[p + k] = inks[k] * wa + inks[4 + k] * wb + inks[8 + k] * wc + out[p + k] * keep
      out[p + 3] = a + out[p + 3] * keep
      covered++
    }
  }
  return covered
}

/// Paints `count` triangles whose byte offsets come from `offsetAt(k)`. `clipTo` applies a
/// clip slot to the context; `groundAt` returns the opaque quad behind a point, or null.
export function paintTriangles(ctx, data, count, offsetAt, scale, { half, clipTo, groundAt }) {
  let k = 0
  while (k < count) {
    const slot = data.getUint32(offsetAt(k) + TRI.clip, true)
    let end = k + 1
    while (end < count && data.getUint32(offsetAt(end) + TRI.clip, true) === slot) end++
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (let i = k; i < end; i++) {
      const p = offsetAt(i)
      for (let v = 0; v < 3; v++) {
        const x = data.getFloat32(p + v * 8, true) * scale, y = data.getFloat32(p + v * 8 + 4, true) * scale
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
    const left = Math.max(0, Math.floor(x0)), above = Math.max(0, Math.floor(y0))
    const width = Math.min(ctx.canvas.width, Math.ceil(x1)) - left
    const height = Math.min(ctx.canvas.height, Math.ceil(y1)) - above
    if (width > 0 && height > 0) {
      const size = width * height * 4
      if (plane.length < size) plane = new Float32Array(size)
      else plane.fill(0, 0, size)
      const points = new Float64Array(6), inks = new Float64Array(12)
      for (let i = k; i < end; i++) {
        const p = offsetAt(i)
        for (let v = 0; v < 3; v++) {
          points[v * 2] = data.getFloat32(p + v * 8, true) * scale - left
          points[v * 2 + 1] = data.getFloat32(p + v * 8 + 4, true) * scale - above
          for (let c = 0; c < 4; c++) inks[v * 4 + c] = half(data.getUint16(p + TRI.inkA + v * 8 + c * 2, true))
        }
        rasterize(plane, width, height, points, inks)
      }
      if (!scratch) scratch = document.createElement('canvas')
      if (scratch.width < width) scratch.width = width
      if (scratch.height < height) scratch.height = height
      const pen = scratch.getContext('2d')
      const image = pen.createImageData(width, height)
      const ground = groundAt((left + width / 2) / scale, (above + height / 2) / scale)
      const bg = ground ? [ground[4], ground[5], ground[6]] : null
      const shown = bg ? bg.map(display) : null
      for (let p = 0; p < size; p += 4) {
        const a = Math.min(1, plane[p + 3])
        if (!(a > 0)) continue
        if (bg && a < 0.999) {
          const r = display(plane[p] + bg[0] * (1 - a)), g = display(plane[p + 1] + bg[1] * (1 - a)), b = display(plane[p + 2] + bg[2] * (1 - a))
          const s = Math.min(1, Math.max(a, alphaFor(shown[0], r), alphaFor(shown[1], g), alphaFor(shown[2], b)))
          image.data[p] = 255 * (shown[0] + (r - shown[0]) / s) + 0.5
          image.data[p + 1] = 255 * (shown[1] + (g - shown[1]) / s) + 0.5
          image.data[p + 2] = 255 * (shown[2] + (b - shown[2]) / s) + 0.5
          image.data[p + 3] = 255 * s + 0.5
        } else {
          for (let c = 0; c < 3; c++) image.data[p + c] = 255 * display(plane[p + c] / a) + 0.5
          image.data[p + 3] = 255 * a + 0.5
        }
      }
      pen.putImageData(image, 0, 0)
      ctx.save()
      try {
        if (clipTo(slot)) {
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.globalAlpha = 1
          ctx.drawImage(scratch, 0, 0, width, height, left, above, width, height)
        }
      } finally {
        ctx.restore()
      }
    }
    k = end
  }
}
