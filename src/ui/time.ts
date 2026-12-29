'use client'

import { useSyncExternalStore } from 'react'
import { serverNow } from '@/state/session'

let now = 0
let timer: ReturnType<typeof setInterval> | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  timer ??= setInterval(() => {
    now = Math.floor(serverNow())
    listeners.forEach((notify) => notify())
  }, 1000)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

/** Hora do servidor em segundos, atualizada a cada segundo. */
export function useServerNow(): number {
  return useSyncExternalStore(subscribe, () => (now === 0 ? (now = Math.floor(serverNow())) : now), () => 0)
}

/** "2h 05min", "4min 09s". */
export function duration(seconds: number): string {
  const left = Math.max(0, Math.floor(seconds))
  const pad = (value: number) => String(value).padStart(2, '0')
  const hours = Math.floor(left / 3600)
  const minutes = Math.floor(left / 60) % 60
  return hours > 0 ? `${hours}h ${pad(minutes)}min` : `${minutes}min ${pad(left % 60)}s`
}

/** Com dias quando passa de 48 horas: "11 d 4 h". Serve aos dois idiomas. */
export function longDuration(seconds: number): string {
  const hours = Math.floor(Math.max(0, seconds) / 3600)
  return hours >= 48 ? `${Math.floor(hours / 24)} d ${hours % 24} h` : duration(seconds)
}
