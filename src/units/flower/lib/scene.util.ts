import { initial } from './view.util'
import { introDuration } from './timeline.util'
import { assemblyStage } from './assembly.util'
import { makeSeed, seedPose } from './seed.util'
import { makeSoil } from './soil.util'
import { root } from './stem.util'
import { pose, sceneScale } from './pose.util'
import {
  Group,
  Matrix4,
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
  const upright = new Matrix4()
    .makeRotationFromEuler(pose(initial, 1, 1, 0).rotation)
    .invert()
  const skyRotation = new Matrix4()
  const soil = makeSoil()
  world.add(mesh, soil)
  scene.add(world)
  let seed: ReturnType<typeof makeSeed> | undefined
  function disposeSeed() {
    if (!seed) return
    scene.remove(seed)
    seed.material.uniforms.atlas.value.dispose()
    seed.material.dispose()
    seed.geometry.dispose()
    seed = undefined
  }
  let width = 0,
    height = 0
  function draw(a: View, gather = 1, bloom = 1, ms = 11220, lean = 0, nod = 0) {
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
    }
    mesh.visible = gather > 0
    if (ms < 2800) {
      if (!seed) {
        seed = makeSeed()
        scene.add(seed)
      }
      const { spin, size, opacity, drop } = seedPose(ms)
      const r = Math.min(0.43 * w, 0.285 * h, 245) / scale
      seed.position.copy(root).applyEuler(rotation).add(offset)
      seed.position.y +=
        (((1 - drop) * 0.415 - 0.015 * drop) * h) / scale / a.zoom
      seed.rotation.copy(rotation)
      seed.rotateY(0.23 * Math.sin(spin * 3))
      seed.rotateZ(0.24 - 0.98 * drop)
      seed.rotateX(spin)
      seed.scale.setScalar(r * size)
      const uniforms = seed.material.uniforms
      uniforms.opacity.value = opacity
      uniforms.seconds.value = (ms + introDuration) / 1000
      const line = Math.min(
        (0.79 * w) / Math.max(seed.userData.maxAdvance, 14.5),
        0.064 * h,
        51,
      )
      const gap = Math.min(0.13 * h, 1.52 * line + 0.033 * h)
      uniforms.layoutSize.value.set(
        w / scale,
        h / scale,
        line / scale,
        gap / scale,
      )
      uniforms.orbit.value.setFromMatrix4(
        skyRotation.makeRotationFromEuler(rotation).multiply(upright),
      )
    } else disposeSeed()
    const stage =
      ms < 0
        ? assemblyStage(ms)
        : ms < 2800
          ? 'seed'
          : gather < 1
            ? 'growth'
            : bloom < 1
              ? 'bud'
              : 'flower'
    if (canvas.dataset.stage !== stage) canvas.dataset.stage = stage
    mesh.material.uniforms.zoom.value = a.zoom * Math.min(1, d / 660 + 0.1)
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw)
    mesh.material.uniforms.bend.value.set(
      lean * c - nod * s,
      lean * s + nod * c,
    )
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
    )
  }
  return {
    draw,
    constrainView,
    dispose() {
      disposeSeed()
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
