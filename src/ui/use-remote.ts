'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameText } from '@/data/text'
import { subscribeNews } from '@/state/pulse'
import { codeOf } from '@/state/session'
import { errorText } from './use-action'

/** Busca dados ao abrir a tela e quando `reload` é chamado. `load` precisa ser estável. `live` busca de novo a cada novidade. */
export function useRemote<T>(load: () => Promise<T>, live = false) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<GameText | null>(null)
  const latest = useRef(0)
  const reload = useCallback(async () => {
    latest.current += 1
    const request = latest.current
    try {
      const result = await load()
      if (request !== latest.current) return
      setData(result)
      setError(null)
    } catch (caught) {
      if (request === latest.current) setError(errorText(codeOf(caught)))
    }
  }, [load])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só muda o estado quando a resposta chega
    void reload()
    return () => {
      latest.current += 1
    }
  }, [reload])
  useEffect(() => (live ? subscribeNews(() => void reload()) : undefined), [live, reload])
  return { data, error, reload }
}
