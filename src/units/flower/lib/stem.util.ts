import { Vector3 } from 'three'
import { smooth } from './timeline.util.ts'
export const tilt = 0.245,
  lean = -0.037
export const axis = new Vector3(0, 1, 0)
  .applyAxisAngle(new Vector3(1, 0, 0), tilt)
  .applyAxisAngle(new Vector3(0, 0, 1), lean)
export const base = axis.clone().multiplyScalar(-1.43)
export const rootT = 0.91
export const stemLength = 5.68
// The neck follows the floral axis, then bends gently between the nodes.
export function stem(t: number) {
  const { sin } = Math
  const rise = -stemLength * t
  const natural = new Vector3(
    0.29 * sin(6.45 * t) - 0.08 * t + 0.047 * sin(22 * t) + 0.018 * sin(38 * t),
    rise,
    0.18 * sin(6.1 * t) + 0.052 * sin(17 * t),
  )
  return axis
    .clone()
    .multiplyScalar(rise / axis.y)
    .lerp(natural, smooth(t / 0.31))
    .add(base)
}
export const root = stem(rootT)
