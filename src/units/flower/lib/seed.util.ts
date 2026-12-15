import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
} from 'three'
import { seedLines } from '../model/seed.constant.ts'
import { smooth } from './timeline.util.ts'
const { sin, cos, PI } = Math

// The seam is on the underside. Each row follows a meridian from heel to tip.
export function seedGeometry() {
  const n = 128,
    m = seedLines.length * 4
  const pos: number[] = [],
    uv: number[] = [],
    tri: number[] = []
  for (let j = 0; j <= m; j++) {
    const v = j / m,
      phi = (v - 0.5) * 2 * PI
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        theta = PI * (u - 0.5)
      const x = sin(theta)
      const a = phi + 0.23 * x - 0.12 * sin(3 * x)
      const radius =
        cos(theta) *
        (1 - 0.34 * x) *
        (0.99 + 0.018 * cos(6 * a + 2 * x) + 0.012 * sin(11 * a))
      pos.push(
        x,
        0.64 * radius * sin(a) + 0.115 * x * x - 0.04,
        0.563 * radius * cos(a),
      )
      uv.push(0.5 + 0.5 * (0.82 * u * 2 - 0.82 + 0.18 * x), v)
      const k = j * (n + 1) + i
      if (i && j) tri.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  return geometry
}

export function seedPose(ms: number) {
  const t = ms / 2800
  const drop = smooth((t - 0.64) / 0.36)
  return {
    drop,
    spin: -0.55 + 1.52 * t,
    size:
      (0.83 + 0.17 * smooth(t / 0.15)) * (1 - 0.91 * smooth((t - 0.64) / 0.29)),
    opacity: smooth(t / 0.1) * (1 - smooth((t - 0.915) / 0.085)),
  }
}
export function makeSeed() {
  const image = document.createElement('canvas')
  image.width = 1536
  image.height = seedLines.length * 80
  const c = image.getContext('2d')!
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillStyle = '#fff'
  seedLines.forEach(({ lang, text }, i) => {
    c.font =
      lang === 'hy'
        ? 'bold 70px Arial, sans-serif'
        : 'bold 68px Menlo, monospace'
    const line = text
    c.save()
    c.translate(image.width * 0.5, (seedLines.length - i - 0.5) * 80)
    c.scale((image.width * 0.994) / c.measureText(line).width, 1)
    c.fillText(line, 0, 1)
    c.restore()
  })
  const atlas = new CanvasTexture(image)
  atlas.anisotropy = 4
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: { atlas: { value: atlas }, opacity: { value: 1 } },
    vertexShader: `
   varying vec2 st;
   varying vec3 N;
   void main(){
     st=uv;
     N=normalMatrix*normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   uniform sampler2D atlas;
   uniform float opacity;
   varying vec2 st;
   varying vec3 N;
   void main(){
     vec3 n=normalize(N);
     float key=dot(n,normalize(vec3(-.44,.66,.76)));
     float edge=pow(1.-max(0.,n.z),2.);
     float strand=mod(floor(32.*st.y),4.);
     vec3 base=mix(vec3(1.,.54,.64),vec3(1.,.85,.65),mod(strand+1.,2.));
     vec3 ink=mix(vec3(.51,.19,.24),base,smoothstep(-.65,.68,key));
     ink+=vec3(.24,.18,.16)*edge+vec3(.09,.16,.24)*smoothstep(.77,1.,key);
     float letter=texture2D(atlas,st,-.25).a;
     if(letter<.02)discard;
     gl_FragColor=vec4(ink,letter*opacity);
   }`,
  })
  return new Mesh(seedGeometry(), mat)
}
