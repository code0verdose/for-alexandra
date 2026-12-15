import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three'

const { sin, cos, exp } = Math
const letters = Array.from('amxnhzrvtswqojlceuygfԱսՍնքԼծжядлвкшя')
const marks = Array.from('.,+*/;:=-_~^|#%:@*\\~;')
export const glyphs = letters.concat(marks)
// This is the same point on the spine as mature(rootT) in the vertex shader.
export const rootT = 0.91
const t = rootT
export const root = new Vector3(
  -1.43 * 0.12 +
    0.62 * sin(5.3 * t) -
    0.59 * t +
    0.052 * sin(22 * t) +
    0.022 * sin(38 * t),
  -1.43 * 0.768 - 6 * t,
  -1.43 * 0.629 + 0.26 * sin(6 * t) + 0.084 * sin(17 * t),
)
export function soilGeometry() {
  let seed = 1015
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const positions: number[] = [],
    grains: number[] = []
  // Sample a rippled patch of ground in concentric furrows with eroded edges.
  for (let ring = 0; ring < 49; ring++) {
    const radius = ring * 0.1
    const count = Math.max(1, Math.round(radius * 58))
    const turn = rand() * 6.28
    for (let k = 0; k < count; k++) {
      const a = (k * 2 * Math.PI) / count + turn
      const r = ring === 0 ? 0 : radius + 0.059 * (rand() - 0.5)
      const x = r * cos(a),
        z = r * sin(a)
      const edge =
        r / (4.34 + 0.29 * sin(3 * a) + 0.31 * cos(5 * a) + 0.14 * sin(9 * a))
      const ripple =
        0.069 * sin(x * 3 + sin(z * 2)) +
        0.048 * cos(4 * z + x * 2) +
        0.024 * sin(8 * x - 7 * z)
      const contour = Math.sin(9 * r + sin(a * 3) + 0.5 * cos(6 * a))
      const y =
        -0.18 * (1 - exp(-r * r)) -
        0.46 * edge ** 3 +
        Math.min(r, 1) * (ripple + 0.05 * contour) +
        0.063 * (rand() - 0.5)
      if (edge > 1 + rand() * 0.13) continue
      positions.push(
        root.x + x + 0.49 * (1 - exp(-r * r * 0.25)),
        root.y + y,
        root.z + z,
      )
      const light =
        (0.8 + 0.22 * contour - (0.18 * x) / 4) *
        (0.54 + rand() * 0.55) *
        Math.max(0, 1 - edge ** 3) *
        (0.55 + 0.45 * Math.min(r, 1))
      const symbol =
        k % 2 === 0
          ? Math.floor(rand() * letters.length)
          : letters.length + Math.floor(rand() * marks.length)
      grains.push(symbol, light, 0.078 + 0.054 * rand(), (rand() - 0.5) * 1.33)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('grain', new Float32BufferAttribute(grains, 4))
  return g
}

export function makeSoil() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 512
  const ctx = atlas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 47px Menlo,monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  glyphs.forEach((c, i) =>
    ctx.fillText(c, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32),
  )
  const texture = new CanvasTexture(atlas)
  const mat = new ShaderMaterial({
    uniforms: { atlas: { value: texture }, pixels: { value: 1 } },
    depthWrite: false,
    transparent: true,
    vertexShader: `
     attribute vec4 grain;
     uniform float pixels;
     varying vec4 info;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp(grain.z*pixels,3.,160.);
       info=grain;
     }`,
    fragmentShader: `
     uniform sampler2D atlas;
     varying vec4 info;
     void main(){
       float a=info.w;
       vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*(gl_PointCoord-.5)+.5;
       if(any(greaterThan(abs(uv-.5),vec2(.49))))discard;
       vec2 cell=vec2(mod(info.x,8.),floor(info.x/8.));
       float glyph=texture2D(atlas,vec2(0.,1.)+(cell+uv)*vec2(.125,-.125),-.45).a;
       vec3 tone=mix(vec3(.57,.27,.20),vec3(1.,.72,.51),smoothstep(.28,1.,info.y));
       gl_FragColor=vec4(tone,clamp(glyph*info.y*.82,0.,1.));
     }`,
  })
  return new Points(soilGeometry(), mat)
}
