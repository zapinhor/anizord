import { beforeAll, describe, expect, it } from 'vitest'
import { EDITION_IDS, EDITIONS } from '@/data/editions'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { fusionCount, planOf } from '@/state/fusion'
import { incomeOf } from '@/state/items'
import { openDb, robotSlots, type ItemRow, type Player } from './helpers'

const NARUTO = '17'
let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const fuse = async (player: Player, ...ids: string[]) => (await player.call<{ items: ItemRow[] }>('fuse', { p_items: ids })).items[0]
const mine = async (player: Player, test: (item: ItemRow) => boolean) => (await player.state()).items.filter(test)

describe('coringa de cada especial', () => {
  it('só funde com carta do nível dele, piloto ou peça, e vira a especial', async () => {
    const ana = await game.player('EdiAna')
    for (const id of EDITION_IDS) {
      const { level } = EDITIONS[id]
      for (const [kind, ref] of [['piloto', NARUTO], ['peca', 'farol:cabeca']] as const) {
        const joker = await ana.give('coringa', id)
        for (const wrong of [1, 2, 3, 4, 5].filter((value) => value !== level)) {
          await expect(fuse(ana, await ana.give(kind, ref, wrong), joker)).rejects.toThrow('coringa-nivel')
        }
        expect(await fuse(ana, await ana.give(kind, ref, level), joker)).toMatchObject({ kind, ref, level, edition: id, special: false })
        expect(await mine(ana, (item) => item.id === joker)).toHaveLength(0)
      }
    }
  })

  it('recusa coringa trocado: dois de especial, comum junto, sem carta ou com duas cartas', async () => {
    const beto = await game.player('EdiBeto')
    const [aurora, other, wild] = [await beto.give('coringa', 'aurora'), await beto.give('coringa', 'aurora'), await beto.give('coringa', 'coringa')]
    const [card, twin] = [await beto.give('piloto', NARUTO, 3), await beto.give('piloto', NARUTO, 3)]
    for (const ids of [[card, aurora, other], [card, aurora, wild], [aurora], [aurora, other], [card, twin, aurora]]) {
      await expect(fuse(beto, ...ids)).rejects.toThrow('fusao-invalida')
    }
    expect(await mine(beto, ({ id }) => [aurora, other, wild, card, twin].includes(id))).toHaveLength(5)
  })

  it('a brilhante vira só especial, e carta presa prende o resultado', async () => {
    const caio = await game.player('EdiCaio')
    const made = await fuse(caio, await caio.give('piloto', NARUTO, 4, true, true), await caio.give('coringa', 'blindada'))
    expect(made).toMatchObject({ edition: 'blindada', special: false, bound: true })
  })

  it('a especial não funde de novo e sai no mural', async () => {
    const duda = await game.player('EdiDuda')
    const [one, two] = [await duda.give('piloto', NARUTO, 3, false, false, 'aurora'), await duda.give('piloto', NARUTO, 3)]
    await expect(fuse(duda, one, two)).rejects.toThrow('fusao-invalida')
    await expect(fuse(duda, one, await duda.give('coringa', 'aurora'))).rejects.toThrow('fusao-invalida')
    await fuse(duda, two, await duda.give('coringa', 'aurora'))
    const { rows } = await game.db.pg.query<{ data: Record<string, unknown> }>(`select data from game.feed where kind = 'especial' and player = $1`, ['EdiDuda'])
    expect(rows[0]?.data).toMatchObject({ kind: 'piloto', ref: NARUTO, edition: 'aurora' })
  })
})

describe('renda e uso da especial', () => {
  it('rende o valor dela, somado à melhor cópia comum, e uma vez por especial', async () => {
    const enzo = await game.player('EdiEnzo')
    const income = async () => (await enzo.state()).player.income
    for (const id of EDITION_IDS) {
      for (const [kind, ref, coins] of [['piloto', '13', EDITIONS[id].pilotIncome], ['peca', 'socorro:pernas', EDITIONS[id].partIncome]] as const) {
        const { items } = await enzo.state()
        if (!items.some((item) => item.kind === kind && item.ref === ref)) await enzo.give(kind, ref, 5)
        await enzo.give(kind, ref, 5)
        const before = await income()
        await enzo.give(kind, ref, EDITIONS[id].level, false, false, id)
        expect((await income()) - before).toBe(coins)
        await enzo.give(kind, ref, EDITIONS[id].level, false, false, id)
        expect((await income()) - before).toBe(coins)
        expect(incomeOf({ kind, ref, level: EDITIONS[id].level, edition: id })).toBe(coins)
      }
    }
  })

  it('no robô, a peça especial aparece no retrato que os outros veem', async () => {
    const gabi = await game.player('EdiGabi')
    const slots = robotSlots(await gabi.state())
    const part = await gabi.give('peca', 'farol:cabeca', 5, false, false, 'eclipse')
    await gabi.call('save_robot', { p_name: 'Teste', p_slots: JSON.stringify({ ...slots, cabeca: { ...slots.cabeca, part } }) })
    const seen = await (await game.player('EdiHugo')).call<{ robot: { slots: Record<string, Record<string, unknown>> } }>('view_player', { p_name: 'EdiGabi' })
    expect(seen.robot.slots['cabeca']).toMatchObject({ part: 'farol:cabeca', partLevel: 5, partEdition: 'eclipse' })
    expect(seen.robot.slots['tronco']).not.toHaveProperty('partEdition')
  })
})

