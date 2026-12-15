import { makeSky } from '../lib/sky.util'
import { sway, still } from '../lib/sway.util'
import { frameY } from '../lib/pose.util'
import { initial, limit, move, zoomAt, type View } from '../lib/view.util'

import { timeline, cycleTime } from '../lib/timeline.util'
import { photons as drawPhotons } from '../lib/photons.util'
export function controller(
  canvas: HTMLCanvasElement,
  draw: (
    a: View,
    gather?: number,
    bloom?: number,
    ms?: number,
    lean?: number,
    nod?: number,
  ) => void,
  constrainView: (a: View) => View,
  overlay: HTMLCanvasElement,
  sky: HTMLCanvasElement,
) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  let frame = 0,
    last = 0,
    target = initial,
    current = initial
  const start = performance.now()
  let playing = !reduced.matches
  const drawSky = makeSky(sky)
  let settledAt: number | undefined
  let lastSky = 0
  let idle = 0
  function drift(time: number) {
    if (reduced.matches || settledAt === undefined) {
      idle = 0
      return
    }
    if (time - lastSky >= 1000 / 30 - 1) {
      drawSky(current, 1, (time - start) / 1000, (time - settledAt) / 1000)
      lastSky = time
    }
    idle = requestAnimationFrame(drift)
  }
  let lastGrowth = -1
  let previous = initial,
    horizontal = still,
    vertical = still
  function stop() {
    if (!playing) return
    playing = false
    overlay.width = 1
    update(target)
  }
  const pts = new Map<number, { x: number; y: number }>()
  const dim = () => Math.min(canvas.clientWidth, canvas.clientHeight)
  function paint(time: number) {
    const step = reduced.matches
      ? 1
      : 1 - Math.exp(-Math.min(50, time - last) / 73)
    const seconds = (time - last) / 1000
    last = time
    let diff = 0
    const next = { ...current }
    for (const k of Object.keys(current) as (keyof View)[]) {
      const dv = target[k] - current[k]
      next[k] += dv * step
      diff += Math.abs(dv)
    }
    current = diff < 0.0004 || step === 1 ? target : next
    const ms = playing ? cycleTime(Math.max(0, time - start)) : 11220
    const phase = timeline(ms)
    if (playing && phase.done) {
      playing = false
      overlay.width = 1
    }
    if (phase.done) settledAt ??= time
    drawSky(
      current,
      phase.growth,
      reduced.matches ? 0 : (time - start) / 1000,
      reduced.matches || settledAt === undefined
        ? 0
        : (time - settledAt) / 1000,
    )
    lastSky = time
    if (playing && ms >= 0) drawPhotons(overlay, ms, current)
    if (phase.done && !reduced.matches) {
      horizontal = sway(horizontal, current.yaw - previous.yaw, seconds)
      vertical = sway(vertical, current.pitch - previous.pitch, seconds)
    } else {
      horizontal = vertical = still
    }
    previous = current
    draw(
      current,
      phase.growth,
      phase.bloom,
      ms,
      horizontal.angle,
      vertical.angle,
    )
    lastGrowth = phase.growth
    frame =
      current === target &&
      !playing &&
      horizontal === still &&
      vertical === still
        ? 0
        : requestAnimationFrame(paint)
    if (!frame && !reduced.matches) idle = requestAnimationFrame(drift)
  }
  function update(a: View, snap = false) {
    if (!playing || lastGrowth > 0.92) a = constrainView(a)
    lastGrowth = -1
    target = a
    if (snap) current = a
    if (!frame) {
      cancelAnimationFrame(idle)
      idle = 0
      last = performance.now()
      frame = requestAnimationFrame(paint)
    }
  }
  function zoom(factor: number, x = 0, y = 0, snap = false) {
    // When the gesture starts over empty space use the flower as its anchor.
    const d = Math.hypot(x - target.x, y - target.y) / target.zoom
    if (d > 0.6 && factor > 1 && target.zoom === 1) {
      x = 0
      y = 0
    }
    update(zoomAt(target, target.zoom * factor, x, y), snap)
  }
  function reset() {
    update(initial)
  }
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  const point = (ev: MouseEvent) => ({
    x: (ev.clientX - canvas.clientWidth * 0.5) / dim(),
    y:
      (ev.clientY -
        canvas.clientHeight *
          frameY(canvas.clientWidth, canvas.clientHeight, target.pitch)) /
      dim(),
  })
  canvas.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault()
      const p = point(ev)
      zoom(
        Math.exp(
          -limit(
            ev.deltaY * (ev.deltaMode ? 16 : 1) * (ev.ctrlKey ? 0.009 : 0.0026),
            -0.68,
            0.68,
          ),
        ),
        p.x,
        p.y,
      )
    },
    { ...opts, passive: false },
  )
  canvas.addEventListener(
    'dblclick',
    (ev) => {
      const p = point(ev)
      if (target.zoom >= 3) reset()
      else zoom(6 / target.zoom, p.x, p.y)
    },
    opts,
  )
  canvas.addEventListener(
    'pointerdown',
    (ev) => {
      if (ev.button !== 0) return
      canvas.setPointerCapture(ev.pointerId)
      pts.set(ev.pointerId, point(ev))
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (ev) => {
      const prev = pts.get(ev.pointerId)
      if (!prev) return
      const p = point(ev)
      pts.set(ev.pointerId, p)
      if (pts.size === 1) update(move(target, p.x - prev.x, p.y - prev.y), true)
      else if (pts.size === 2) {
        const other = [...pts.values()].find((v) => v !== p)!
        const dist = (v: typeof p) => Math.hypot(v.x - other.x, v.y - other.y)
        if (dist(prev) > 0.003)
          zoom(
            dist(p) / dist(prev),
            (prev.x + other.x) * 0.5,
            (prev.y + other.y) * 0.5,
            true,
          )
      }
    },
    opts,
  )
  for (const event of [
    'lostpointercapture',
    'pointerup',
    'pointercancel',
  ] as const)
    canvas.addEventListener(event, (ev) => pts.delete(ev.pointerId), opts)
  window.addEventListener(
    'keydown',
    (ev) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return
      switch (ev.key) {
        case '+':
        case '=':
          zoom(1.6)
          break
        case '-':
          zoom(1 / 1.6)
          break
        case 'End':
          stop()
          break
        case '0':
        case 'Home':
          reset()
          break
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown': {
          const x =
            Number(ev.key === 'ArrowRight') - Number(ev.key === 'ArrowLeft')
          const y =
            Number(ev.key === 'ArrowDown') - Number(ev.key === 'ArrowUp')
          update(move(target, x * 0.065, y * 0.065))
          break
        }
        default:
          return
      }
      ev.preventDefault()
    },
    opts,
  )
  const observer = new ResizeObserver(() => {
    update(target)
  })
  observer.observe(canvas)
  draw(
    initial,
    playing ? 0 : 1,
    playing ? 0 : 1,
    playing ? cycleTime(0) : 11220,
  )
  update(initial)
  return {
    dispose() {
      abort.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(idle)
    },
  }
}
