import { localEdit } from './hierarchy'
import { dragHandle } from './gizmoMath'
import { groundDelta } from './sceneData'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createScene } from './render'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function bindGestures(el, scene, editor) {
  const set = (fn) => editor.current.navigate(fn)
  let blank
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
    const { editing, choose, selected, tree } = editor.current
    if (editing && !pinch) {
      const rect = el.getBoundingClientRect()
      const hit = scene.current.handle(e.clientX, e.clientY)
      const picked = hit ? selected : scene.current.pick(e.clientX, e.clientY)
      const id = tree.nodes.get(picked)?.ancestors.includes(selected) ? selected : picked
      if (!id) blank = e
      else {
        choose(id)
        drag = {
          node: tree.nodes.get(id),
          hit: hit ?? { mode: 'position', index: -1 },
          start: e,
          rect,
        }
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
      const { node, hit, start, rect } = drag
      const delta = [e.clientX - start.clientX, e.clientY - start.clientY]
      const ground = groundDelta(...delta, scene.current.pixelsPerMetre, params)
      const current = [e.clientX - rect.left, e.clientY - rect.top]
      const result = dragHandle(node.world, hit, delta, current, ground)
      modify(node.item.id, () => localEdit(node, result))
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
  tree,
  editing,
  selected,
  choose,
  modify,
}) {
  const editor = useRef()
  editor.current = { editing, selected, choose, modify, params, navigate, axis, tree }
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
    scene.current?.update({ ...params, continuous, instances, editing, selected, axis })
  }, [params, continuous, instances, editing, selected, axis])
  return (
    <>
      <canvas ref={canvas} aria-label="江南民居，拖动旋转，双指缩放" />
      {error && <p role="alert">{error}</p>}
    </>
  )
}
