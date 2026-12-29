'use client'

import { useId, type InputHTMLAttributes } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly hint?: string
}

export function TextField({ label, value, onChange, hint, className = '', ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-dica` : undefined}
        className="min-h-12 w-full rounded-xl border-3 border-line bg-night px-3 text-lg text-white placeholder:text-soft"
        {...props}
      />
      {hint && (
        <p id={`${id}-dica`} className="text-soft">
          {hint}
        </p>
      )}
    </div>
  )
}
