export function Sliders({ items, params, adjust }) {
  return items.map(([key, label, min, max, step = 0.01]) => (
    <label key={key}>
      {label}
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={params[key]}
        onInput={(e) => adjust(key, +e.currentTarget.value)}
      />
      <output>{params[key].toFixed(Number.isInteger(step) ? 0 : 2)}</output>
    </label>
  ))
}

export function Choices({ options, value, change, primary = false }) {
  return (
    <div class={primary ? 'tabs primary' : 'tabs'}>
      {options.map((option) => (
        <button key={option} aria-pressed={option === value} onClick={() => change(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}

export function Section({ title, hint, reset, children }) {
  return (
    <div class="section">
      <div class="section-title">
        <strong>{title}</strong>
        {reset && <button onClick={reset}>重置{title}</button>}
      </div>
      {hint && <small>{hint}</small>}
      {children}
    </div>
  )
}

export function Search({ label, value, change }) {
  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onInput={(e) => change(e.currentTarget.value)}
    />
  )
}
