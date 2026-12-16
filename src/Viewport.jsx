import { groundDelta } from './sceneData'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createScene } from './render'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function bindGestures(el, scene, editor) {
  const set = (fn) => editor.current.navigate(fn)
  let handle, center, blank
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
    blank = null
    drag = null
    handle = 'position'
    const { editing, choose, selected, marker } = editor.current
    if (editing && !pinch) {
      const rect = marker?.getBoundingClientRect()
      center = rect && [rect.left + rect.width / 2, rect.top + rect.height / 2]
      const distance = center ? Math.hypot(e.clientX - center[0], e.clientY - center[1]) : Infinity
      const onMarker =
        distance <
        (editor.current.axis === 'rotation'
          ? 55
          : ['height', 'scale'].includes(editor.current.axis)
            ? 49
            : 22)
      if (onMarker && (editor.current.axis !== 'rotation' || distance > 16)) handle = editor.current.axis
      const id = onMarker ? selected : scene.current.pick(e.clientX, e.clientY)
      if (!id) blank = e
      if (id) {
        choose(id)
        drag = id
      }
    }
  }
  el.onpointerup = (e) => {
    if (blank && blank.pointerId === e.pointerId && editor.current.editing) editor.current.choose(undefined)
    blank = null
  }
  el.onlostpointercapture = (e) => touches.delete(e.pointerId)
  el.onpointermove = (e) => {
    if (blank && Math.hypot(e.clientX - blank.clientX, e.clientY - blank.clientY) > 5) blank = null
    const old = touches.get(e.pointerId)
    if (!old) return
    const before = touches.size === 2 && distance()
    touches.set(e.pointerId, e)
    if (before) {
      const ratio = distance() / before
      const { params } = editor.current
      const [x, z] = groundDelta(
        (e.clientX - old.clientX) / 2,
        (e.clientY - old.clientY) / 2,
        scene.current.pixelsPerMetre,
        params,
      )
      set((p) => ({
        ...p,
        zoom: clamp(p.zoom * ratio, 0.56, 2.35),
        ...(!params.inspect && {
          centerX: clamp(p.centerX - x, -20, 20),
          centerZ: clamp(p.centerZ - z, -20, 20),
        }),
      }))
    } else if (touches.size === 1 && !pinch && drag && editor.current.editing) {
      const { modify, params } = editor.current
      const [dx, dz] = groundDelta(
        e.clientX - old.clientX,
        e.clientY - old.clientY,
        scene.current.pixelsPerMetre,
        params,
      )
      const up = old.clientY - e.clientY
      const angle = (pt) => Math.atan2(pt.clientY - center[1], pt.clientX - center[0])
      const turn = handle === 'rotation' ? angle(e) - angle(old) : 0
      const axis = handle
      modify(drag, (o) => {
        if (axis === 'rotation') {
          const a = (o.rotation?.[1] ?? 0) - turn
          return {
            ...o,
            rotation: [o.rotation?.[0] ?? 0, Math.atan2(Math.sin(a), Math.cos(a)), o.rotation?.[2] ?? 0],
          }
        }
        if (axis === 'scale') {
          const scale = o.scale ?? [1, 1, 1]
          const ratio = clamp(Math.exp(up / 120), 0.1 / Math.min(...scale), 3 / Math.max(...scale))
          return { ...o, scale: scale.map((v) => v * ratio) }
        }
        const [x, y, z] = o.position
        if (axis === 'height')
          return { ...o, position: [x, clamp(y + up / scene.current.pixelsPerMetre, -20, 20), z] }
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
    el.onpointerup = null
    el.onpointerdown = el.onpointermove = el.onlostpointercapture = el.onwheel = null
  }
}

export function Viewport({
  params,
  navigate,
  axis,
  continuous,
  report,
  instances,
  editing,
  selected,
  choose,
  modify,
}) {
  const marker = useRef(),
    editor = useRef()
  editor.current = { editing, selected, choose, modify, params, navigate, axis, marker: marker.current }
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
    const unbind = bindGestures(el, scene, editor)
    const observer = new ResizeObserver(() => scene.current.resize())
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
      {editing && selected && (
        <i class={'anchor tool-' + axis} ref={marker} aria-hidden="true">
          {axis === 'rotation' && (
            <b
              style={{
                transform:
                  'rotate(' +
                  (params.yaw - (instances.find((o) => o.id === selected)?.rotation?.[1] ?? 0)) +
                  'rad)',
              }}
            />
          )}
        </i>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
