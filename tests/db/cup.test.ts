import { beforeAll, describe, expect, it } from 'vitest'
import { CUP } from '@/data/cup'
import { RULES } from '@/data/economy'
import { cupBuild } from '@/game/cup-build'
import { fromSnapshot, toSnapshot } from '@/game/snapshot'
import { openDb, type Player } from './helpers'

interface Cup { league: number; run: number; best: number; champion: boolean; runsLeft: number; renewsAt: number; endsAt: number; table: { name: string; league: number; mine: boolean }[] }
interface Fight { id: string; opponent: string | null; theirs: unknown; cup: { league: number; round: number; rounds: number } }
interface Result { coins: number; cup: { run: number; over: boolean; promoted: boolean; prize: { kind: string; count: number }[] } }

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const start = (player: Player) => player.call<Fight>('start_cup')
const cupOf = (player: Player) => player.call<Cup>('get_cup')
const fight = async (player: Player, won: boolean) => player.call<Result>('finish_fight', { p_fight: (await start(player)).id, p_won: won })
const league = (index: number) => {
  const found = CUP[index - 1]
  if (!found) throw new Error('liga inválida')
  return found
}

describe('campeonato', () => {
  it('todo rival tem um robô que pode lutar', () => {
    for (const { rivals } of CUP) for (const rival of rivals) expect(fromSnapshot(toSnapshot(cupBuild(rival)))).toEqual(cupBuild(rival))
  })

  it('emenda as lutas, promove na hora e entrega o prêmio', async () => {
    const ana = await game.player('CAna')
    const { rivals, coins } = league(1)
    for (const [index, rival] of rivals.entries()) {
      const opened = await start(ana)
      expect(opened.cup).toEqual({ league: 1, round: index + 1, rounds: rivals.length })
      expect(opened.theirs).toEqual(toSnapshot(cupBuild(rival)))
      const last = index === rivals.length - 1
      const result = await ana.call<Result>('finish_fight', { p_fight: opened.id, p_won: true })
      expect(result).toMatchObject({ coins, cup: { run: index + 1, over: last, promoted: last } })
    }
    expect(await cupOf(ana)).toMatchObject({ league: 2, run: 0, runsLeft: RULES.cupRunsPerDay - 1 })
    const state = await ana.state()
    expect(state.packs).toEqual([{ kind: 'arma', pack: 'geral', count: 1 }])
    expect(state.player).toMatchObject({ coins: RULES.startCoins + rivals.length * coins, wins: 0, trophies: RULES.startTrophies, paidFightsLeft: RULES.paidFightsPerCycle })
  })

  it('perder encerra a sequência, e as entradas voltam no dia seguinte', async () => {
    const bia = await game.player('CBia')
    await fight(bia, true)
    expect(await cupOf(bia)).toMatchObject({ run: 1, best: 1 })
    expect((await fight(bia, false)).cup).toMatchObject({ run: 1, over: true })
    expect(await cupOf(bia)).toMatchObject({ run: 0, best: 1, runsLeft: RULES.cupRunsPerDay - 1 })
    for (let i = 1; i < RULES.cupRunsPerDay; i++) await fight(bia, false)
    await expect(start(bia)).rejects.toThrow('sem-entradas')
    expect((await bia.state()).cupRunsLeft).toBe(0)
    await game.advance(24)
    expect((await bia.state()).cupRunsLeft).toBe(RULES.cupRunsPerDay)
    await start(bia)
  })

  it('largar a luta no meio perde a sequência, e o resultado atrasado não vale', async () => {
    const caio = await game.player('CCaio')
    await fight(caio, true)
    const left = await start(caio)
    expect((await cupOf(caio)).run).toBe(0)
    await caio.call('start_fight', { p_stage: 1 })
    await expect(caio.call('finish_fight', { p_fight: left.id, p_won: true })).rejects.toThrow('luta-encerrada')
    expect((await start(caio)).cup.round).toBe(1)
  })

  it('na última liga vira campeão, com um prêmio por temporada, e a semana seguinte desce uma liga', async () => {
    const duda = await game.player('CDuda')
    await cupOf(duda)
    await game.db.pg.query('update game.cup set league = 5 where player = $1', [duda.id])
    const crown = async () => {
      let last: Result | undefined
      for (let i = 0; i < league(5).rivals.length; i++) last = await fight(duda, true)
      return last
    }
    expect((await crown())?.cup.promoted).toBe(true)
    const jokers = async () => (await duda.state()).items.filter(({ kind }) => kind === 'coringa').length
    expect(await jokers()).toBe(1)
    expect(await cupOf(duda)).toMatchObject({ league: 5, champion: true })
    expect((await crown())?.cup).toMatchObject({ promoted: false, prize: [] })
    expect(await jokers()).toBe(1)
    const { endsAt } = await cupOf(duda)
    await game.advance((endsAt - (await duda.state()).now) / 3600 + 1)
    const next = await cupOf(duda)
    expect(next).toMatchObject({ league: 4, champion: false, best: 0 })
    expect(next.endsAt - endsAt).toBe(7 * 86400)
    expect(next.table).toEqual([{ name: 'CDuda', league: 4, best: 0, champion: false, mine: true }])
  })

  it('pode trazer o robô de outro jogador da liga, e a defesa dele conta', async () => {
    const [eva, fabio] = [await game.player('CEva'), await game.player('CFabio')]
    for (const player of [eva, fabio]) await cupOf(player)
    await game.db.pg.query("update game.rule set value = 100 where key = 'cupGuestPercent'")
    await game.db.pg.query("update game.cup set league = 3 where player = any($1::uuid[])", [[eva.id, fabio.id]])
    const opened = await start(eva)
    expect(opened.opponent).toBe('CFabio')
    await eva.call('finish_fight', { p_fight: opened.id, p_won: false })
    expect((await fabio.state()).defense).toEqual({ count: 1, coins: RULES.defenseCoins })
    await game.db.pg.query("update game.rule set value = $1 where key = 'cupGuestPercent'", [RULES.cupGuestPercent])
  })
})
