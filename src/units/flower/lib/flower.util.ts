import { base, stem, tilt as flowerTilt, lean } from './stem.util.ts'
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
const { sin, cos, pow, PI, abs, sqrt } = Math
const tau = PI * 2
type Sample = (u: number, v: number) => Vector3
export function flower() {
  let seed = 272
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const jitter = () => random() - 0.5
  let anchor = new Vector3(),
    startAt = 0
  const growth: number[] = []
  let azimuth = 0
  const attachment: number[] = []
  const center: number[] = [],
    along: number[] = [],
    pos: number[] = [],
    uv: number[] = [],
    data: number[] = [],
    tris: number[] = []
  // Stitch parametric surfaces into one draw call. Keep the UVs in world units.
  function grid(
    w: number,
    h: number,
    width: number,
    kind: number,
    tone: number,
    sample: Sample,
  ) {
    const start = pos.length / 3
    const origin = kind === 0 ? sample(0.5, 0.83) : sample(0.5, 0.5)
    // Keep the deterministic sampling sequence aligned with the baked visibility map.
    random()
    random()
    const dir = sample(0.5, 0.92).sub(sample(0.5, 0.56)).normalize()
    const rows = [0]
    let before = sample(0.5, 0)
    for (let j = 1; j <= h; j++) {
      const point = sample(0.5, j / h)
      rows.push(rows[j - 1] + point.distanceTo(before))
      before = point
    }
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const u = i / w,
          v = j / h,
          k = start + j * (w + 1) + i
        const p = sample(u, v)
        attachment.push(azimuth)
        growth.push(anchor.x, anchor.y, anchor.z, startAt)
        pos.push(p.x, p.y, p.z)
        along.push(dir.x, dir.y, dir.z)
        center.push(origin.x, origin.y, origin.z)
        const x = u - 0.5
        // Each longitudinal curve is a baseline. Petals fan from the
        // root, leaves split at the midrib and the stem is wound helically.
        const length = rows[j]
        const across = x * width
        if (kind === 0) {
          uv.push(
            length * 0.94 - x * x * v * 0.16,
            -across * (0.77 + 0.23 * sin(1.57 * v)),
          )
        } else if (kind === 1) {
          // Distance along the midrib and signed distance away from it.
          // Split the two sets of diagonal text baselines in the fragment shader.
          uv.push(length, across * (0.58 + 0.42 * sin(PI * v)))
        } else {
          uv.push(0.83 * length - 0.55 * across, -0.55 * length - 0.83 * across)
        }
        data.push(u, v, kind, tone)
        if (j && i) tris.push(k - w - 2, k - w - 1, k, k - w - 2, k, k - 1)
      }
  }
  const tilted = (p: Vector3) =>
    p.applyAxisAngle(axisX, flowerTilt).applyAxisAngle(axisZ, lean)
  const axisX = new Vector3(1, 0, 0),
    axisZ = new Vector3(0, 0, 1)
  const polar = (r: number, y: number, a: number) =>
    tilted(new Vector3(sin(a) * r, y, cos(a) * r))
  // Each whorl has a different bend, flared lip, cup and depth of scalloping.
  const rings = [
    [7, 2.6, -0.18, 0.71, 0.19, 0.31],
    [8, 2.52, 0.41, 0.69, 0.28, 0.3],
    [8, 2.21, 0.92, 0.7, 0.34, 0.26],
    [9, 1.89, 1.22, 0.63, 0.33, 0.23],
    [10, 1.57, 1.39, 0.54, 0.21, 0.21],
    [11, 1.26, 1.38, 0.5, 0.18, 0.19],
    [12, 0.97, 1.46, 0.48, 0.16, 0.15],
    [12, 0.71, 1.48, 0.49, 0.12, 0.12],
    [10, 0.45, 1.47, 0.66, 0.09, 0.09],
    [7, 0.2, 1.43, 0.81, 0.06, 0.07],
  ]
  rings.forEach(([count, R, Y, span, bulge, reflex], n) => {
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + n * 2.4 + jitter() * 0.19
      const phase = random() * tau,
        b = random() * tau,
        twist = jitter() * 0.44 - 0.19
      const radius = R * (1 + jitter() * 0.12),
        height = Y + jitter() * 0.235
      const start = -1.52 + Math.max(0, n - 3) * 0.24
      const angle = span * (0.92 + random() * 0.25)
      const amp = (n < 4 ? 0.063 : 0.085) * Math.min(1, R * 1.85)
      const tilt = 0.28 * jitter()

      grid(
        n < 5 ? 64 : 40,
        n < 5 ? 36 : 25,
        angle * radius * 2.14,
        0,
        n + random(),
        (u, v) => {
          const x = 2 * u - 1,
            edge = x * x,
            lip = pow(v, 5),
            fan = sin(v * 1.57)
          const flutes =
            sin(x * 6 + phase + v * 2) +
            0.52 * sin(11 * x + b - v) +
            0.25 * cos(21 * x + phase + v * 3) +
            0.13 * sin(39 * x + b)
          const frill =
            sin(8 * x + b) +
            0.46 * sin(16 * x + phase) +
            0.23 * cos(31 * x + b) +
            0.16 * sin(49 * x - phase)
          const sweep =
            a +
            x * angle * (0.57 + 0.43 * fan) +
            twist * (1 - v) +
            0.048 * sin(phase + v * 4)
          const tip = 1 - sqrt(1 - 0.999 * pow(abs(x), 2.13))
          const rise = v * (1 - 0.35 * tip)
          const r =
            radius * (0.095 + 0.905 * fan) -
            0.21 * R * pow(v, 6) * Math.min(n * 0.21, 1) -
            reflex * (fan - lip) +
            bulge * sin(PI * v) +
            v * (0.105 * R * x - 0.139 * R * tip) +
            amp * flutes * v * v
          const y =
            start +
            (height - start) * rise +
            reflex * (sin(PI * v) * 0.48 - 0.09 * pow(v, 12)) +
            v * (tilt * x - 0.18 * edge) +
            amp * (frill * lip + 0.35 * flutes * v)
          return polar(r, y, sweep)
        },
      )
    }
  })
  function branch(path: (t: number) => Vector3, r: number) {
    grid(20, path === stem ? 155 : 55, tau * r, 2, random(), (u, v) => {
      const d = path(v + 0.001)
          .sub(path(v))
          .normalize(),
        normal = d.clone().cross(axisZ).normalize()
      const bump = (at: number, spread: number) =>
        Math.exp(-(((v - at) / spread) ** 2))
      const profile =
        path === stem
          ? (1 -
              0.13 * v +
              0.09 * sin(v * 29) +
              0.038 * sin(v * 67) +
              0.46 * bump(0.44, 0.024) +
              0.33 * bump(0.515, 0.018) +
              0.25 * bump(0.75, 0.027) +
              0.14 * bump(0.203, 0.018)) *
            (0.45 + 0.55 * Math.min(1, v * 45) + 0.68 * bump(0.038, 0.021))
          : 1 - 0.24 * v
      return path(v).addScaledVector(
        normal.applyAxisAngle(d, u * tau),
        r * profile * (1 + 0.059 * sin(3 * u * tau - 42 * v)),
      )
    })
  }
  anchor = base
  startAt = -1
  branch(stem, 0.152)
  startAt = 0.52
  function leaf(
    root: Vector3,
    delta: Vector3,
    breadth: number,
    roll: number,
    shade: number,
  ) {
    const side = new Vector3(-delta.y, delta.x, 0)
      .normalize()
      .applyAxisAngle(delta.clone().normalize(), roll)
    grid(24, 70, breadth * 2, 1, shade, (u, v) => {
      const x = 2 * u - 1,
        w = pow(sin(v * PI), 0.89) * (1.17 - 0.48 * v)
      const p = root
        .clone()
        .addScaledVector(delta, v)
        .addScaledVector(side, x * w * breadth * (1 + 0.025 * sin(130 * v)))
      p.y += 0.22 * sin(PI * v) + 0.043 * sin(8 * v) * x
      p.z +=
        w *
        (0.13 * abs(x) +
          0.09 * sin(6 * v) * x +
          0.012 * cos((v - 0.21 * abs(x)) * 44) +
          0.06 * pow(1 - abs(x), 9))
      return p
    })
  }
  // A continuous cup at the neck separates into six recurved blades.
  for (let i = 0; i < 6; i++) {
    azimuth = ((i + 0.31) * tau) / 6
    const length = 1.54 + 0.12 * cos(3.17 * i + 0.6)
    grid(24, 70, 0.87, 1, 0.78 + 0.09 * sin(i * 2.41), (u, v) => {
      const x = 2 * u - 1
      const wave = sin(PI * v)
      const span = 0.565 * (1 - pow(v, 1.44)) + 0.07 * wave
      const angle = azimuth + span * x + 0.12 * wave - 0.085 * v
      const r = 0.15 + length * pow(v, 1.1)
      const h =
        -1.43 -
        0.36 +
        0.25 * sin(PI * v * 1.45) -
        0.19 * v +
        0.103 * x * x * wave -
        0.064 * wave * (1 - abs(x))
      return polar(r, h, angle)
    })
  }
  azimuth = 0
  for (const [h, s, l, z] of [
    [0.44, -1, 1.14, 0.27],
    [0.515, 1, 1.1, 0.53],
    [0.76, 1, 0.91, -0.13],
  ]) {
    const origin = stem(h)
    anchor = origin
    startAt = h > 0.6 ? 0.27 : h > 0.5 ? 0.18 : 0.245
    const turn = h > 0.6 ? -0.86 : s < 0 ? 0.18 : 0.94
    const vertical = new Vector3(0, 1, 0)
    const fan = (x: number, y: number, z: number) =>
      new Vector3(x, y, z).applyAxisAngle(vertical, turn)
    const path = (v: number) =>
      origin.clone().add(fan(s * v * l, 0.58 * v - 0.07 * sin(3 * v), v * z))
    branch(path, 0.041)
    leaf(path(1), fan(s * 1.53 * l, 0.99, 0.36), 0.41, 0.24 * s, 0.88)
    leaf(path(0.8), fan(s * 1.36 * l, -0.41, 0.49), 0.37, -0.52 * s, 0.72)
    leaf(path(0.66), fan(s * 0.68 * l, 1.19, -0.3), 0.3, 0.65 * s, 0.57)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('azimuth', new Float32BufferAttribute(attachment, 1))
  geo.setAttribute('growth', new Float32BufferAttribute(growth, 4))
  geo.setAttribute('center', new Float32BufferAttribute(center, 3))
  geo.setAttribute('along', new Float32BufferAttribute(along, 3))
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('part', new Float32BufferAttribute(data, 4))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  return geo
}
