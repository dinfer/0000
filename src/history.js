// Scene snapshots share immutable instance arrays and material tables. Camera navigation
// and selection alone never consume an undo step.
export function historyFor(scene) {
  return { scene, selected: scene.instances[0]?.id, past: [], future: [], gesture: null }
}
function snapshot({ scene, selected }) {
  return { scene, selected }
}
export function reduceHistory(state, action) {
  const { past, future } = state
  switch (action.type) {
    case 'select':
      return { ...state, selected: action.id }
    case 'undo':
      if (!past.length) return state
      return { ...past.at(-1), past: past.slice(0, -1), future: [snapshot(state), ...future], gesture: null }
    case 'redo':
      if (!future.length) return state
      return { ...future[0], past: [...past, snapshot(state)], future: future.slice(1), gesture: null }
    case 'edit': {
      const scene = action.change(state.scene)
      if (scene === state.scene) return state
      const group = action.gesture != null && state.gesture === action.gesture
      const selected = action.selected === undefined ? state.selected : action.selected
      return {
        scene,
        selected:
          selected == null || typeof selected === 'symbol' || scene.instances.some((o) => o.id === selected)
            ? selected
            : scene.instances[0]?.id,
        past: group ? past : [...past.slice(-59), snapshot(state)],
        future: [],
        gesture: action.gesture,
      }
    }
    default:
      return state
  }
}
