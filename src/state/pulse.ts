'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { quietRpc } from '@/net/rpc'
import type { Pulse } from '@/net/types'
import { canUpdate, isLoggedIn, refresh, subscribe as subscribeSession } from './session'

/** Com alguém mexendo na tela, pergunta a cada 4 s. Parada, cada vez menos, até parar de perguntar. */
export function waitFor(idleMs: number): number | null {
  if (idleMs < 2 * 60_000) return 4_000
  if (idleMs < 10 * 60_000) return 15_000
  if (idleMs < 30 * 60_000) return 60_000
  return null
}

let pulse: Pulse | null = null
let touchedAt = 0
let askedAt = 0
let asking = false
let timer: ReturnType<typeof setTimeout> | null = null
const watchers = new Set<() => void>()
const readers = new Set<() => void>()

/** Avisa quando algo mudou por causa de outra pessoa ou de outra aba. */
export function subscribeNews(reader: () => void): () => void {
  readers.add(reader)
  return () => readers.delete(reader)
}

function watch(watcher: () => void): () => void {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}

const awake = () => document.visibilityState === 'visible' && canUpdate()

function plan(wait: number | null): void {
  if (timer) clearTimeout(timer)
  timer = wait === null ? null : setTimeout(() => void beat(), wait)
}

/** Pergunta se há novidade. Só quando há é que busca o estado inteiro. */
async function beat(): Promise<void> {
  if (asking || !awake()) return
  asking = true
  askedAt = Date.now()
  try {
    const next = await quietRpc('get_pulse', {})
    const before = pulse
    pulse = next
    if (!before || JSON.stringify(before) !== JSON.stringify(next)) {
      watchers.forEach((watcher) => watcher())
      if (before && canUpdate()) {
        readers.forEach((reader) => reader())
        await refresh(true)
      }
    }
  } catch {
    // Sem rede agora: a próxima batida tenta de novo.
  } finally {
    asking = false
    plan(waitFor(Date.now() - touchedAt))
  }
}

function touch(): void {
  const slept = timer === null || Date.now() - touchedAt > 2 * 60_000
  touchedAt = Date.now()
  if (slept) void beat()
}

function wake(): void {
  if (document.visibilityState === 'visible') touch()
  else plan(null)
}

/** Uma ação minha acabou de mudar o estado: os números do menu acompanham sem esperar a próxima batida. */
function follow(): void {
  // Saiu da conta: a próxima pessoa não pode ver os números desta.
  if (!isLoggedIn()) pulse = null
  else if (!asking && Date.now() - askedAt > 700) void beat()
}

/** Liga as novidades na hora. Fica na moldura do site, que nunca sai da tela. */
export function usePulse(): void {
  useEffect(() => {
    touchedAt = Date.now()
    const stop = subscribeSession(follow)
    const events = ['pointerdown', 'pointermove', 'keydown', 'focus'] as const
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }))
    document.addEventListener('visibilitychange', wake)
    void beat()
    return () => {
      stop()
      events.forEach((name) => window.removeEventListener(name, touch))
      document.removeEventListener('visibilitychange', wake)
      plan(null)
    }
  }, [])
}

/** Trocas em aberto, recebidas e enviadas. */
export const useOpenTrades = (): number => useSyncExternalStore(watch, () => (pulse ? pulse.received + pulse.sent : 0), () => 0)
