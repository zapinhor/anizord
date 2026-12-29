import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { PILOT_BY_ID } from '@/data/pilots'
import { fromSnapshot } from '@/game/snapshot'
import { openDb, type ItemRow, type Player } from './helpers'

interface Rival { name: string; npc: number | null; trophies: number; robot: unknown }
interface Fight { id: string; npc: number | null; opponent: string; theirs: unknown }
interface Result { coins: number; streak: number; crown?: boolean; items: ItemRow[] }

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const fight = async (player: Player, won: boolean) => {
  const { id } = await player.call<Fight>('start_fight', { p_stage: null })
  return player.call<Result>('finish_fight', { p_fight: id, p_won: won })
}

describe('rival à mostra', () => {
  it('a luta é contra quem estava na tela', async () => {
    const ana = await game.player('SAna')
    const rival = await ana.call<Rival>('get_rival')
    expect(fromSnapshot(rival.robot)).not.toBeNull()
    expect(await ana.call<Rival>('get_rival')).toEqual(rival)
    const started = await ana.call<Fight>('start_fight', { p_stage: null })
    expect(started).toMatchObject({ npc: rival.npc, opponent: rival.name, theirs: rival.robot })
  })

  it('trocar cobra moedas e traz outro; sem moedas, não troca', async () => {
    const bia = await game.player('SBia')
    let before = await bia.call<Rival>('get_rival')
    for (let i = 0; i < 8; i++) {
      const next = await bia.call<Rival>('skip_rival')
      expect(next.name).not.toBe(before.name)
      before = next
    }
    expect((await bia.state()).player.coins).toBe(RULES.startCoins - 8 * RULES.skipPrice)
    await bia.setCoins(RULES.skipPrice - 1)
    await expect(bia.call('skip_rival')).rejects.toThrow('sem-moedas')
    expect(await bia.call<Rival>('get_rival')).toEqual(before)
  })
})

describe('série de vitórias', () => {
  it('5 seguidas dão uma coroa, e a coroa garante um piloto que não é comum', async () => {
    const caio = await game.player('SCaio')
    const results: Result[] = []
    for (let i = 0; i < 5; i++) results.push(await fight(caio, true))
    expect(results.map(({ streak }) => streak)).toEqual([1, 2, 3, 4, 5])
    expect(results.map(({ crown }) => crown ?? false)).toEqual([false, false, false, false, true])
    expect((await caio.state()).player).toMatchObject({ streak: 5, bestStreak: 5, crowns: 1 })
    await game.advance(4)
    const prize = (await fight(caio, true)).items[0]
    expect(PILOT_BY_ID.get(Number(prize?.ref))?.rarity).not.toBe('comum')
    expect((await caio.state()).player.crowns).toBe(0)
  })

  it('perder ou largar a luta zera a série, e a campanha não mexe nela', async () => {
    const duda = await game.player('SDuda')
    await fight(duda, true)
    const stage = await duda.call<Fight>('start_fight', { p_stage: 1 })
    await duda.call('finish_fight', { p_fight: stage.id, p_won: false })
    expect((await duda.state()).player.streak).toBe(1)
    expect((await fight(duda, true)).streak).toBe(2)
    await duda.call('start_fight', { p_stage: null })
    expect((await duda.state()).player).toMatchObject({ streak: 0, bestStreak: 2 })
    expect((await fight(duda, true)).streak).toBe(1)
  })
})

describe('defesa', () => {
  it('paga o dono do robô que venceu, com limite por ciclo e uma vez só', async () => {
    const [eva, fabio] = [await game.player('SEva'), await game.player('SFabio')]
    for (let i = 0; i < RULES.paidDefensesPerCycle + 2; i++) {
      await game.db.pg.query('insert into game.rival values ($1, $2, null) on conflict (player) do update set opponent = excluded.opponent, stage = null', [eva.id, fabio.id])
      await fight(eva, false)
    }
    const total = RULES.paidDefensesPerCycle * RULES.defenseCoins
    const state = await fabio.state()
    expect(state.defense).toEqual({ count: RULES.paidDefensesPerCycle, coins: total })
    expect(state.player.coins).toBe(RULES.startCoins + total)
    expect((await fabio.state()).player.coins).toBe(RULES.startCoins + total)
  })
})
