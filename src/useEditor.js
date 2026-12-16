import { useState, useReducer, useRef, useEffect, useMemo } from 'preact/hooks'
import { historyFor, reduceHistory } from './history'
import { loadScene, saveScene, newInstance } from './sceneData'
import { view, defaults } from './settings'
import { inspectionInstance, inspectionView } from './inspect'

function cameraOf(params) {
  return Object.fromEntries(Object.keys(view).map((key) => [key, params[key]]))
}
function requestedSubject() {
  const key = new URLSearchParams(location.hash.slice(1)).get('inspect')
  return inspectionInstance(key) ? key : ''
}

export function useEditor(open, tab) {
  const [history, dispatch] = useReducer(reduceHistory, null, () => historyFor(loadScene()))
  const { scene, selected } = history
  const [saved, status] = useState(false)
  const [axis, switchAxis] = useState('position')
  const [subject, show] = useState(requestedSubject)
  const [detail, setDetail] = useState(() => inspectionView(subject))
  const [play, setPlay] = useState(null)
  const [camera, move] = useState(() => {
    try {
      return { ...cameraOf(scene.params), ...JSON.parse(localStorage.getItem('moju-camera')) }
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
  const instances = useMemo(
    () => (subject ? [inspectionInstance(subject)] : scene.instances),
    [subject, scene.instances],
  )
  const game = useMemo(() => cameraOf(scene.params), [scene.params])
  const active = subject ? detail : open ? camera : (play ?? game)
  const params = useMemo(
    () => ({ ...scene.params, ...active, inspect: subject }),
    [scene.params, active, subject],
  )
  const navigate = subject
    ? setDetail
    : open
      ? move
      : (next) => setPlay((p) => next(p ?? cameraOf(scene.params)))
  function add(asset, source) {
    const item = newInstance(scene.instances, asset, source)
    edit((list) => [...list, item], item.id)
    if (asset === 'residence' && scene.instances.length) move((p) => ({ ...p, zoom: 0.56 }))
    switchAxis('position')
  }
  const inspect = (key) => {
    window.history.replaceState(
      null,
      '',
      location.pathname + location.search + (key ? '#inspect=' + key : ''),
    )
    show(key)
    setDetail(inspectionView(key))
  }
  useEffect(() => {
    const sync = () => {
      const key = requestedSubject()
      show(key)
      setDetail(inspectionView(key))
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
      localStorage.setItem('moju-camera', JSON.stringify(camera))
    } catch {}
  }, [camera])
  useEffect(() => {
    setPlay(null)
  }, [open])
  return {
    scene,
    selected,
    choose,
    edit,
    modify,
    add,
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
    resetCamera: () => navigate(() => (subject ? inspectionView(subject) : view)),
    resetArt: () => set({ ...defaults, ...game }),
    atGameCamera: Object.keys(view).every((key) => camera[key] === game[key]),
    applyCamera: () => set((p) => ({ ...p, ...camera })),
    recallCamera: () => move(cameraOf(scene.params)),
  }
}
