'use client'

import { useCallback, useRef, useState } from 'react'
import { ERRORS } from '@/i18n/ui'
import type { GameText } from '@/data/text'
import { codeOf } from '@/state/session'

export const errorText = (code: string): GameText => ERRORS[code] ?? (ERRORS.inesperado as GameText)

/** Roda uma ação por vez e guarda o erro para a tela mostrar. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<GameText | null>(null)
  const running = useRef(false)
  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false
    running.current = true
    setBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (caught) {
      setError(errorText(codeOf(caught)))
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [])
  return { run, busy, error, setError }
}
