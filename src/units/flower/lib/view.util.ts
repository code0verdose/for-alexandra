export const initial = { zoom: 1, x: 0, y: 0, pitch: 0, yaw: 0 }
export type View = typeof initial
export const limit = (x: number, l: number, h: number) =>
  Math.min(h, Math.max(l, x))
function bounded(a: View) {
  const edge = 0.49 * (a.zoom - 1)
  if (edge <= 0) return { ...a, x: 0, y: 0 }
  return { ...a, x: limit(a.x, -edge, edge), y: limit(a.y, -edge, edge) }
}
export function zoomAt(a: View, z: number, px = 0, py = 0) {
  if (!Number.isFinite(z)) return a
  const zoom = limit(z, 0.82, 24)
  return bounded({
    ...a,
    zoom,
    x: px + ((a.x - px) * zoom) / a.zoom,
    y: py + ((a.y - py) * zoom) / a.zoom,
  })
}
export function move(a: View, dx: number, dy: number, orbit = a.zoom < 2) {
  return orbit
    ? { ...a, yaw: a.yaw + dx * 4, pitch: limit(a.pitch + dy * 3, -0.4, 1.2) }
    : bounded({ ...a, x: a.x + dx, y: a.y + dy })
}

// A sparse projection of the actual mesh keeps part of the flower in frame after long pans.
export function constrain(
  a: View,
  points: ArrayLike<number>,
  scale: number,
  pivotX = 0,
  pivotZ = 0,
) {
  if (a.zoom <= 1.2) return a
  const cy = Math.cos(a.yaw),
    sy = Math.sin(a.yaw),
    cp = Math.cos(a.pitch + 0.155),
    sp = Math.sin(a.pitch + 0.155)
  let distance = Infinity,
    x = 0,
    y = 0
  for (let i = 0; i < points.length; i += 3 * 13) {
    const dx0 = points[i] - pivotX,
      dz0 = points[i + 2] - pivotZ
    const height = points[i + 1] * cp - (-dx0 * sy + dz0 * cy) * sp
    const dx = a.x + (dx0 * cy + dz0 * sy) * scale * a.zoom
    const dy = a.y - height * scale * a.zoom
    const d = dx * dx + dy * dy
    if (d < 0.026) return a
    if (d < distance) {
      distance = d
      x = dx
      y = dy
    }
  }
  const amount = 1 - 0.16 / Math.sqrt(distance)
  return { ...a, x: a.x - x * amount, y: a.y - y * amount }
}
