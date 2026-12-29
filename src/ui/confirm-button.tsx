'use client'

import { useEffect, useState } from 'react'
import { Button, type Tone } from './button'

const WAIT_MS = 4000

/** Pede um segundo toque antes de algo que não volta atrás. */
export function ConfirmButton({ label, sure, tone, disabled, onConfirm }: { label: string; sure: string; tone?: Tone; disabled?: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), WAIT_MS)
    return () => clearTimeout(timer)
  }, [asking])
  return (
    <Button
      tone={asking ? 'flame' : tone}
      disabled={disabled}
      onClick={() => {
        setAsking(!asking)
        if (asking) onConfirm()
      }}
    >
      <span aria-live="polite">{asking ? sure : label}</span>
    </Button>
  )
}
