import { groundDelta } from './sceneData'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createScene } from './render'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function bindGestures(el, set, scene, editor) {
  let drag,
    pinch = false
  const touches = new Map()
  const distance = () => {
    const [a, b] = touches.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, e)
    pinch = touches.size > 1
    drag = null
    const { editing, choose, selected, marker } = editor.current
    if (editing && !pinch) {
      const rect = marker?.getBoundingClientRect()
      const onMarker =
        rect &&
        Math.hypot(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2) < 20
      const id = onMarker ? selected : scene.current.pick(e.clientX, e.clientY)
      if (id) {
        choose(id)
        drag = id
      }
    }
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
    } else if (touches.size === 1 && !pinch && drag && editor.current.editing) {
      const { modify, params } = editor.current
      const [dx, dz] = groundDelta(
        e.clientX - old.clientX,
        e.clientY - old.clientY,
        scene.current.pixelsPerMetre,
        params,
      )
      modify(drag, (o) => {
        const [x, y, z] = o.position
        return { ...o, position: [clamp(x + dx, -20, 20), y, clamp(z + dz, -20, 20)] }
      })
    } else if (touches.size === 1 && !pinch) {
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

export function Viewport({ params, set, continuous, report, instances, editing, selected, choose, modify }) {
  const marker = useRef(),
    editor = useRef()
  editor.current = { editing, selected, choose, modify, params }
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
    const unbind = bindGestures(el, set, scene, editor)
    const observer = new ResizeObserver(() => set((p) => ({ ...p })))
    observer.observe(el)
    return () => {
      observer.disconnect()
      unbind()
      scene.current.dispose()
    }
  }, [])
  useEffect(() => {
    editor.current.marker = marker.current
    scene.current?.update({ ...params, continuous, instances, editing, selected, marker: marker.current })
  }, [params, continuous, instances, editing, selected])
  return (
    <>
      <canvas ref={canvas} aria-label="江南民居，拖动旋转，双指缩放" />
      {editing && selected && <i class="anchor" ref={marker} aria-hidden="true" />}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
