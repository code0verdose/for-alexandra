import { Matrix4, Vector3 } from 'three'
import { pose } from './pose.util.ts'
import { smooth } from './timeline.util.ts'
import { initial, type View } from './view.util.ts'

// Orthographic projection shared with the flower. Keep depth in scene units.
export function skyFrame(view: View, w: number, h: number, growth: number) {
  const { rotation, offset, scale } = pose(view, w, h, growth)
  const pixels = scale * view.zoom
  const viewport = new Matrix4()
    .makeScale(pixels, -pixels, 1)
    .setPosition(w / 2, h / 2, 0)
  return viewport.multiply(
    new Matrix4().makeRotationFromEuler(rotation).setPosition(offset),
  )
}

// Turn a flight defined in the original view into world coordinates, then
// project it through the live camera. Z is measured in world units.
export function skyOrbit(view: View, w: number, h: number, growth: number) {
  return skyFrame(view, w, h, growth).multiply(
    skyFrame(initial, w, h, growth).invert(),
  )
}

const glyphs = Array.from('A♡а愛x.*♡яe+나·v♡Aल.✧хА*°oآ心a+')
const drops = Array.from('AաxЯeնևLаսJяրvлiԱe')
const { sin, cos, PI } = Math
type Kind = 'star' | 'float' | 'fall'
function scatter(kind: Kind, count: number, seed: number, inner = false) {
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  return Array.from({ length: count }, (_, i) => {
    const angle = (i + 0.25) * 2.399963
    const radius = inner ? 1.8 + rand() * 3.2 : Math.sqrt(6 + rand() * 149)
    return {
      kind,
      inner,
      x: radius * cos(angle),
      z: radius * sin(angle),
      y: inner ? -8 + rand() * 7 : -12 + rand() * 20,
      phase: rand(),
      speed: 0.64 + 0.76 * rand(),
      size: rand(),
      symbol:
        kind === 'star'
          ? i % 4
          : kind === 'float'
            ? 4 + (i % glyphs.length)
            : 4 + glyphs.length + (i % drops.length),
    }
  })
}
export const skyParticles = [
  ...scatter('star', 1710, 921),
  ...scatter('star', 420, 824, true),
  ...scatter('float', 138, 621),
  ...scatter('float', 42, 701, true),
  ...scatter('fall', 94, 91),
]
type Particle = (typeof skyParticles)[number]

// Motion is evaluated before the camera transform, including the direction
// of gravity. Each drop fades through the ends of its orbit before recycling.
export function sampleSky(
  p: Particle,
  time: number,
  afterBloom: number,
  point: Vector3,
) {
  point.set(p.x, p.y, p.z)
  if (p.kind === 'star') return 0.32 + 0.68 * p.size
  const phase = p.phase * 2 * PI
  if (p.kind === 'fall') {
    const t = (p.phase + (afterBloom * p.speed) / 28) % 1
    point.y = 5 - 15 * t
    point.x += 0.42 * sin(t * PI * 4 + phase)
    point.z += 0.31 * cos(t * PI * 3 + phase)
    return (
      smooth(afterBloom / 2) * smooth(t / 0.14) * smooth((1 - t) / 0.19) * 0.68
    )
  }
  point.x += 0.115 * cos(phase + time * 0.31)
  point.y += 0.14 * sin(phase + time * 0.24)
  point.z += 0.11 * sin(phase + time * 0.29)
  return 0.56 + 0.15 * cos(time * 0.52 + phase)
}

// Cache the soft edges and glow once. The sky can keep drifting after the
// WebGL renderer has gone idle without redrawing the petals.
function sprites() {
  const image = document.createElement('canvas')
  image.width = 512
  image.height = Math.ceil((glyphs.length + drops.length + 4) / 8) * 64
  const c = image.getContext('2d')!
  c.font = '500 32px Menlo,monospace'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  const colors = ['#c0d5ff', '#e1daff', '#ffe0ce', '#fff6dd']
  const ink = ['#ffce99', '#ffadc9', '#f9b3cf', '#c8cfff']
  ;['', '', '', '', ...glyphs, ...drops].forEach((ch, i) => {
    const x = (i % 8) * 64 + 32,
      y = Math.floor(i / 8) * 64 + 32
    c.fillStyle = c.shadowColor = ch ? ink[i % 4] : colors[i]
    if (ch) {
      c.shadowBlur = 11
      c.fillText(ch, x, y)
      c.shadowBlur = 5
      c.fillText(ch, x, y)
    } else {
      c.shadowBlur = 12
      c.beginPath()
      c.arc(x, y, 7, 0, 2 * PI)
      c.fill()
    }
  })
  return image
}
export function makeSky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const atlas = sprites()
  const point = new Vector3()
  return function drawSky(
    view: View,
    growth: number,
    time: number,
    afterBloom: number,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(window.devicePixelRatio, 2, 2700 / Math.max(w, h))
    if (
      canvas.width !== Math.round(w * dpr) ||
      canvas.height !== Math.round(h * dpr)
    ) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const frame = skyFrame(view, w, h, growth)
    const density = smooth((growth - 0.24) / 0.76)
    const fade = 1 - 0.94 * smooth((view.zoom - 1) / 1.6)
    const zoom = Math.min(1.65, Math.sqrt(view.zoom))
    for (const p of skyParticles) {
      if (p.inner && density === 1) continue
      const light = sampleSky(p, time, afterBloom, point)
      if (!light) continue
      const { x, y, z } = point.applyMatrix4(frame)
      if (x < -28 || x > w + 28 || y < -28 || y > h + 28 || z >= 1) continue
      const proximity = smooth((z + 13) / 12)
      const alpha =
        light *
        fade *
        (p.inner ? 1 - density : 1) *
        smooth((1 - z) / 3) *
        (0.56 + 0.44 * proximity)
      if (alpha < 0.01) continue
      const star = p.kind === 'star'
      const size = star
        ? 4.5 + 6 * p.size ** 5
        : (22 + 14 * p.size) * zoom * (0.7 + 0.49 * proximity)
      const turn = star
        ? 0
        : (p.phase - 0.5) * 1.26 + 0.25 * sin(time * p.speed * 0.49 + p.x)
      const a = cos(turn) * dpr,
        b = sin(turn) * dpr
      ctx.setTransform(a, b, -b, a, x * dpr, y * dpr)
      ctx.globalAlpha = alpha
      ctx.drawImage(
        atlas,
        (p.symbol % 8) * 64,
        Math.floor(p.symbol / 8) * 64,
        64,
        64,
        -size / 2,
        -size / 2,
        size,
        size,
      )
    }
    ctx.resetTransform()
    ctx.globalAlpha = 1
  }
}
