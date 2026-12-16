import { useEffect, useRef, useState } from 'preact/hooks'
import { createScene } from './render'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function bindGestures(el, set) {
  const touches = new Map()
  const distance = () => {
    const [a, b] = touches.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, e)
  }
  el.onlostpointercapture = (e) => touches.delete(e.pointerId)
  el.onpointermove = (e) => {
    const old = touches.get(e.pointerId)
    if (!old) return
    const before = touches.size === 2 && distance()
    touches.set(e.pointerId, e)
    if (before) {
      const ratio = distance() / before
      set((p) => ({ ...p, zoom: clamp(p.zoom * ratio, 0.56, 2.35) }))
    } else if (touches.size === 1) {
      set((p) => ({
        ...p,
        yaw: p.yaw - (e.clientX - old.clientX) * 0.009,
        tilt: clamp(p.tilt + (e.clientY - old.clientY) * 0.005, 0.02, 1.2),
      }))
    }
  }
  el.onwheel = (e) => set((p) => ({ ...p, zoom: clamp(p.zoom * Math.exp(-e.deltaY * 0.001), 0.56, 2.35) }))

  return () => {
    el.onpointerdown = el.onpointermove = el.onlostpointercapture = el.onwheel = null
  }
}

export function Viewport({ params, set, continuous, report }) {
  const canvas = useRef(),
    scene = useRef()
  const [error, fail] = useState('')
  useEffect(() => {
    const el = canvas.current
    try {
      scene.current = createScene(el, report)
    } catch (e) {
      fail(e.message)
      return
    }
    const unbind = bindGestures(el, set)
    const observer = new ResizeObserver(() => set((p) => ({ ...p })))
    observer.observe(el)
    return () => {
      observer.disconnect()
      unbind()
      scene.current.dispose()
    }
  }, [])
  useEffect(() => {
    scene.current?.update({ ...params, continuous })
  }, [params, continuous])
  return (
    <>
      <canvas ref={canvas} aria-label="江南民居，拖动旋转，双指缩放" />
      {error && <p role="alert">{error}</p>}
    </>
  )
}
