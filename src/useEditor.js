import { streets, street } from './stress.js'
import { useState, useReducer, useRef, useEffect, useMemo } from 'preact/hooks'
import { historyFor, reduceHistory } from './history'
import { hierarchy, copyGroup, nextId } from './hierarchy'
import { market, editorScene, loadScene, saveScene, newInstance } from './sceneData'
import { view, defaults } from './settings'
import { inspectionInstance, inspectionView } from './inspect'

const cameraKey = market ? 'moju-market-camera' : 'moju-camera'
function cameraOf(params) {
  return Object.fromEntries(Object.keys(view).map((key) => [key, params[key]]))
}
function requestedSubject() {
  const key = new URLSearchParams(location.hash.slice(1)).get('inspect')
  return Object.hasOwn(streets, key) || inspectionInstance(key) ? key : ''
}

function previewCamera(key) {
  return streets[key] ? { ...view, centerX: 0, centerY: 1.5, zoom: 0.72, tilt: 0.68 } : inspectionView(key)
}

export function useEditor(open, tab) {
  const [history, dispatch] = useReducer(reduceHistory, null, () => ({
    ...historyFor(loadScene()),
    selected: null,
  }))
  const { scene, selected } = history
  const [saved, status] = useState(false)
  const [axis, switchAxis] = useState('place')
  const [lod, setLod] = useState(-1)
  const [subject, show] = useState(requestedSubject)
  const [strategy, setStrategy] = useState(2)
  const stress = !!streets[subject]
  const [detail, setDetail] = useState(() => previewCamera(subject))
  const [play, setPlay] = useState(null)
  const [camera, move] = useState(() => {
    try {
      return { ...cameraOf(scene.params), ...JSON.parse(localStorage.getItem(cameraKey)) }
    } catch {
      return cameraOf(scene.params)
    }
  })
  const gesture = useRef(null)
  const begin = () => {
    gesture.current = {}
  }
  const end = () => {
    gesture.current = null
  }
  const change = (change, selected) => dispatch({ type: 'edit', change, selected, gesture: gesture.current })
  const set = (next) => change((s) => ({ ...s, params: typeof next === 'function' ? next(s.params) : next }))
  const choose = (id) => dispatch({ type: 'select', id })
  const edit = (fn, id) => change((s) => ({ ...s, instances: fn(s.instances) }), id)
  const modify = (id, fn) => edit((items) => items.map((o) => (o.id === id ? fn(o) : o)))
  const editing = open && tab === '场景' && !subject
  const tree = useMemo(() => hierarchy(scene.instances), [scene.instances])
  const instances = useMemo(
    () =>
      streets[subject] ? street(streets[subject]) : subject ? [inspectionInstance(subject)] : tree.order,
    [subject, tree],
  )
  const game = useMemo(() => cameraOf(scene.params), [scene.params])
  const active = subject ? detail : open ? camera : (play ?? game)
  const params = useMemo(
    () => ({
      ...scene.params,
      ...active,
      inspect: stress ? '' : subject,
      market: market && !subject,
      stress,
      strategy,
      lod: open ? lod : -1,
    }),
    [scene.params, active, subject, open, lod, stress, strategy],
  )
  const navigate = subject
    ? setDetail
    : open
      ? move
      : (next) => setPlay((p) => next(p ?? cameraOf(scene.params)))
  function add(asset, source) {
    const items = scene.instances
    const current = tree.nodes.get(selected)?.item
    const parent = source ? source.parent : current?.group ? current.id : current?.parent
    let added
    if (source?.group) added = copyGroup(tree, source.id)
    else if (asset === 'group') {
      const id = nextId(items, 'group')
      added = [{ id, group: '分组 ' + id.split('-').at(-1), position: [0, 0, 0], parent }]
    } else added = [{ ...newInstance(items, asset, source), parent }]
    edit((list) => [...list, ...added], added[0].id)
    switchAxis('place')
  }
  function reset() {
    if (confirm('恢复发布的游戏配置？本机修改会被替换，可撤销。')) {
      change(() => editorScene(), null)
      switchAxis('place')
      return true
    }
  }
  const inspect = (key) => {
    window.history.replaceState(
      null,
      '',
      location.pathname + location.search + (key ? '#inspect=' + key : ''),
    )
    show(key)
    setDetail(previewCamera(key))
  }
  useEffect(() => {
    const sync = () => {
      const key = requestedSubject()
      show(key)
      setDetail(previewCamera(key))
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    try {
      saveScene(scene)
      status(true)
    } catch {
      status(false)
    }
  }, [scene])
  useEffect(() => {
    try {
      localStorage.setItem(cameraKey, JSON.stringify(camera))
    } catch {}
  }, [camera])
  useEffect(() => {
    setPlay(null)
    if (!open) setLod(-1)
  }, [open])
  return {
    scene,
    selected,
    choose,
    edit,
    modify,
    add,
    tree,
    reset,
    saved,
    axis,
    switchAxis,
    subject,
    inspect,
    editing,
    instances,
    params,
    navigate,
    begin,
    end,
    set,
    history,
    dispatch,
    setLod,
    setStrategy,
    stress,
    resetCamera: () => navigate(() => (subject ? previewCamera(subject) : market ? game : view)),
    resetArt: () => set({ ...defaults, ...game }),
    atGameCamera: Object.keys(view).every((key) => camera[key] === game[key]),
    applyCamera: () => set((p) => ({ ...p, ...camera })),
    recallCamera: () => move(cameraOf(scene.params)),
  }
}
