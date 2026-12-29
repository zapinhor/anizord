import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { POST_BY_ID } from '@/data/posts'
import type { Bazaar, Drawn } from '@/net/types'
import { goalAt, pointsOf } from '@/state/posts'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const GOJO = '127691' // Magia
const NARUTO = '17'
const postOf = async (player: Player, id: string) => (await player.state()).posts.find(({ post }) => post === id)

const LUFFY = '40'
const byId = (id: string) => {
  const post = POST_BY_ID.get(id)
  if (!post) throw new Error(`posto sumiu: ${id}`)
  return post
}
const put = (player: Player, post: string, slot: number, item: string | null) => player.call('set_post', { p_post: post, p_slot: slot, p_item: item })
const fill = (player: Player, post: string, points: number, level = 1) =>
  game.db.pg.query('insert into game.post_progress values ($1, $2, $3, $4) on conflict (player, post) do update set points = $3, level = $4', [player.id, post, points, level])

describe('postos', () => {
  it('rende por ciclo a mesma conta da tela, com metade a mais no poder certo, e para na meta', async () => {
    const ana = await game.player('PAna')
    const card = await ana.give('piloto', GOJO, 3)
    await put(ana, 'antena', 2, card)
    expect(await postOf(ana, 'antena')).toMatchObject({ level: 3, rate: 8, goal: goalAt(byId('antena').goal, 3) })
    await put(ana, 'antena', 2, null)
    await put(ana, 'antena', 1, card)
    const [item] = (await ana.state()).items.filter(({ id }) => id === card)
    expect(item).toMatchObject({ busy: 'posto', restUntil: null })
    expect(await postOf(ana, 'antena')).toMatchObject({ rate: item && pointsOf(item, byId('antena'), 1), points: 0, crew: { 1: card } })
    await expect(ana.call('claim_post', { p_post: 'antena' })).rejects.toThrow('nada-a-receber')
    await game.advance(4 * RULES.maxCycles)
    expect((await postOf(ana, 'antena'))?.points).toBe(12 * RULES.maxCycles)
    await fill(ana, 'antena', goalAt(byId('antena').goal, 3) - 1, 3)
    await game.advance(4)
    const full = await postOf(ana, 'antena')
    expect(full?.points).toBe(full?.goal)
    await expect(put(ana, 'antena', 1, null)).rejects.toThrow('posto-cheio')
  })

  it('o nível é o da carta mais fraca: subir guarda os pontos, descer guarda a fração', async () => {
    const lia = await game.player('PLia')
    const [strong, weak] = [await lia.give('piloto', GOJO, 4, false, true), await lia.give('piloto', LUFFY, 2)]
    await put(lia, 'padaria', 1, strong)
    expect(await postOf(lia, 'padaria')).toMatchObject({ level: 4, rate: 32 })
    await fill(lia, 'padaria', 100, 4)
    await put(lia, 'padaria', 2, weak)
    expect(await postOf(lia, 'padaria')).toMatchObject({ level: 2, points: 25, rate: 8 + 4 })
    await put(lia, 'padaria', 2, null)
    expect(await postOf(lia, 'padaria')).toMatchObject({ level: 4, points: 25 })
    // Vazio, fica no nível que estava.
    await put(lia, 'padaria', 1, null)
    expect(await postOf(lia, 'padaria')).toMatchObject({ level: 4, points: 25, rate: 0 })
  })

  it('o prêmio cresce com o nível, a barra zera e a equipe descansa', async () => {
    const caio = await game.player('PCaio')
    const card = await caio.give('piloto', GOJO, 3)
    await put(caio, 'padaria', 1, card)
    await fill(caio, 'padaria', goalAt(byId('padaria').goal, 3), 3)
    expect(await caio.call('claim_post', { p_post: 'padaria' })).toEqual({ count: 2, items: [] })
    const state = await caio.state()
    expect(state.packs).toContainEqual({ kind: 'peca', pack: 'geral', count: 2 })
    expect(state.posts.find(({ post }) => post === 'padaria')).toMatchObject({ level: 1, points: 0, crew: {} })
    const rested = state.items.find(({ id }) => id === card)
    expect(rested?.busy).toBeNull()
    expect((rested?.restUntil ?? 0) - state.now).toBeCloseTo(RULES.postRestHours * 3600, -2)
    await expect(put(caio, 'antena', 1, card)).rejects.toThrow('carta-descansando')
    // O descanso só vale para postos.
    await caio.call('create_auction', { p_item: card, p_price: 50, p_hours: 4 })
    await game.advance(RULES.postRestHours + 1)
    await put(caio, 'antena', 1, await caio.give('piloto', LUFFY))
  })

  it('a fundição entrega coringas presos à conta', async () => {
    const nina = await game.player('PNina')
    await fill(nina, 'fundicao', goalAt(byId('fundicao').goal, 5), 5)
    const { count, items } = await nina.call<Drawn & { count: number }>('claim_post', { p_post: 'fundicao' })
    expect(count).toBe(2)
    expect(items.every(({ kind, bound }) => kind === 'coringa' && bound)).toBe(true)
  })

  it('o evento aceita qualquer poder, paga piloto brilhante e fecha no fim', async () => {
    const teo = await game.player('PTeo')
    await game.db.pg.query(`update game.post set ends_at = game.clock() + interval '20 hours' where id = 'virada'`)
    const [gojo, luffy] = [await teo.give('piloto', GOJO), await teo.give('piloto', LUFFY)]
    await put(teo, 'virada', 1, gojo)
    await put(teo, 'virada', 2, luffy)
    expect((await postOf(teo, 'virada'))?.rate).toBe(6)
    await fill(teo, 'virada', byId('virada').goal)
    const { items } = await teo.call<Drawn>('claim_post', { p_post: 'virada' })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ kind: 'piloto', special: true })
    // Quem estava lá no fim volta sozinho, só com os ciclos de antes.
    const late = await teo.give('piloto', NARUTO)
    await put(teo, 'virada', 1, late)
    await game.advance(24)
    const state = await teo.state()
    expect(state.posts.find(({ post }) => post === 'virada')?.points).toBeLessThanOrEqual(3 * 5)
    expect(state.items.find(({ id }) => id === late)?.busy).toBeNull()
    await expect(put(teo, 'virada', 1, late)).rejects.toThrow('evento-encerrado')
  })

  it('não aceita repetido, peça, carta ocupada nem lugar que não existe; a troca libera a anterior', async () => {
    const beto = await game.player('PBeto')
    const [one, two, other] = [await beto.give('piloto', GOJO), await beto.give('piloto', GOJO), await beto.give('piloto', '27')]
    await put(beto, 'padaria', 1, one)
    await expect(put(beto, 'padaria', 2, two)).rejects.toThrow('piloto-repetido')
    await expect(put(beto, 'padaria', 5, two)).rejects.toThrow('posto-invalido')
    await expect(put(beto, 'padaria', 2, await beto.give('peca', 'farol:cabeca'))).rejects.toThrow('posto-invalido')
    await expect(beto.call('fuse', { p_items: [one, two] })).rejects.toThrow('item-em-uso')
    await expect(beto.call('create_auction', { p_item: one, p_price: 10, p_hours: 4 })).rejects.toThrow('item-em-uso')
    await put(beto, 'padaria', 1, other)
    expect((await beto.state()).items.find(({ id }) => id === one)?.busy).toBeNull()
  })
})

