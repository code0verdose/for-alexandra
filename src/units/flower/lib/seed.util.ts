import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector4,
  Vector2,
} from 'three'
import { seedLines } from '../model/seed.constant.ts'
import { assemblyVertex, strandLayout } from './assembly.util.ts'
import { smooth } from './timeline.util.ts'
const { sin, cos, PI } = Math

// The seam is on the underside. Each row follows a meridian from heel to tip.
export function seedGeometry(
  measure: (s: string, lang: string) => number = (s) => s.length * 40,
) {
  const pos: number[] = [],
    uv: number[] = [],
    tri: number[] = [],
    glyph: number[] = [],
    strand: number[] = []
  seedLines.forEach(({ lang }, row) => {
    const cells = strandLayout(row, (s) => measure(s, lang))
    for (const cell of cells) {
      const columns = Math.max(3, Math.ceil((cell.right - cell.left) * 128))
      for (let j = 0; j <= 4; j++) {
        const v = (row + j / 4) / seedLines.length
        const phi = (v - 0.5) * 2 * PI
        for (let i = 0; i <= columns; i++) {
          const h = cell.left + ((cell.right - cell.left) * i) / columns
          // Invert the original non-uniform UV spacing to place the glyph
          // boundaries exactly on the curved surface.
          let theta = PI * (h - 0.5)
          for (let n = 0; n < 4; n++) {
            theta -=
              ((0.82 * theta) / PI + 0.09 * sin(theta) + 0.5 - h) /
              (0.82 / PI + 0.09 * cos(theta))
          }
          const x = sin(theta)
          const a = phi + 0.23 * x - 0.12 * sin(3 * x)
          const radius =
            cos(theta) *
            (1 - 0.34 * x) *
            (0.99 + 0.018 * cos(6 * a + 2 * x) + 0.012 * sin(11 * a))
          const k = pos.length / 3
          pos.push(
            x,
            0.64 * radius * sin(a) + 0.115 * x * x - 0.04,
            0.563 * radius * cos(a),
          )
          uv.push(h, v)
          glyph.push(
            (cell.left + cell.right) / 2,
            cell.word,
            cell.id,
            cell.advance,
          )
          strand.push(cell.language, row, cell.primary)
          if (i && j)
            tri.push(
              k - columns - 2,
              k - columns - 1,
              k,
              k - columns - 2,
              k,
              k - 1,
            )
        }
      }
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('glyph', new Float32BufferAttribute(glyph, 4))
  geometry.setAttribute('strand', new Float32BufferAttribute(strand, 3))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  return geometry
}

export function seedPose(ms: number) {
  const t = Math.max(0, ms) / 2800
  const drop = smooth((t - 0.64) / 0.36)
  return {
    drop,
    spin: -0.55 + 1.52 * t + Math.min(0, ms) * 0.00016,
    size: 1 - 0.91 * smooth((t - 0.64) / 0.29),
    opacity: 1 - smooth((t - 0.915) / 0.085),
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
  c.fontKerning = 'none'
  const font = (lang: string) =>
    lang === 'hy' ? 'bold 70px Arial, sans-serif' : 'bold 68px Menlo, monospace'
  seedLines.forEach(({ lang, text }, i) => {
    c.font = font(lang)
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
    uniforms: {
      atlas: { value: atlas },
      opacity: { value: 1 },
      seconds: { value: 0 },
      layoutSize: { value: new Vector4() },
      orbit: { value: new Vector2() },
    },
    vertexShader: assemblyVertex,
    fragmentShader: `
   uniform sampler2D atlas;
   uniform float opacity;
   varying float alpha,bent;
   varying vec2 st;
   varying vec3 N;
   void main(){
     if(alpha<.003)discard;
     vec3 n=normalize(N);
     float key=dot(n,normalize(vec3(-.44,.66,.76)));
     float edge=pow(1.-max(0.,n.z),2.);
     float strand=mod(floor(32.*st.y),4.);
     vec3 base=mix(vec3(1.,.54,.64),vec3(1.,.85,.65),mod(strand+1.,2.));
     vec3 ink=mix(vec3(.51,.19,.24),base,smoothstep(-.65,.68,key));
     ink+=vec3(.24,.18,.16)*edge+vec3(.09,.16,.24)*smoothstep(.77,1.,key);
     float letter=texture2D(atlas,st,-.25).a;
     if(letter<.02)discard;
     vec3 skyInk=mix(vec3(1.,.68,.76),vec3(1.,.88,.71),mod(strand+1.,2.));
     gl_FragColor=vec4(mix(skyInk,ink,bent),letter*opacity*alpha);
   }`,
  })
  const geometry = seedGeometry((text, lang) => {
    c.font = font(lang)
    return c.measureText(text).width
  })
  const mesh = new Mesh(geometry, mat)
  const letters = geometry.getAttribute('glyph')
  let maxAdvance = 0
  for (let i = 0; i < letters.count; i++)
    maxAdvance = Math.max(maxAdvance, letters.getW(i))
  mesh.userData.maxAdvance = maxAdvance
  mesh.frustumCulled = false
  return mesh
}
