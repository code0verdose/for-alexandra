// Integrate sky visibility over a sphere with orthographic depth maps at build time.
import { flower } from '../src/units/flower/lib/flower.util.ts'
import { writeFile } from 'node:fs/promises'
const g = flower(),
  p = g.attributes.position.array,
  index = g.index.array
const n = p.length / 3,
  W = 768,
  D = 144
const arr = () => new Float32Array(n)
const z = arr(),
  x = arr(),
  y = arr(),
  vis = arr(),
  depth = new Float32Array(W * W)
let total = 0
for (let i = 0; i < D; i++) {
  const a = 2.399963 * i,
    b = Math.asin(((i + 0.5) / D) * 2 - 1)
  const ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b)
  const weight =
    0.17 + Math.max(0, -0.45 * sa * cb + 0.72 * sb + 0.52 * ca * cb)
  total += weight
  depth.fill(-100)
  for (let j = 0; j < n; j++) {
    const u = p[3 * j],
      v = p[3 * j + 1],
      r = p[3 * j + 2],
      t = sa * u + ca * r
    x[j] = (ca * u - sa * r) * 121 + W / 2
    y[j] = (cb * v - sb * t) * 121 + W / 2
    z[j] = sb * v + cb * t
  }
  for (let j = 0; j < index.length; j += 3) {
    const A = index[j],
      B = index[j + 1],
      C = index[j + 2],
      x0 = x[A],
      y0 = y[A]
    const dx = x[B] - x0,
      ex = x[C] - x0,
      dy = y[B] - y0,
      ey = y[C] - y0
    const det = dx * ey - ex * dy
    if (Math.abs(det) < 0.0001) continue
    const x1 = Math.max(0, Math.ceil(Math.min(x0, x[B], x[C]))),
      x2 = Math.min(W - 1, Math.max(x0, x[B], x[C]))
    const y1 = Math.max(0, Math.ceil(Math.min(y0, y[B], y[C]))),
      y2 = Math.min(W - 1, Math.max(y0, y[B], y[C]))
    for (let r = y1; r <= y2; r++)
      for (let s = x1; s <= x2; s++) {
        const u = ((s - x0) * ey - (r - y0) * ex) / det,
          v = ((r - y0) * dx - (s - x0) * dy) / det
        if (u < 0 || v < 0 || u + v > 1) continue
        const k = r * W + s
        depth[k] = Math.max(
          depth[k],
          z[A] + u * (z[B] - z[A]) + v * (z[C] - z[A]),
        )
      }
  }
  for (let j = 0; j < n; j++) {
    const u = Math.round(x[j]),
      v = Math.round(y[j])
    if (u < 0 || u >= W || v < 0 || v >= W) continue
    const d = depth[v * W + u] - z[j]
    vis[j] += weight * (d < 0.018 ? 1 : Math.exp(-6 * d) * 0.42)
  }
}
await writeFile(
  'assets/light.bin',
  Uint8Array.from(vis, (v) => Math.round((255 * v) / total)),
)
