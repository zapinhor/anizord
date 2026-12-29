import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { POSTS } from '@/data/posts'
import type { Bazaar, Drawn } from '@/net/types'
import { incomeOf } from '@/state/items'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const GOJO = '127691' // Lendário, Magia
const postOf = async (player: Player, id: string) => (await player.state()).posts.find(({ post }) => post === id)

describe('postos', () => {
  it('rende por ciclo, com metade a mais no poder certo, e a barra cheia vira pacote', async () => {
    const ana = await game.player('PAna')
    const card = await ana.give('piloto', GOJO, 5)
    const plain = incomeOf({ kind: 'piloto', ref: GOJO, level: 5 })
    await ana.call('set_post', { p_post: 'antena', p_slot: 2, p_item: card })
    expect((await postOf(ana, 'antena'))?.rate).toBe(plain)
    await ana.call('set_post', { p_post: 'antena', p_slot: 2, p_item: null })
    await ana.call('set_post', { p_post: 'antena', p_slot: 1, p_item: card })
    const rate = Math.ceil(plain * 1.5)
    expect(await postOf(ana, 'antena')).toMatchObject({ rate, points: 0, crew: { 1: card } })
    expect((await ana.state()).items.find(({ id }) => id === card)?.busy).toBe('posto')
    await expect(ana.call('claim_post', { p_post: 'antena' })).rejects.toThrow('nada-a-receber')
    await game.advance(4 * RULES.maxCycles)
    expect((await postOf(ana, 'antena'))?.points).toBe(rate * RULES.maxCycles)
    const goal = POSTS.find(({ id }) => id === 'antena')?.goal ?? 0
    expect(await ana.call('claim_post', { p_post: 'antena' })).toEqual({ count: Math.floor((rate * RULES.maxCycles) / goal) })
    const state = await ana.state()
    expect(state.packs).toContainEqual({ kind: 'piloto', pack: 'geral', count: 1 })
    expect(state.posts.find(({ post }) => post === 'antena')?.points).toBe((rate * RULES.maxCycles) % goal)
  })

  it('não aceita repetido, peça, carta ocupada nem lugar que não existe; a troca libera a anterior', async () => {
    const beto = await game.player('PBeto')
    const [one, two, other] = [await beto.give('piloto', GOJO), await beto.give('piloto', GOJO), await beto.give('piloto', '27')]
    await beto.call('set_post', { p_post: 'padaria', p_slot: 1, p_item: one })
    await expect(beto.call('set_post', { p_post: 'padaria', p_slot: 2, p_item: two })).rejects.toThrow('piloto-repetido')
    await expect(beto.call('set_post', { p_post: 'padaria', p_slot: 5, p_item: two })).rejects.toThrow('posto-invalido')
    await expect(beto.call('set_post', { p_post: 'padaria', p_slot: 2, p_item: await beto.give('peca', 'farol:cabeca') })).rejects.toThrow('posto-invalido')
    await expect(beto.call('fuse', { p_items: [one, two] })).rejects.toThrow('item-em-uso')
    await expect(beto.call('create_auction', { p_item: one, p_price: 10, p_hours: 4 })).rejects.toThrow('item-em-uso')
    await beto.call('set_post', { p_post: 'padaria', p_slot: 1, p_item: other })
    expect((await beto.state()).items.find(({ id }) => id === one)?.busy).toBeNull()
  })

  it('a fundição entrega coringas presos à conta', async () => {
    const caio = await game.player('PCaio')
    await game.db.pg.query(`insert into game.post_progress values ($1, 'fundicao', 1300)`, [caio.id])
    expect(await caio.call('claim_post', { p_post: 'fundicao' })).toEqual({ count: 2 })
    expect((await caio.state()).items.filter(({ kind, bound }) => kind === 'coringa' && bound)).toHaveLength(2)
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
