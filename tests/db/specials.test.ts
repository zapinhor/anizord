import { beforeAll, describe, expect, it } from 'vitest'
import { EXTRA_CARDS, EXTRA_COUNT, RULES } from '@/data/economy'
import { EDITION_IDS } from '@/data/editions'
import { openDb, robotSlots, type ItemRow, type Player } from './helpers'

const NARUTO = '17'
let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const fuse = async (player: Player, ...ids: string[]) => (await player.call<{ items: ItemRow[] }>('fuse', { p_items: ids })).items[0]
const jokers = (player: Player, count: number, bound = false) =>
  Promise.all(Array.from({ length: count }, () => player.give('coringa', 'coringa', 1, bound)))

describe('cartas extras', () => {
  it('saem na chance anunciada, sempre brilhantes ou coringas', async () => {
    const ana = await game.player('EspAna')
    const draws = 3000
    const { rows } = await game.db.pg.query<{ count: number; draws: number }>(
      `select coalesce(cardinality(ids), 0) as count, count(*)::integer as draws
       from (select game.give_extras($1, 'piloto', 'ataque') as ids from generate_series(1, $2)) drawn group by 1`,
      [ana.id, draws],
    )
    for (const { count, percent } of EXTRA_COUNT) {
      expect(Math.abs(((rows.find((row) => row.count === count)?.draws ?? 0) * 100) / draws - percent)).toBeLessThan(4)
    }
    const extras = (await ana.state()).items.filter(({ bound }) => !bound)
    const total = EXTRA_CARDS.reduce((sum, { weight }) => sum + weight, 0)
    const shareOf = (ids: readonly string[]) => (extras.filter(({ kind, ref }) => kind === 'coringa' && ids.includes(ref)).length * 100) / extras.length
    const promised = (ids: readonly string[]) => (EXTRA_CARDS.reduce((sum, { id, weight }) => (ids.includes(id) ? sum + weight : sum), 0) * 100) / total
    expect(Math.abs(shareOf(['coringa']) - promised(['coringa']))).toBeLessThan(4)
    expect(Math.abs(shareOf(EDITION_IDS) - promised(EDITION_IDS))).toBeLessThan(1.5)
    expect(extras.every(({ level, edition }) => level === 1 && edition === null)).toBe(true)
    expect(extras.every(({ kind, special }) => special === (kind !== 'coringa'))).toBe(true)
  })

  it('a brilhante rende o dobro e o coringa não rende', async () => {
    const beto = await game.player('EspBeto')
    const income = async () => (await beto.state()).player.income
    const before = await income()
    await jokers(beto, 2)
    expect(await income()).toBe(before)
    const { items } = await beto.state()
    const ref = ['17', '40', '27', '85', '13'].find((id) => !items.some((item) => item.kind === 'piloto' && item.ref === id)) ?? NARUTO
    await beto.give('piloto', ref)
    const plain = (await income()) - before
    await beto.give('piloto', ref, 1, false, true)
    expect(plain).toBeGreaterThan(0)
    expect((await income()) - before).toBe(plain * RULES.specialIncome)
  })
})

