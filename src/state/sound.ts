'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'anizord:som'
const listeners = new Set<() => void>()
let current: boolean | null = null

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== 'nao'
  } catch {
    return true
  }
}

export const isSoundOn = (): boolean => (current ??= read())

export function setSoundOn(on: boolean): void {
  current = on
  try {
    window.localStorage.setItem(KEY, on ? 'sim' : 'nao')
  } catch {
    // Sem armazenamento, a escolha vale só nesta visita.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSoundOn = (): boolean => useSyncExternalStore(subscribe, isSoundOn, () => true)
