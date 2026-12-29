import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RULES } from '@/data/economy'
import { SLOT_IDS } from '@/data/slots'
import { simulateBattle } from '@/game/battle/simulate'
import { fromSnapshot } from '@/game/snapshot'
import { expiryOf } from '@/net/auth'

const KEY = 'anizord:convidado'
const stored = new Map<string, string>()

beforeEach(() => {
  stored.clear()
  vi.resetModules()
  vi.stubGlobal('window', {
    localStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) },
  })
})

const load = () => import('@/state/guest')

describe('modo convidado', () => {
  it('começa com 8 pilotos, 5 peças e um robô que pode lutar', async () => {
    const { guestState } = await load()
    const { snapshotOf } = await import('@/state/robot-items')
    for (let game = 0; game < 40; game += 1) {
      stored.clear()
      const state = guestState()
      expect(state.items.filter(({ kind }) => kind === 'piloto')).toHaveLength(8)
      expect(state.items.filter(({ kind }) => kind === 'peca')).toHaveLength(SLOT_IDS.length)
      expect(snapshotOf(state.items, state.robot)).not.toBeNull()
    }
  })

  it('dá quatro armas a quem já jogava antes delas', async () => {
    const { guestState } = await load()
    const { items, robot } = guestState()
    const old = JSON.parse(stored.get(KEY) ?? '{}')
    old.items = old.items.filter(({ kind }: { kind: string }) => kind !== 'arma')
    for (const slot of SLOT_IDS) delete old.slots[slot].weapon
    stored.set(KEY, JSON.stringify(old))
    vi.resetModules()
    const again = (await load()).guestState()
    const { snapshotOf } = await import('@/state/robot-items')
    expect(again.items.filter(({ kind }) => kind !== 'arma')).toEqual(items.filter(({ kind }) => kind !== 'arma'))
    expect(again.items.filter(({ kind }) => kind === 'arma')).toHaveLength(4)
    expect(again.robot.name).toBe(robot.name)
    expect(Object.values(fromSnapshot(snapshotOf(again.items, again.robot))?.weapons ?? {})).toHaveLength(4)
  })

  it('guarda o jogo e volta igual em outra visita', async () => {
    const first = (await load()).guestState()
    vi.resetModules()
    expect((await load()).guestState()).toEqual(first)
  })

  it.each(['', 'lixo', 'null', '[]', '{"version":99}', '{"version":1,"items":[],"name":"x","slots":{}}'])('recomeça com dados estranhos: %s', async (text) => {
    stored.set(KEY, text)
    const { guestState, parseSave } = await load()
    expect(parseSave(text)).toBeNull()
    expect(guestState().items.length).toBeGreaterThan(0)
  })

  it('joga sem armazenamento', async () => {
    vi.stubGlobal('window', {
      get localStorage(): never {
        throw new Error('bloqueado')
      },
    })
    const { guestState } = await load()
    expect(guestState()).toEqual(guestState())
  })

  it('libera as fases em ordem e dá um piloto a cada 3 vitórias', async () => {
    const { guestState, guestStartFight, guestFinishFight } = await load()
    expect(() => guestStartFight(2)).toThrow('fase-bloqueada')
    const before = guestState().items.length
    for (let stage = 1; stage <= RULES.winsPerPilot; stage += 1) {
      const fight = guestStartFight(stage)
      const prize = guestFinishFight(fight.id, true).items
      expect(prize).toHaveLength(stage === RULES.winsPerPilot ? 1 : 0)
      expect(() => guestFinishFight(fight.id, true)).toThrow('luta-encerrada')
    }
    expect(guestState().items).toHaveLength(before + 1)
    expect(guestState().campaign).toEqual([1, 2, 3])
  })

  it('sorteia um oponente que pode lutar', async () => {
    const { guestStartFight } = await load()
    const { mine, theirs, seed } = guestStartFight(null)
    const [a, b] = [fromSnapshot(mine), fromSnapshot(theirs)]
    if (!a || !b) throw new Error('robô inválido')
    expect(simulateBattle(a, b, seed).length).toBeGreaterThan(10)
  })
})

describe('validade do crachá', () => {
  const token = (payload: unknown) => `a.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.c`
  it('lê o vencimento', () => expect(expiryOf(token({ exp: 1_800_000_000 }))).toBe(1_800_000_000_000))
  it.each(['', 'a.b.c', token({}), token({ exp: 'x' })])('trata como vencido o que não entende', (value) => expect(expiryOf(value)).toBe(0))
})