describe('fundir todas', () => {
  it('sobe os pares em cascata, faz a conta que a tela mostra e deixa de fora o que não pode', async () => {
    const iris = await game.player('EdiIris')
    for (let index = 0; index < 9; index++) await iris.give('peca', 'farol:cabeca')
    for (let index = 0; index < 2; index++) {
      await iris.give('piloto', '40', 5)
      await iris.give('coringa', 'coringa')
      await iris.give('piloto', '27', 3, false, false, 'aurora')
    }
    const locked = await iris.give('piloto', '85')
    await iris.give('piloto', '85')
    await iris.call('set_lock', { p_item: locked, p_locked: true })
    const before = await iris.state()
    const plans = planOf(before.items, false)
    const expected = plans.reduce((sum, { fusions }) => sum + fusions, 0)
    const { count, items } = await iris.call<{ count: number; items: ItemRow[] }>('fuse_all', {})
    expect(count).toBe(expected)
    expect(items.filter(({ ref }) => ref === 'farol:cabeca').map(({ level }) => level)).toEqual([4])
    const after = await iris.state()
    expect(fusionCount(after.items)).toBe(0)
    // O pop-up promete exatamente o que o banco faz.
    const shape = (list: readonly { ref: string; level: number; special?: boolean }[]) => list.map(({ ref, level, special }) => `${ref}:${level}:${String(special)}`).sort()
    const gone = before.items.filter(({ id }) => after.items.every((item) => item.id !== id))
    const born = after.items.filter(({ id }) => before.items.every((item) => item.id !== id))
    expect(shape(plans.flatMap(({ used }) => used))).toEqual(shape(gone))
    expect(shape(plans.flatMap(({ made }) => made))).toEqual(shape(born))
    expect(after.items.filter(({ ref, level }) => ref === '40' && level === 5).length).toBe(before.items.filter(({ ref, level }) => ref === '40' && level === 5).length)
    expect(after.items.filter(({ kind }) => kind === 'coringa')).toHaveLength(2)
    expect(after.items.filter(({ edition }) => edition)).toHaveLength(2)
    expect(after.items.some(({ id }) => id === locked)).toBe(true)
    for (const slot of Object.values(after.robot.slots)) expect(after.items.some(({ id }) => id === slot.pilot) && after.items.some(({ id }) => id === slot.part)).toBe(true)
    await expect(iris.call('fuse_all', {})).rejects.toThrow('nada-a-fundir')
  })

  it('com p_mix, junta as sobras: mesmo total da tela, e o brilho vai a sorteio', async () => {
    const lia = await game.player('EdiLia')
    for (let copy = 0; copy < 60; copy += 1) await lia.give('peca', `${SET_IDS[copy % 8]}:${SLOT_IDS[copy % 5]}`, 3, false, copy < 40)
    const before = await lia.state()
    const { count, items } = await lia.call<{ count: number; items: ItemRow[] }>('fuse_all', { p_mix: true })
    expect(count).toBe(fusionCount(before.items))
    expect(count).toBeGreaterThan(planOf(before.items, false).reduce((sum, { fusions }) => sum + fusions, 0))
    expect(items.some(({ special }) => special)).toBe(true)
    expect(fusionCount((await lia.state()).items)).toBe(0)
  })

  it('junta brilhante só com brilhante e deixa de fora o que o jogador pediu', async () => {
    const joao = await game.player('EdiJoao')
    for (const shiny of [true, true, false, false]) await joao.give('peca', 'espectro:tronco', 4, false, shiny)
    for (let copy = 0; copy < 2; copy += 1) await joao.give('piloto', '27', 4)
    const { items } = await joao.call<{ items: ItemRow[] }>('fuse_all', { p_skip: ['piloto:27'] })
    expect(items.filter(({ ref, level }) => ref === 'espectro:tronco' && level === 5).map(({ special }) => special).sort()).toEqual([false, true])
    expect((await joao.state()).items.filter(({ ref, level }) => ref === '27' && level === 4)).toHaveLength(2)
  })
})