describe('fusão com brilhante e coringa', () => {
  it(`brilhante com comum passa o brilho em ${RULES.shinyFusePercent}% das vezes, e duas brilhantes sempre`, async () => {
    const caio = await game.player('EspCaio')
    const shine = async (count: number, ...cards: readonly (readonly [string, boolean])[]) => {
      let shiny = 0
      for (let turn = 0; turn < count; turn += 1) {
        const ids = await Promise.all(cards.map(([ref, special]) => caio.give('piloto', ref, 1, false, special)))
        if ((await fuse(caio, ...ids))?.special) shiny += 1
      }
      return (shiny * 100) / count
    }
    expect(await shine(8, [NARUTO, true], [NARUTO, true])).toBe(100)
    expect(Math.abs((await shine(240, [NARUTO, false], [NARUTO, true])) - RULES.shinyFusePercent)).toBeLessThan(12)
    expect(Math.abs((await shine(240, [NARUTO, true], ['40', false], ['27', false])) - 100 / 3)).toBeLessThan(13)
    const [joker = ''] = await jokers(caio, 1)
    expect(await fuse(caio, await caio.give('piloto', NARUTO, 1, false, true), joker)).toMatchObject({ level: 2, special: true })
    const plain = [await caio.give('piloto', NARUTO), await caio.give('piloto', NARUTO)] as const
    expect(await fuse(caio, ...plain)).toMatchObject({ level: 2, special: false })
  })

  it('a carta sobe com tantos coringas quanto o nível dela, e eles são gastos', async () => {
    const duda = await game.player('EspDuda')
    const wild = await jokers(duda, 4)
    const second = await fuse(duda, await duda.give('piloto', NARUTO), wild[0] ?? '')
    expect(second).toMatchObject({ kind: 'piloto', ref: NARUTO, level: 2, bound: false })
    await expect(fuse(duda, second?.id ?? '', wild[1] ?? '')).rejects.toThrow('fusao-invalida')
    expect(await fuse(duda, second?.id ?? '', wild[1] ?? '', wild[2] ?? '')).toMatchObject({ ref: NARUTO, level: 3 })
    expect((await duda.state()).items.filter(({ kind }) => kind === 'coringa').map(({ id }) => id)).toEqual([wild[3]])
  })

  it('coringa preso prende o resultado', async () => {
    const enzo = await game.player('EspEnzo')
    const [joker] = await jokers(enzo, 1, true)
    expect(await fuse(enzo, await enzo.give('peca', 'farol:cabeca'), joker ?? '')).toMatchObject({ level: 2, bound: true })
  })

  it('recusa coringa sozinho, coringa a mais, coringa com duas cartas e carta no nível máximo', async () => {
    const gabi = await game.player('EspGabi')
    const wild = await jokers(gabi, 5)
    const card = await gabi.give('piloto', NARUTO)
    await expect(fuse(gabi, ...wild.slice(0, 2))).rejects.toThrow('fusao-invalida')
    await expect(fuse(gabi, ...wild.slice(0, 3))).rejects.toThrow('fusao-invalida')
    await expect(fuse(gabi, card, ...wild.slice(0, 2))).rejects.toThrow('fusao-invalida')
    await expect(fuse(gabi, card, await gabi.give('piloto', NARUTO), wild[0] ?? '')).rejects.toThrow('fusao-invalida')
    await expect(fuse(gabi, await gabi.give('piloto', NARUTO, 5), ...wild)).rejects.toThrow('nivel-maximo')
    expect((await gabi.state()).items.filter(({ kind }) => kind === 'coringa')).toHaveLength(5)
  })
})

describe('coringa fora da fusão', () => {
  it('não entra no robô, não vai a bico e não pode ser desejado', async () => {
    const hugo = await game.player('EspHugo')
    const [joker = ''] = await jokers(hugo, 1)
    const slots = robotSlots(await hugo.state())
    for (const change of [{ pilot: joker }, { part: joker }]) {
      const wrong = { ...slots, cabeca: { ...slots.cabeca, ...change } }
      await expect(hugo.call('save_robot', { p_name: 'Teste', p_slots: JSON.stringify(wrong) })).rejects.toThrow('robo-incompleto')
    }
    await expect(hugo.call('set_wish', { p_kind: 'coringa', p_ref: 'coringa', p_on: true })).rejects.toThrow()
  })

  it('pode ser leiloado, e a vitrine diz quando a carta é brilhante', async () => {
    const iris = await game.player('EspIris')
    const [joker] = await jokers(iris, 1)
    await iris.call('create_auction', { p_item: joker, p_price: 50, p_hours: 4 })
    await iris.call('create_auction', { p_item: await iris.give('piloto', NARUTO, 1, false, true), p_price: 50, p_hours: 4 })
    const { rows } = await game.db.pg.query<{ item: Partial<ItemRow> }>('select item from game.auction where seller = $1', [iris.id])
    expect(rows.map(({ item }) => [item.kind, item.special]).sort()).toEqual([['coringa', false], ['piloto', true]])
  })
})
