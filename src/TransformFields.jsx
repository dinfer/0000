import { useRef, useState } from 'preact/hooks'
import { changeAxis, transforms, vectorOf } from './inspector'

export function NumberField({ label, name, value, step, unit, onChange, positive }) {
  const drag = useRef(null)
  const [draft, write] = useState(null)
  const display = String(+value.toPrecision(5))
  const exact = String(+value.toPrecision(13))
  function commit(v) {
    if (Number.isFinite(v) && (!positive || v > 0) && v !== value) onChange(v)
  }
  function offset(start, steps) {
    if (steps) commit(+(start + steps * step).toPrecision(13))
    else commit(start)
  }
  return (
    <div class="number-field">
      <button
        class="scrub"
        aria-label={'拖动' + name}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, start: value, last: 0 }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const steps = Math.round((e.clientX - d.x) / 4)
          if (d.last !== steps) {
            d.last = steps
            offset(d.start, steps)
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <b>{label}</b> {unit} <span>↔</span>
      </button>
      <div class="number-row">
        <button aria-label={'减小' + name} onClick={() => offset(value, -1)}>
          −
        </button>
        <input
          aria-label={name}
          class={display.length > 5 ? 'long' : ''}
          inputMode={positive ? 'decimal' : 'text'}
          value={draft ?? display}
          onFocus={(e) => {
            write(exact)
            e.currentTarget.value = exact
            e.currentTarget.select()
          }}
          onInput={(e) => write(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              e.currentTarget.value = exact
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const text = e.currentTarget.value.trim()
            if (text && text !== exact) commit(Number(text))
            write(null)
          }}
        />
        <button aria-label={'增大' + name} onClick={() => offset(value, 1)}>
          +
        </button>
      </div>
    </div>
  )
}

export function TransformFields({ object, field, modify, locked, toggle }) {
  const { name, unit, step } = transforms[field]
  return (
    <>
      <div class="transform-row">
        {field === 'scale' ? (
          <button
            class="field-title"
            aria-label="锁定缩放比例"
            aria-pressed={locked}
            onClick={() => toggle(!locked)}
          >
            {name}
            <small>{locked ? '联动' : '独立'}</small>
          </button>
        ) : (
          <span class="field-title">{name}</span>
        )}
        <div class="vector" key={object.id + ':' + field}>
          {vectorOf(object, field).map((value, i) => (
            <NumberField
              key={i}
              label={'XYZ'[i]}
              name={name + 'XYZ'[i]}
              {...{ unit, step, value }}
              positive={field === 'scale'}
              onChange={(v) =>
                modify(object.id, (o) => {
                  if (field !== 'scale' || !locked) return changeAxis(o, field, i, v)
                  const scale = vectorOf(o, field)
                  const next = scale.map((x) => (x * v) / scale[i])
                  return next.every((x) => Number.isFinite(x) && x > 0) ? { ...o, scale: next } : o
                })
              }
            />
          ))}
        </div>
      </div>
    </>
  )
}
