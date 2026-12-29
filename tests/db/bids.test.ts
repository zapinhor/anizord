import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import type { Bidding, FeedEntry, Ledger, Market, Notice } from '@/net/types'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const coins = async (player: Player) => (await player.state()).player.coins
const noticesOf = async (player: Player) => (await player.call<Notice[]>('get_notices')).map(({ kind }) => kind)
const auctionOf = async (player: Player, seller: string) => {
  const auction = (await player.call<Market>('get_market')).auctions.find((entry) => entry.seller === seller)
  if (!auction) throw new Error('leilão não apareceu')
  return auction
}
const table = async (prefix: string) => {
  const [seller, ana, beto] = [await game.player(`${prefix}Vende`), await game.player(`${prefix}Ana`), await game.player(`${prefix}Beto`)]
  await ana.setCoins(5000)
  await beto.setCoins(5000)
  await seller.call('create_auction', { p_item: await seller.give('peca', 'farol:cabeca'), p_price: 100, p_hours: 4 })
  const { id } = await auctionOf(ana, `${prefix}Vende`)
  return { seller, ana, beto, id }
}

describe('lance automático', () => {
  it('cobre sozinho pelo menor valor e só cobra de quem fica na frente', async () => {
    const { ana, beto, id } = await table('A')
    expect(await ana.call<Bidding>('set_auto_bid', { p_auction: id, p_max: 500 })).toEqual({ leading: true, price: 100 })
    expect(await coins(ana)).toBe(4900)
    // Beto dá 200, o automático da Ana responde com o mínimo: 210.
    expect(await beto.call<Bidding>('place_bid', { p_auction: id, p_amount: 200 })).toEqual({ leading: false, price: 210 })
    expect([await coins(ana), await coins(beto)]).toEqual([4790, 5000])
    const seen = await auctionOf(ana, 'AVende')
    expect(seen).toMatchObject({ leading: true, auto: 500, joined: true, bidCount: 3 })
    expect(seen.bids.map(({ name, amount, auto }) => [name, amount, auto])).toEqual([['AAna', 210, true], ['ABeto', 200, false], ['AAna', 100, true]])
  })

  it('dois automáticos disputam até o teto menor acabar', async () => {
    const { ana, beto, id } = await table('B')
    await ana.call('set_auto_bid', { p_auction: id, p_max: 300 })
    const result = await beto.call<Bidding>('set_auto_bid', { p_auction: id, p_max: 1000 })
    expect(result.leading).toBe(true)
    expect(result.price).toBeGreaterThan(280)
    expect(result.price).toBeLessThanOrEqual(320)
    expect(await coins(ana)).toBe(5000)
    expect(await coins(beto)).toBe(5000 - result.price)
    expect(await noticesOf(ana)).toContain('superado')
  })

  it('para quando faltam moedas, mesmo com teto alto, e pode ser desligado', async () => {
    const { ana, beto, id } = await table('C')
    await ana.setCoins(150)
    await ana.call('set_auto_bid', { p_auction: id, p_max: 100_000 })
    expect((await beto.call<Bidding>('place_bid', { p_auction: id, p_amount: 149 })).leading).toBe(true)
    await ana.call('set_auto_bid', { p_auction: id, p_max: null })
    expect((await auctionOf(ana, 'CVende')).auto).toBeNull()
    await expect(ana.call('set_auto_bid', { p_auction: id, p_max: 120 })).rejects.toThrow('lance-baixo')
    await expect(ana.call('set_auto_bid', { p_auction: id, p_max: 160 })).rejects.toThrow('sem-moedas')
  })

  it('o dono não disputa o próprio leilão e o extrato fecha com a taxa', async () => {
    const { seller, ana, id } = await table('D')
    await expect(seller.call('set_auto_bid', { p_auction: id, p_max: 500 })).rejects.toThrow('leilao-proprio')
    await ana.call('place_bid', { p_auction: id, p_amount: 1000 })
    await game.advance(4.1)
    const sold = await seller.call<Ledger>('get_ledger')
    const fee = (1000 * RULES.auctionFeePercent) / 100
    expect(sold).toMatchObject({ sold: 1, earned: 1000 - fee, fees: fee, bought: 0, spent: 0 })
    expect(sold.entries[0]).toMatchObject({ sold: true, other: 'DAna', price: 1000, fee })
    expect(await ana.call<Ledger>('get_ledger')).toMatchObject({ bought: 1, spent: 1000, sold: 0 })
    expect(await noticesOf(seller)).toEqual(expect.arrayContaining(['lance', 'vendeu']))
    expect(await noticesOf(ana)).toContain('venceu')
  })
})

describe('avisos e mural', () => {
  it('conta os não lidos e marca só até o que a tela mostrou', async () => {
    const { ana, beto, id } = await table('E')
    await ana.call('place_bid', { p_auction: id, p_amount: 100 })
    await beto.call('place_bid', { p_auction: id, p_amount: 200 })
    const before = await ana.state()
    expect(before.notices).toBeGreaterThan(0)
    const [first] = await ana.call<Notice[]>('get_notices')
    await ana.call('read_notices', { p_until: first?.id })
    expect((await ana.state()).notices).toBe(0)
  })

  it('a abertura aparece com os pacotes e até 5 cartas, sem o id delas', async () => {
    const player = await game.player('MuralAna')
    await player.setCoins(5000)
    await player.call('buy_packs', { p_kind: 'piloto', p_pack: 'geral', p_count: 2 })
    await player.call('open_packs', { p_packs: [{ kind: 'piloto', pack: 'geral' }, { kind: 'piloto', pack: 'geral' }] })
    const entry = (await player.call<FeedEntry[]>('get_feed')).find(({ kind, player: name }) => kind === 'pacote' && name === 'MuralAna')
    expect(entry?.data.packs).toHaveLength(2)
    const items = entry?.data.items as Record<string, unknown>[]
    expect(items).toHaveLength(5)
    expect(items.every((item) => !('id' in item))).toBe(true)
  })
})

describe('figurinhas nas trocas', () => {
  it('vão com a proposta e com a resposta; as desconhecidas são ignoradas', async () => {
    const [ana, beto] = [await game.player('FigAna'), await game.player('FigBeto')]
    const send = async (sticker: string) => {
      await ana.call('create_offer', { p_player: 'FigBeto', p_give: [await ana.give('peca', 'farol:cabeca')], p_want: [await beto.give('peca', 'farol:pernas')], p_sticker: sticker })
      return (await beto.call<{ id: string; sticker: string | null }[]>('get_offers'))[0]
    }
    expect((await send('inventada'))?.sticker).toBeNull()
    const offer = await send('bora')
    expect(offer?.sticker).toBe('bora')
    await beto.call('answer_offer', { p_offer: offer?.id, p_accept: true, p_sticker: 'fechado' })
    expect((await ana.call<{ reply: string | null }[]>('get_offers'))[0]?.reply).toBe('fechado')
    expect(await noticesOf(ana)).toContain('aceita')
  })
})
