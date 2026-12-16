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

export function TransformFields({ object, field, modify }) {
  const { name, unit, step } = transforms[field]
  return (
    <>
      <div class="vector" key={object.id + ':' + field}>
        {vectorOf(object, field).map((value, i) => (
          <NumberField
            key={i}
            label={'XYZ'[i]}
            name={name + 'XYZ'[i]}
            {...{ unit, step, value }}
            positive={field === 'scale'}
            onChange={(v) => modify(object.id, (o) => changeAxis(o, field, i, v))}
          />
        ))}
      </div>
      <small>左右拖动轴名微调 · 点数值输入</small>
      <small>
        {
          {
            position: '拖箭头沿单轴移动 · 拖中心或物体沿地面移动',
            rotation: '拖彩环旋转 · 红 X、绿 Y、蓝 Z',
            scale: '拖方块沿局部轴缩放 · 上下拖中心等比缩放',
          }[field]
        }
      </small>
    </>
  )
}
