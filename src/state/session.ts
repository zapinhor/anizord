'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { hasSession, signIn, signInWithGoogle, signOut, signUp } from '@/net/auth'
import { GameError, ONLINE } from '@/net/request'
import { quietRpc, rpc } from '@/net/rpc'
import type { FightReward, FightStart, GameState, SlotItems } from '@/net/types'
import { guestFinishFight, guestSaveRobot, guestStartFight, guestState } from './guest'

/**
 * carregando: ainda não se sabe quem é. fora: sem login. sem-nome: logado, mas
 * sem jogador. erro: a conta não respondeu. conta e convidado: jogando.
 */
export type Phase = 'carregando' | 'fora' | 'sem-nome' | 'erro' | 'conta' | 'convidado'

export interface Session {
  readonly phase: Phase
  readonly game: GameState | null
  /** Quanto o relógio do servidor está à frente do navegador, em segundos. */
  readonly clockShift: number
  readonly error: string | null
}

const GUEST_KEY = 'anizord:modo'
const START: Session = { phase: 'carregando', game: null, clockShift: 0, error: null }

let session = START
let booted = false
const listeners = new Set<() => void>()

function update(next: Partial<Session>): void {
  session = { ...session, ...next }
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Volta para a aba depois de um tempo: os números podem ter mudado. No meio de uma luta, não mexe. */
const STALE_MS = 60_000
let shownAt = 0
let fighting = false
let loads = 0
let shownLoad = 0

function wake(): void {
  if (document.visibilityState !== 'visible' || session.phase !== 'conta' || fighting || Date.now() - shownAt < STALE_MS) return
  void refresh().catch(() => undefined)
}

export const codeOf = (error: unknown): string => (error instanceof GameError ? error.code : 'inesperado')

function show(game: GameState): void {
  shownAt = Date.now()
  update({ phase: 'conta', game, clockShift: game.now - Date.now() / 1000, error: null })
}

function rememberGuest(guest: boolean): void {
  try {
    if (guest) window.localStorage.setItem(GUEST_KEY, 'convidado')
    else window.localStorage.removeItem(GUEST_KEY)
  } catch {
    // Sem armazenamento, a escolha vale só nesta visita.
  }
}

function isGuestRemembered(): boolean {
  try {
    return window.localStorage.getItem(GUEST_KEY) === 'convidado'
  } catch {
    return false
  }
}

/** Busca o estado no banco e mostra. Logado sem jogador ainda: pede o nome. */
async function loadAccount(quiet = false): Promise<void> {
  loads += 1
  const turn = loads
  const game = await (quiet ? quietRpc : rpc)('get_state', {})
  // Uma resposta pedida antes não pode apagar a de um pedido mais novo.
  if (turn < shownLoad) return
  shownLoad = turn
  if (game) show(game)
  else update({ phase: 'sem-nome', game: null, error: null })
}

export async function boot(): Promise<void> {
  update({ phase: 'carregando', error: null })
  try {
    if (ONLINE && (await hasSession())) return await loadAccount()
    if (isGuestRemembered()) playAsGuest()
    else update({ phase: 'fora', game: null })
  } catch (error) {
    const code = codeOf(error)
    if (code === 'sem-login') update({ phase: 'fora', game: null })
    else if (isGuestRemembered()) playAsGuest()
    else update({ phase: 'erro', error: code })
  }
}

export function playAsGuest(): void {
  rememberGuest(true)
  update({ phase: 'convidado', game: guestState(), clockShift: 0, error: null })
}

export async function login(email: string, password: string, create: boolean): Promise<void> {
  await (create ? signUp : signIn)(email, password)
  rememberGuest(false)
  await loadAccount()
}

export const loginWithGoogle = signInWithGoogle

export async function logout(): Promise<void> {
  if (session.phase !== 'convidado') await signOut()
  rememberGuest(false)
  update({ phase: 'fora', game: null, error: null })
}

export async function startGame(name: string): Promise<void> {
  show(await rpc('start_game', { p_name: name }))
}

export async function refresh(quiet = false): Promise<void> {
  if (session.phase === 'convidado') update({ game: guestState() })
  else if (session.phase === 'conta') await loadAccount(quiet)
}

export const isLoggedIn = () => session.phase === 'conta'

/** Logado, jogando e fora de uma luta: pode receber novidades. */
export const canUpdate = () => isLoggedIn() && !fighting

/** Faz uma ação no banco e atualiza a tela. Se a sessão caiu, volta para o login. */
export async function act<T>(action: () => Promise<T>, thenRefresh = true): Promise<T> {
  try {
    const result = await action()
    // A ação já valeu: se só a atualização falhar, a próxima corrige.
    if (thenRefresh) await refresh().catch(() => undefined)
    return result
  } catch (error) {
    if (codeOf(error) === 'sem-login') update({ phase: 'fora', game: null })
    throw error
  }
}

const isGuest = () => session.phase === 'convidado'

export const saveRobot = (name: string, slots: SlotItems) =>
  act(async () => (isGuest() ? guestSaveRobot(name, slots) : rpc('save_robot', { p_name: name, p_slots: slots })))

/** Não atualiza a tela: os troféus da derrota já saíram no banco, e mostrar isso agora daria um susto. */
async function enter(request: () => Promise<FightStart>): Promise<FightStart> {
  const fight = await act(request, false)
  fighting = true
  return fight
}

export const startFight = (stage: number | null) => enter(async () => (isGuest() ? guestStartFight(stage) : rpc('start_fight', { p_stage: stage })))

export const startCup = () => enter(() => rpc('start_cup', {}))

export const finishFight = (id: string, won: boolean): Promise<FightReward> => {
  fighting = false
  return act(async () => (isGuest() ? guestFinishFight(id, won) : rpc('finish_fight', { p_fight: id, p_won: won })))
}

export function useSession(): Session {
  useEffect(() => {
    if (booted) return
    booted = true
    document.addEventListener('visibilitychange', wake)
    void boot()
  }, [])
  return useSyncExternalStore(subscribe, () => session, () => START)
}

/** Hora do servidor, em segundos. */
export const serverNow = () => Date.now() / 1000 + session.clockShift
