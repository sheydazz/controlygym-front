const PRESETS = [
  [1, 'Diario'],
  [7, 'Semanal'],
  [15, 'Quincenal'],
  [30, 'Mensual'],
] as const

export function CoverageFields({ days, onDays }: { days: string; onDays: (value: string) => void }) {
  const numeric = Number(days)
  return (
    <div className="field coverage">
      <span>Cuánto cubre</span>
      <div className="coverage-row">
        <div className="chips">
          {PRESETS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              className={numeric === value ? 'chip on' : 'chip'}
              onClick={() => onDays(String(value))}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="days-field">
          <span>Días</span>
          <input
            inputMode="numeric"
            value={days}
            onChange={(event) => onDays(event.target.value.replace(/[^\d]/g, '').slice(0, 3))}
          />
        </label>
      </div>
    </div>
  )
}
