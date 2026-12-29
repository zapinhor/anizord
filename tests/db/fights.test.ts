import { beforeAll, describe, expect, it } from 'vitest'
import { campaignCoins, RULES } from '@/data/economy'
import { OPPONENTS } from '@/data/opponents'
import { opponentBuild } from '@/game/opponent-build'
import { fromSnapshot, toSnapshot } from '@/game/snapshot'
import { openDb, type ItemRow, type Player } from './helpers'

interface Fight {
  id: string
  seed: number
  npc: number | null
  mine: unknown
  theirs: unknown
  opponent: string
}
interface Result {
  coins: number
  trophies: number
  items: ItemRow[]
}

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const start = (player: Player, stage: number | null) => player.call<Fight>('start_fight', { p_stage: stage })
const finish = (player: Player, fight: Fight, won: boolean) => player.call<Result>('finish_fight', { p_fight: fight.id, p_won: won })
const fightOnce = async (player: Player, stage: number | null, won: boolean) => finish(player, await start(player, stage), won)

describe('ranking', () => {
  it('sem outros jogadores luta com um oponente do jogo, com robôs que a simulação aceita', async () => {
    const solo = await game.player('Solo')
    const fight = await start(solo, null)
    expect(fight.npc).toBeGreaterThan(0)
    expect(fromSnapshot(fight.mine)).not.toBeNull()
    expect(fromSnapshot(fight.theirs)).not.toBeNull()
  })

  it('cobra a derrota no começo e devolve na vitória', async () => {
    const ana = await game.player('RAna')
    const fight = await start(ana, null)
    const during = (await ana.state()).player
    expect(during.trophies).toBeLessThan(RULES.startTrophies)
    expect(during.losses).toBe(1)
    const result = await finish(ana, fight, true)
    expect(result).toMatchObject({ coins: RULES.winCoins })
    expect((await ana.state()).player).toMatchObject({ trophies: RULES.startTrophies + result.trophies, wins: 1, losses: 0 })
    await expect(finish(ana, fight, true)).rejects.toThrow('luta-encerrada')
  })

  it('luta abandonada vira derrota e não pode ser vencida depois', async () => {
    const beto = await game.player('RBeto')
    const left = await start(beto, null)
    await start(beto, null)
    await expect(finish(beto, left, true)).rejects.toThrow('luta-encerrada')
    expect((await beto.state()).player.losses).toBe(2)
  })

  it('ninguém encerra a luta de outra pessoa', async () => {
    const [caio, duda] = [await game.player('RCaio'), await game.player('RDuda')]
    await expect(finish(duda, await start(caio, null), true)).rejects.toThrow('luta-encerrada')
  })

  it('paga só 5 lutas por ciclo e dá um piloto a cada 3 vitórias pagas', async () => {
    const eva = await game.player('REva')
    const results: Result[] = []
    for (let i = 0; i < 7; i++) results.push(await fightOnce(eva, null, true))
    expect(results.map((result) => result.coins)).toEqual([18, 18, 18, 18, 18, 0, 0])
    expect(results.map((result) => result.items.length)).toEqual([0, 0, 1, 0, 0, 0, 0])
    expect(results[2]?.items[0]).toMatchObject({ kind: 'piloto', level: 1, bound: true })
    expect((await eva.state()).player.paidFightsLeft).toBe(0)
    await game.advance(4)
    expect((await eva.state()).player.paidFightsLeft).toBe(5)
    expect((await fightOnce(eva, null, false)).coins).toBe(RULES.loseCoins)
  })

  it('mostra a classificação com o robô de cada um', async () => {
    const fabio = await game.player('RFabio')
    const { players, position } = await fabio.call<{ players: { name: string; mine: boolean; trophies: number; robot: unknown }[]; position: number }>('get_ranking')
    expect(players.map((player) => player.trophies)).toEqual(players.map((player) => player.trophies).sort((a, b) => b - a))
    expect(players.filter((player) => player.mine).map((player) => player.name)).toEqual(['RFabio'])
    expect(players.every((player) => fromSnapshot(player.robot))).toBe(true)
    expect(position).toBeGreaterThan(1)
  })
})

describe('campanha', () => {
  it('libera uma fase por vez e paga cada uma só uma vez, sem mexer nos troféus', async () => {
    const gil = await game.player('RGil')
    await expect(start(gil, 2)).rejects.toThrow('fase-bloqueada')
    await expect(start(gil, 11)).rejects.toThrow('fase-bloqueada')
    await expect(start(gil, 0)).rejects.toThrow('fase-bloqueada')
    expect((await fightOnce(gil, 1, false)).coins).toBe(0)
    await expect(start(gil, 2)).rejects.toThrow('fase-bloqueada')
    expect((await fightOnce(gil, 1, true)).coins).toBe(campaignCoins(1))
    expect((await fightOnce(gil, 1, true)).coins).toBe(0)
    expect((await fightOnce(gil, 2, true)).coins).toBe(campaignCoins(2))
    const state = await gil.state()
    expect(state.campaign).toEqual([1, 2])
    expect(state.player).toMatchObject({ trophies: RULES.startTrophies, losses: 0, paidFightsLeft: 5 })
  })

  it('os 10 oponentes têm robôs válidos', () => {
    expect(OPPONENTS.map((opponent) => opponent.stage)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    for (const opponent of OPPONENTS) {
      const build = opponentBuild(opponent)
      expect(fromSnapshot(toSnapshot(build))).toEqual(build)
    }
  })
})
