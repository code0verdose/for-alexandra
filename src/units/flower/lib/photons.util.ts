import { skyOrbit } from './sky.util'
import { root, base, stemLength, rootT } from './stem.util'
import { pose } from './pose.util'
import { Vector3 } from 'three'
import type { View } from './view.util'
import { arrivals, smooth, timeline } from './timeline.util.ts'
const chars = Array.from('ԱAЯ愛αսشあमЕ♡사აΩիÖй香AրЖորИ사あX')
const { sin, cos, PI } = Math
// Target the same moving stem and camera as the vertex shader, in screen space.
function target(ms: number, i: number, w: number, h: number, view: View) {
  if (ms < 2000)
    return [w * 0.5 + sin(i * 3) * w * 0.074, h * 0.4 - 0.02 * h * cos(i * 2)]
  const { growth: g, bloom } = timeline(ms)
  const { rotation, offset, scale } = pose(view, w, h, g)
  const rise = smooth(g / 0.34),
    bend = smooth((g - 0.105) / 0.305),
    mature = smooth((g - 0.22) / 0.78)
  let x =
    root.x +
    rise *
      ((0.39 * (cos(3.48) - 1) * (1 - bend) + (base.x - root.x) * 0.32 * bend) *
        (1 - mature) +
        (base.x - root.x) * mature)
  let y =
    root.y +
    rise *
      (((1.18 + 0.44 * sin(3.8)) * (1 - bend) +
        stemLength * rootT * 0.48 * bend) *
        (1 - mature) +
        stemLength * rootT * mature)
  const bud = smooth((g - 0.53) / 0.455)
  const lean = 0.075 * (1 - smooth((g - 0.6) / 0.37))
  x += bud * (-sin(lean) + (0.61 + 1.44 * bloom) * sin(i * 2.4))
  y += bud * (1.16 * cos(lean) + (0.63 + 0.5 * bloom) * cos(i * 2.4))
  if (i === 10 || i === 11 || i === 12) {
    x += (i === 11 ? -1 : 1) * 0.86
    y -= 0.75
  }
  const t = new Vector3(x, y, root.z + bud * (0.2 + 0.4 * bloom))
    .applyEuler(rotation)
    .add(offset)
  return [w * 0.5 + t.x * scale * view.zoom, h * 0.5 - t.y * scale * view.zoom]
}
export function photons(el: HTMLCanvasElement, ms: number, view: View) {
  const w = el.clientWidth,
    h = el.clientHeight,
    dpr = Math.min(2, devicePixelRatio)
  const ctx = el.getContext('2d')
  if (!ctx || !w || !h) return
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const orbit = skyOrbit(view, w, h, timeline(ms).growth)
  arrivals.forEach((hit, i) => {
    const time = (ms - hit) * (hit < 2800 ? 1.35 : 3.15)
    const duration = 1510 + 310 * sin(i * 7)
    if (time < -duration || time > 460) return
    const [tx, ty] = target(Math.max(hit, ms), i, w, h, view)
    const side = i % 2 ? 1 : -1
    const source = new Vector3(
      w * (0.5 + side * (0.36 + 0.105 * cos(i * 3.71))),
      h * (0.45 + 0.33 * sin(i * 11.24)),
      -2.6 - 1.4 * cos(i * 8.1),
    ).applyMatrix4(orbit)
    const arc = new Vector3(side * w * 0.035, h * 0.15 * cos(i * 2), 0.75)
      .applyMatrix4(orbit)
      .sub(new Vector3().applyMatrix4(orbit))
    const f = Math.max(0, 1 + Math.min(0, time) / duration)
    function point(t: number) {
      const p = t * t,
        curve = sin(t * PI)
      return [
        source.x + (tx - source.x) * p + curve * arc.x,
        source.y + (ty - source.y) * p + curve * arc.y,
      ]
    }
    const [x, y] = point(f)
    const color = i % 3 === 0 ? '255,180,201' : '255,216,154'
    ctx.save()
    ctx.globalAlpha = smooth(f * 4) * (1 - smooth(time / 460))
    const glow = time < 0 ? 9 + 8 * f : 15 + 52 * smooth(time / 460)
    const grad = ctx.createRadialGradient(x, y, 0, x, y, glow)
    grad.addColorStop(0, 'rgba(' + color + ',' + (time < 0 ? 0.36 : 0.95) + ')')
    grad.addColorStop(
      0.33,
      'rgba(' + color + ',' + (time < 0 ? 0.11 : 0.29) + ')',
    )
    grad.addColorStop(1, 'rgba(' + color + ',0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - glow, y - glow, glow * 2, glow * 2)
    for (let k = 1; k < 15; k++) {
      const [a, b] = point(Math.max(0, f - k * 0.0055))
      ctx.fillStyle =
        'rgba(' +
        color +
        ',' +
        (1 - k / 15) * 0.68 * (1 - smooth(time / 150)) +
        ')'
      ctx.beginPath()
      ctx.arc(a, b, 1.55 - k * 0.085, 0, 2 * PI)
      ctx.fill()
    }
    if (time < 0) {
      ctx.translate(x, y)
      ctx.rotate(0.6 * sin(i * 1.47 + f * 3))
      ctx.fillStyle = 'rgb(' + color + ')'
      ctx.shadowColor = '#ffb783'
      ctx.shadowBlur = 8
      ctx.font = 13 + 6 * sin(f * PI) + 'px Menlo,monospace'
      ctx.fillText(chars[i % chars.length], 0, 0)
    }
    ctx.restore()
  })
}
