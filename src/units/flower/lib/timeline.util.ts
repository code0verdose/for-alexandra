const unit = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (n: number) => {
  const x = unit(n)
  return x * x * (3 - 2 * x)
}
const stem = [
  2800, 3160, 3510, 3870, 4230, 4580, 4920, 5270, 5620, 5970, 6320, 6670, 7020,
  7370, 7700,
]
const petals = [8160, 8480, 8800, 9120, 9440, 9760, 10080, 10400, 10720, 11020]
export const arrivals = [820, 1220, 1620, ...stem, ...petals]
// Absorption supplies a fraction of growth over a short interval, without changing the end pose.
function progress(ms: number, events: number[], end: number) {
  const continuous = unit((ms - events[0]) / (end - events[0]))
  const energy =
    events.reduce((a, hit) => a + smooth((ms - hit) / 200), 0) / events.length
  return 0.73 * continuous + 0.27 * energy
}
export function timeline(ms: number) {
  return {
    growth: smooth(progress(ms, stem, 7900)),
    bloom: progress(ms, petals, 11220),
    done: ms >= 11220,
  }
}

// The short planting sequence is followed by slower growth and petal movement.
export const introDuration = 18000
export function cycleTime(elapsed: number) {
  const ms = elapsed - introDuration
  if (ms < 0) return ms
  if (ms <= 6300) return (ms * 2800) / 6300
  return 2800 + (Math.min(68700, ms - 6300) * 8420) / 68700
}
