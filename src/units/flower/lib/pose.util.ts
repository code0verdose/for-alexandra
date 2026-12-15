import { Euler, Vector3 } from 'three'
import type { View } from './view.util'
import { smooth } from './timeline.util.ts'
import { root } from './soil.util.ts'
export const sceneScale = (w: number, h: number) =>
  Math.min(h / 10.65, w / 7.35)
export const frameY = (w: number, h: number, pitch: number) =>
  0.5 - (2.39 * Math.cos(pitch) * sceneScale(w, h)) / h
export function pose(view: View, w: number, h: number, g: number) {
  const d = Math.min(w, h)
  const focus = 1 - smooth((g - 0.23) / 0.77)
  const scale = sceneScale(w, h) * (1 + 1.45 * focus)
  const rotation = new Euler(view.pitch + 0.155, view.yaw, 0, 'XYZ')
  // Interpolate the projected planting point, including the moving camera scale.
  const pivot = new Vector3(-0.32, 0, -0.28).lerp(
    root,
    1 - ((1 - focus) * sceneScale(w, h)) / scale,
  )
  const offset = pivot.clone().applyEuler(rotation).negate()
  offset.x += (view.x * d) / (scale * view.zoom)
  const center = frameY(w, h, view.pitch) * (1 - focus) + 0.815 * focus
  offset.y += (-view.y * d + (0.5 - center) * h) / (scale * view.zoom)
  return { scale, rotation, offset }
}