describe('sucataria', () => {
  it('mostra 4 ofertas iguais o ciclo todo, vende cada uma uma vez e troca no próximo', async () => {
    const duda = await game.player('PDuda')
    await duda.setCoins(1_000_000)
    const first = await duda.call<Bazaar>('get_bazaar')
    expect(first.offers.map(({ slot }) => slot)).toEqual([1, 2, 3, 4])
    expect(first.offers.every(({ price, sold }) => price > 0 && !sold)).toBe(true)
    expect(await duda.call<Bazaar>('get_bazaar')).toEqual(first)
    const before = (await duda.state()).player.coins
    const { items } = await duda.call<Drawn>('buy_bazaar', { p_cycle: first.cycle, p_slot: 1 })
    expect(items[0]).toMatchObject({ ref: first.offers[0]?.item.ref, bound: false })
    expect((await duda.state()).player.coins).toBe(before - (first.offers[0]?.price ?? 0))
    await expect(duda.call('buy_bazaar', { p_cycle: first.cycle, p_slot: 1 })).rejects.toThrow('sucata-vendida')
    await expect(duda.call('buy_bazaar', { p_cycle: first.cycle, p_slot: 9 })).rejects.toThrow('sucata-trocou')
    await game.advance(4)
    await expect(duda.call('buy_bazaar', { p_cycle: first.cycle, p_slot: 2 })).rejects.toThrow('sucata-trocou')
    const next = await duda.call<Bazaar>('get_bazaar')
    expect(next.cycle).toBe(first.cycle + 1)
    expect(next.offers.some(({ sold }) => sold)).toBe(false)
  })

  it('sem moedas a oferta continua lá, e muitos ciclos só geram ofertas válidas', async () => {
    const eva = await game.player('PEva')
    await eva.setCoins(0)
    const { cycle } = await eva.call<Bazaar>('get_bazaar')
    await expect(eva.call('buy_bazaar', { p_cycle: cycle, p_slot: 1 })).rejects.toThrow('sem-moedas')
    expect((await eva.call<Bazaar>('get_bazaar')).offers[0]?.sold).toBe(false)
    const { rows } = await game.db.pg.query<{ good: number; kinds: number }>(
      `select count(*)::integer as good, count(distinct kind)::integer as kinds from generate_series(1, 200) cycle, game.bazaar_offers($1, cycle) where price > 0 and ref is not null`,
      [eva.id],
    )
    expect(rows[0]).toEqual({ good: 800, kinds: 3 })
  })
})
