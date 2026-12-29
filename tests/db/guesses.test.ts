import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { fromSnapshot } from '@/game/snapshot'
import { openDb, robotSlots, type ItemRow, type Player } from './helpers'

interface Guess { left: number; guess: { id: string; a: { robot: unknown }; b: { robot: unknown }; pick: string | null; item: string | null; seed: number | null } | null }
interface Outcome { right: boolean; bonus: number; tune: number | null }

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const get = (player: Player) => player.call<Guess>('get_guess')
const openGuess = async (player: Player) => {
  const { guess } = await get(player)
  if (!guess) throw new Error('sem palpite')
  return guess
}
const place = (player: Player, guess: string, item: string, pick = 'a') => player.call<{ seed: number }>('place_guess', { p_guess: guess, p_item: item, p_pick: pick })
const finish = (player: Player, guess: string, winner: string) => player.call<Outcome>('finish_guess', { p_guess: guess, p_winner: winner })
const itemOf = async (player: Player, id: string) => (await player.state()).items.find((item) => item.id === id) as ItemRow

describe('palpites', () => {
  it('mostra dois robôs que podem lutar e esconde a semente até o palpite', async () => {
    const ana = await game.player('PAna')
    const sword = await ana.give('arma', 'espada')
    const guess = await openGuess(ana)
    expect(guess).toMatchObject({ pick: null, seed: null })
    for (const side of [guess.a, guess.b]) expect(fromSnapshot(side.robot)).not.toBeNull()
    expect(guess.a.robot).not.toEqual(guess.b.robot)
    await expect(finish(ana, guess.id, 'a')).rejects.toThrow('palpite-encerrado')
    const { seed } = await place(ana, guess.id, sword)
    // Fechou a página antes do fim: volta no mesmo ponto.
    expect(await openGuess(ana)).toMatchObject({ id: guess.id, pick: 'a', item: sword, seed })
    await expect(place(ana, guess.id, sword, 'b')).rejects.toThrow('palpite-encerrado')
    const outcome = await finish(ana, guess.id, 'a')
    expect(outcome.right).toBe(true)
    expect(outcome.bonus).toBeGreaterThanOrEqual(1)
    expect(outcome.bonus).toBeLessThanOrEqual(RULES.tuneStep)
    expect((await itemOf(ana, sword)).tune).toBe(outcome.bonus)
    await expect(finish(ana, guess.id, 'a')).rejects.toThrow('palpite-encerrado')
  })

  it('errar não tira nada, e há um limite por ciclo', async () => {
    const bia = await game.player('PBia')
    const sword = await bia.give('arma', 'espada')
    for (let i = 0; i < RULES.guessesPerCycle; i++) {
      const { id } = await openGuess(bia)
      await place(bia, id, sword)
      expect(await finish(bia, id, 'b')).toEqual({ right: false, bonus: 0, tune: null })
    }
    expect(await get(bia)).toEqual({ left: 0, guess: null })
    expect((await bia.state()).guessesLeft).toBe(0)
    expect((await itemOf(bia, sword)).tune).toBe(0)
    await game.advance(4)
    expect((await get(bia)).left).toBe(RULES.guessesPerCycle)
  })

  it('só afina arma própria, fora de leilão e abaixo do teto', async () => {
    const [caio, duda] = [await game.player('PCaio'), await game.player('PDuda')]
    const { id } = await openGuess(caio)
    await expect(place(caio, id, await duda.give('arma', 'espada'))).rejects.toThrow('itens-indisponiveis')
    await expect(place(caio, id, await caio.give('peca', 'farol:cabeca'))).rejects.toThrow('itens-indisponiveis')
    await expect(place(duda, id, await duda.give('arma', 'lanca'))).rejects.toThrow('palpite-encerrado')
    const full = await caio.give('arma', 'espada')
    await game.db.pg.query('update game.item set tune = $2 where id = $1', [full, RULES.maxTune])
    await expect(place(caio, id, full)).rejects.toThrow('afinacao-maxima')
    await game.db.pg.query('update game.item set tune = $2 where id = $1', [full, RULES.maxTune - 1])
    await place(caio, id, full)
    expect(await finish(caio, id, 'a')).toMatchObject({ bonus: 1, tune: RULES.maxTune })
  })

  it('a afinação vai para a luta e passa na fusão', async () => {
    const eva = await game.player('PEva')
    const ids = [await eva.give('arma', 'espada'), await eva.give('arma', 'espada'), await eva.give('arma', 'espada', 2), await eva.give('arma', 'lanca'), await eva.give('arma', 'lanca')]
    await game.db.pg.query('update game.item set tune = 6 where id = any($1::uuid[])', [[ids[1], ids[4]]])
    const { items } = await eva.call<{ items: ItemRow[] }>('fuse', { p_items: ids.slice(0, 2) })
    expect(items[0]).toMatchObject({ ref: 'espada', level: 2, tune: 6 })
    await eva.call('fuse_all', { p_skip: [], p_mix: false })
    const state = await eva.state()
    expect(state.items.filter(({ ref, tune }) => ref === 'espada' && tune === 6).map(({ level }) => level)).toEqual([3])
    expect(state.items.filter(({ ref, tune }) => ref === 'lanca' && tune === 6).map(({ level }) => level)).toEqual([2])
    const slots = robotSlots(state)
    slots.bracoDireito.weapon = state.items.find(({ ref, level }) => ref === 'lanca' && level === 2)?.id as string
    delete slots.bracoEsquerdo.weapon
    const snapshot = await eva.call('save_robot', { p_name: 'Afinado', p_slots: slots })
    expect(fromSnapshot(snapshot)?.weapons.bracoDireito).toMatchObject({ id: 'lanca', level: 2, tune: 6 })
  })
})
