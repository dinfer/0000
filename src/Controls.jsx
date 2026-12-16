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

export function Choices({ options, value, change }) {
  return (
    <div class="axes">
      {options.map((option) => (
        <button key={option} aria-pressed={option === value} onClick={() => change(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}
