'use client'

import { useSyncExternalStore } from 'react'

export const SPEEDS = [1, 2, 3] as const
export type Speed = (typeof SPEEDS)[number]

export interface FightPreferences {
  readonly speed: Speed
  /** null: segue a preferência do sistema. */
  readonly calm: boolean | null
}

const KEY = 'anizord:luta'
const DEFAULTS: FightPreferences = { speed: 1, calm: null }
const listeners = new Set<() => void>()
let current: FightPreferences | null = null

function read(): FightPreferences {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return DEFAULTS
    const { speed, calm } = saved as Record<string, unknown>
    return { speed: SPEEDS.find((option) => option === speed) ?? 1, calm: typeof calm === 'boolean' ? calm : null }
  } catch {
    return DEFAULTS
  }
}

const get = () => (current ??= read())

export function setFightPreferences(change: Partial<FightPreferences>): void {
  current = { ...get(), ...change }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Sem armazenamento, a escolha vale só nesta visita.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const motionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribeMotion(listener: () => void): () => void {
  const query = motionQuery()
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** A pessoa pediu ao sistema menos movimento. */
export const useReducedMotion = (): boolean => useSyncExternalStore(subscribeMotion, () => motionQuery().matches, () => false)

export function useFightPreferences(): { readonly speed: Speed; readonly calm: boolean } {
  const { speed, calm } = useSyncExternalStore(subscribe, get, () => DEFAULTS)
  const system = useReducedMotion()
  return { speed, calm: calm ?? system }
}
