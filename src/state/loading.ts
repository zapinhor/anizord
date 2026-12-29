'use client'

import { useSyncExternalStore } from 'react'

/** Respostas rápidas não precisam de barra: ela só apareceria piscando. */
const PATIENCE_MS = 250

let pending = 0
let shown = false
let timer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

function set(next: boolean): void {
  if (shown === next) return
  shown = next
  listeners.forEach((listener) => listener())
}

/** Conta um pedido ao servidor enquanto ele não volta. */
export async function tracked<T>(request: Promise<T>): Promise<T> {
  pending += 1
  timer ??= setTimeout(() => set(pending > 0), PATIENCE_MS)
  try {
    return await request
  } finally {
    pending -= 1
    if (pending === 0) {
      if (timer) clearTimeout(timer)
      timer = null
      set(false)
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useLoading = (): boolean => useSyncExternalStore(subscribe, () => shown, () => false)
