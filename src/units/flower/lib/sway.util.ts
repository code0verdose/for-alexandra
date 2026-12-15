export const still = { angle: 0, velocity: 0 }
// Exact damped spring between input samples, independent of the frame rate.
export function sway(state: typeof still, delta: number, seconds: number) {
  if (seconds > 0.75) return still
  if (state === still && delta === 0) return still
  const dt = Math.max(0, seconds)
  const v = Math.max(-0.37, Math.min(0.37, state.velocity - 0.91 * delta))
  const decay = Math.exp(-4.9 * dt),
    sin = Math.sin(11 * dt),
    cos = Math.cos(11 * dt)
  const a = state.angle
  const angle = Math.max(
    -0.027,
    Math.min(0.027, decay * (a * cos + ((v + 4.9 * a) * sin) / 11)),
  )
  const velocity =
    decay * (v * cos - ((4.9 * v + (121 + 4.9 ** 2) * a) * sin) / 11)
  return Math.abs(angle) < 0.00008 && Math.abs(velocity) < 0.001
    ? still
    : { angle, velocity }
}
