import { useEffect, useRef, useState } from 'react'
import { controller } from './controller.service'
import { createScene } from '../lib/scene.util'
export function useFlower() {
  const sky = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const actions = useRef<ReturnType<typeof controller> | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  // The WebGL context and input handlers belong to the mounted canvas.
  useEffect(() => {
    const el = canvas.current!
    let disposed = false,
      scene: Awaited<ReturnType<typeof createScene>> | undefined
    const fail = () => {
      if (!disposed) setState('error')
    }
    el.addEventListener('webglcontextlost', fail)
    createScene(el)
      .then((result) => {
        if (disposed) {
          result.dispose()
          return
        }
        scene = result
        actions.current = controller(
          el,
          result.draw,
          result.constrainView,
          overlay.current!,
          sky.current!,
        )
        setState('ready')
      })
      .catch(fail)
    return () => {
      disposed = true
      el.removeEventListener('webglcontextlost', fail)
      actions.current?.dispose()
      scene?.dispose()
    }
  }, [])
  return { state, canvas, overlay, sky }
}
