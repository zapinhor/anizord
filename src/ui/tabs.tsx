'use client'

export interface Choice<T extends string> {
  readonly id: T
  readonly label: string
}

/** Botões de escolha única. Trocam o conteúdo logo abaixo. */
export function Tabs<T extends string>({ label, options, value, onChange }: { label: string; options: readonly Choice<T>[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-night p-1">
      {options.map(({ id, label: text }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={`min-h-11 flex-1 cursor-pointer rounded-lg px-2 font-bold whitespace-nowrap sm:px-4 sm:text-lg ${id === value ? 'bg-flame text-ink' : 'text-cream hover:bg-panel'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function Select<T extends string>({ label, options, value, onChange }: { label: string; options: readonly Choice<T>[]; value: T; onChange: (id: T) => void }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => {
        const option = options.find(({ id }) => id === event.target.value)
        if (option) onChange(option.id)
      }}
      className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-xl border-3 border-night bg-panel px-3 font-bold sm:flex-none"
    >
      {options.map(({ id, label: text }) => (
        <option key={id} value={id}>
          {text}
        </option>
      ))}
    </select>
  )
}
