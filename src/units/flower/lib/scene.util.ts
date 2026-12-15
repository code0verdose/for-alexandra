import { makeSoil } from './soil.util'
import { pose, sceneScale } from './pose.util'
import {
  Group,
  Mesh,
  Scene,
  Texture,
  WebGLRenderer,
  OrthographicCamera,
  RepeatWrapping,
  BufferAttribute,
} from 'three'
import { flower } from './flower.util'
import { pigment } from './pigment.util'
import { constrain, type View } from './view.util'
import data from '../../../../assets/light.bin'
import words from '../../../../assets/words.webp'
export async function createScene(canvas: HTMLCanvasElement) {
  const img = new Image()
  img.src = words
  await img.decode()
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
  camera.position.z = 20
  const texture = new Texture(img)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  texture.needsUpdate = true
  const geometry = flower()
  geometry.setAttribute('light', new BufferAttribute(data, 1, true))
  const mesh = new Mesh(geometry, pigment(texture))
  const world = new Group()
  const soil = makeSoil()
  world.add(mesh, soil)
  scene.add(world)
  let width = 0,
    height = 0
  function draw(a: View, gather = 1, bloom = 1) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w !== width || h !== height) {
      width = w
      height = h
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2, 3000 / Math.max(w, h)),
      )
      renderer.setSize(w, h, false)
    }
    const { scale, rotation, offset } = pose(a, w, h, gather)
    const d = Math.min(w, h)
    camera.left = (-w / scale) * 0.5
    camera.right = -camera.left
    camera.top = (0.5 * h) / scale
    camera.bottom = -camera.top
    camera.zoom = a.zoom
    camera.updateProjectionMatrix()
    soil.material.uniforms.pixels.value =
      scale * a.zoom * renderer.getPixelRatio()
    world.position.copy(offset)
    world.rotation.copy(rotation)
    const view = a.yaw + ',' + a.pitch
    if (
      canvas.dataset.view !== view ||
      canvas.dataset.zoom !== String(a.zoom)
    ) {
      canvas.dataset.view = view
      canvas.dataset.zoom = String(a.zoom)
      canvas.dataset.close = String(a.zoom >= 2)
      canvas.parentElement?.style.setProperty(
        '--turn',
        'rotate(' +
          a.yaw * 0.68 +
          'rad) scale(' +
          a.zoom +
          ',' +
          a.zoom * (0.78 + 0.22 * Math.cos(a.pitch * 2)) +
          ')',
      )
    }
    mesh.material.uniforms.zoom.value = a.zoom * Math.min(1, d / 660 + 0.1)
    mesh.material.uniforms.bloom.value = bloom
    mesh.material.uniforms.gather.value = gather
    renderer.render(scene, camera)
  }
  function constrainView(a: View) {
    const scale = sceneScale(canvas.clientWidth, canvas.clientHeight)
    return constrain(
      a,
      geometry.attributes.position.array,
      scale / Math.min(canvas.clientWidth, canvas.clientHeight),
      -0.32,
      -0.28,
    )
  }
  return {
    draw,
    constrainView,
    dispose() {
      soil.material.uniforms.atlas.value.dispose()
      soil.material.dispose()
      soil.geometry.dispose()
      geometry.dispose()
      mesh.material.dispose()
      texture.dispose()
      renderer.dispose()
    },
  }
}
