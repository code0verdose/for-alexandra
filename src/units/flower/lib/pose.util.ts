import { Euler, Vector3 } from 'three'
import type { View } from './view.util'
import { smooth } from './timeline.util'
export function pose(view: View, w: number, h: number, g: number) {
  const scale = Math.min(h / 7.45, w / 5.94)
  const d = Math.min(w, h)
  const focus = 1 - smooth((g - 0.32) / 0.68)
  const rotation = new Euler(view.pitch, view.yaw, 0, 'YXZ')
  const pivot = new Vector3(-0.76 * focus, -5.03 * focus, -1.07 * focus)
  const offset = pivot.clone().applyEuler(rotation).negate()
  offset.x += (view.x * d) / (scale * view.zoom)
  offset.y += (-view.y * d + (0.087 - 0.408 * focus) * h) / (scale * view.zoom)
  return { scale, rotation, offset }
}
