import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { openDb, type ItemRow, type Player } from './helpers'

interface Auction {
  id: string
  seller: string
  mine: boolean
  leading: boolean
  price: number | null
  startPrice: number
  endsAt: number
  item: Pick<ItemRow, 'kind' | 'ref' | 'level'>
}
interface Offer {
  id: string
  mine: boolean
  other: string
  give: ItemRow[]
  get: ItemRow[]
  status: string
  valid: boolean
}

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const coins = async (player: Player) => (await player.state()).player.coins
const owns = async (player: Player, id: string) => (await player.state()).items.some((item) => item.id === id)
const auctionOf = async (player: Player, seller: string) => {
  const { auctions } = await player.call<{ auctions: Auction[] }>('get_market')
  const auction = auctions.find((entry) => entry.seller === seller)
  if (!auction) throw new Error('leilão não apareceu')
  return auction
}

describe('leilões', () => {
  it('guarda as moedas do lance, devolve a quem foi coberto e entrega no fim', async () => {
    const [ana, beto, caio] = [await game.player('LAna'), await game.player('LBeto'), await game.player('LCaio')]
    const item = await ana.give('piloto', '127691')
    await ana.call('create_auction', { p_item: item, p_price: 100, p_hours: 4 })
    const { id } = await auctionOf(beto, 'LAna')
    await expect(ana.call('place_bid', { p_auction: id, p_amount: 100 })).rejects.toThrow('leilao-proprio')
    await expect(beto.call('place_bid', { p_auction: id, p_amount: 99 })).rejects.toThrow('lance-baixo')
    await beto.call('place_bid', { p_auction: id, p_amount: 100 })
    expect(await coins(beto)).toBe(RULES.startCoins - 100)
    await expect(caio.call('place_bid', { p_auction: id, p_amount: 104 })).rejects.toThrow('lance-baixo')
    await expect(caio.call('place_bid', { p_auction: id, p_amount: RULES.startCoins + 1 })).rejects.toThrow('sem-moedas')
    await caio.call('place_bid', { p_auction: id, p_amount: 201 })
    expect(await coins(beto)).toBe(RULES.startCoins)
    // Aumentar o próprio lance cobra só a diferença.
    await caio.call('place_bid', { p_auction: id, p_amount: 300 })
    expect(await coins(caio)).toBe(RULES.startCoins - 300)
    await expect(ana.call('cancel_auction', { p_auction: id })).rejects.toThrow('leilao-com-lance')
    await game.advance(4.1)
    await expect(beto.call('place_bid', { p_auction: id, p_amount: 350 })).rejects.toThrow('leilao-encerrado')
    expect(await owns(caio, item)).toBe(true)
    expect(await owns(ana, item)).toBe(false)
    expect(await coins(ana)).toBe(RULES.startCoins + 300 - 15)
    expect((await caio.state()).items.find((entry) => entry.id === item)?.busy).toBeNull()
  })

  it('lance no fim estica o prazo', async () => {
    const [duda, eva] = [await game.player('LDuda'), await game.player('LEva')]
    await duda.call('create_auction', { p_item: await duda.give('peca', 'farol:cabeca'), p_price: 10, p_hours: 4 })
    await game.advance(4 - 0.5 / 60)
    const before = await auctionOf(eva, 'LDuda')
    await eva.call('place_bid', { p_auction: before.id, p_amount: 10 })
    expect((await auctionOf(eva, 'LDuda')).endsAt - before.endsAt).toBeGreaterThan(60)
  })

  it('sem lances o item volta; cancelado também', async () => {
    const fabio = await game.player('LFabio')
    const [a, b] = [await fabio.give('peca', 'farol:cabeca'), await fabio.give('peca', 'farol:pernas')]
    await fabio.call('create_auction', { p_item: a, p_price: 10, p_hours: 4 })
    await expect(fabio.call('fuse', { p_items: [a, b] })).rejects.toThrow('item-em-uso')
    await expect(fabio.call('create_auction', { p_item: a, p_price: 10, p_hours: 4 })).rejects.toThrow('item-em-uso')
    await game.advance(5)
    expect((await fabio.state()).items.find((item) => item.id === a)?.busy).toBeNull()
    await fabio.call('create_auction', { p_item: b, p_price: 10, p_hours: 12 })
    await fabio.call('cancel_auction', { p_auction: (await auctionOf(fabio, 'LFabio')).id })
    expect((await fabio.state()).items.find((item) => item.id === b)?.busy).toBeNull()
  })

  it('recusa item preso, em uso, alheio, preço ou prazo inválido e mais de 5 abertos', async () => {
    const [gil, hugo] = [await game.player('LGil'), await game.player('LHugo')]
    const state = await gil.state()
    const free = state.items.find((item) => !item.busy)?.id
    const sell = (id: unknown, price = 10, hours = 4) => gil.call('create_auction', { p_item: id, p_price: price, p_hours: hours })
    await expect(sell(free)).rejects.toThrow('item-preso')
    await expect(sell(state.robot.slots.cabeca.pilot)).rejects.toThrow('item-em-uso')
    await expect(sell(await hugo.give('piloto', '40'))).rejects.toThrow('itens-indisponiveis')
    const item = await gil.give('piloto', '40')
    await expect(sell(item, 9)).rejects.toThrow('preco-invalido')
    await expect(sell(item, -5)).rejects.toThrow('preco-invalido')
    await expect(sell(item, 10, 5)).rejects.toThrow('prazo-invalido')
    for (let i = 0; i < RULES.maxOpenAuctions; i++) await sell(await gil.give('piloto', '40'))
    await expect(sell(item)).rejects.toThrow('limite-de-leiloes')
  })
})

describe('trocas', () => {
  it('troca os itens dos dois lados quando o outro aceita', async () => {
    const [ana, beto] = [await game.player('TAna'), await game.player('TBeto')]
    const [mine, yours] = [await ana.give('piloto', '40'), await beto.give('peca', 'farol:cabeca', 2)]
    await ana.call('create_offer', { p_player: 'tbeto', p_give: [mine], p_want: [yours] })
    expect((await beto.state()).offersWaiting).toBe(1)
    const [offer] = await beto.call<Offer[]>('get_offers')
    expect(offer).toMatchObject({ mine: false, other: 'TAna', status: 'aberta', valid: true })
    expect(offer?.give.map((item) => item.id)).toEqual([yours])
    expect(offer?.get.map((item) => item.id)).toEqual([mine])
    await expect(ana.call('answer_offer', { p_offer: offer?.id, p_accept: true })).rejects.toThrow('oferta-encerrada')
    await beto.call('answer_offer', { p_offer: offer?.id, p_accept: true })
    expect(await owns(ana, yours)).toBe(true)
    expect(await owns(beto, mine)).toBe(true)
    await expect(beto.call('answer_offer', { p_offer: offer?.id, p_accept: true })).rejects.toThrow('oferta-encerrada')
  })

  it('não conclui se um item mudou de situação depois do pedido', async () => {
    const [caio, duda] = [await game.player('TCaio'), await game.player('TDuda')]
    const [mine, yours] = [await caio.give('piloto', '40'), await duda.give('piloto', '62')]
    await caio.call('create_offer', { p_player: 'TDuda', p_give: [mine], p_want: [yours] })
    await caio.call('create_auction', { p_item: mine, p_price: 10, p_hours: 4 })
    const [offer] = await duda.call<Offer[]>('get_offers')
    expect(offer?.valid).toBe(false)
    await expect(duda.call('answer_offer', { p_offer: offer?.id, p_accept: true })).rejects.toThrow('item-em-uso')
    expect(await owns(duda, yours)).toBe(true)
    await duda.call('answer_offer', { p_offer: offer?.id, p_accept: false })
    expect((await duda.call<Offer[]>('get_offers'))[0]?.status).toBe('recusada')
  })

  it('recusa item preso, alheio, em uso, troca consigo e cancelamento por outra pessoa', async () => {
    const [eva, fabio] = [await game.player('TEva'), await game.player('TFabio')]
    const [mine, yours] = [await eva.give('piloto', '40'), await fabio.give('piloto', '62')]
    const offer = (give: unknown[], want: unknown[], to = 'TFabio') => eva.call('create_offer', { p_player: to, p_give: give, p_want: want })
    const state = await fabio.state()
    await expect(offer([mine], [state.items.find((item) => item.bound && !item.busy)?.id])).rejects.toThrow('item-preso')
    await expect(offer([mine], [state.robot.slots.tronco.part])).rejects.toThrow('item-em-uso')
    await expect(offer([yours], [mine])).rejects.toThrow('itens-indisponiveis')
    await expect(offer([mine], [])).rejects.toThrow('itens-invalidos')
    await expect(offer([mine], [mine], 'TEva')).rejects.toThrow('troca-propria')
    await expect(offer([mine], [yours], 'Ninguem')).rejects.toThrow('sem-jogador')
    await offer([mine], [yours])
    const [created] = await eva.call<Offer[]>('get_offers')
    await expect(fabio.call('cancel_offer', { p_offer: created?.id })).rejects.toThrow('oferta-encerrada')
    await eva.call('cancel_offer', { p_offer: created?.id })
    await expect(fabio.call('answer_offer', { p_offer: created?.id, p_accept: true })).rejects.toThrow('oferta-encerrada')
  })

  it('a vitrine de outro jogador esconde o que é preso ou está em uso', async () => {
    const [gil, hugo] = [await game.player('TGil'), await game.player('THugo')]
    const free = await hugo.give('piloto', '40')
    const view = await gil.call<{ name: string; items: ItemRow[]; robot: unknown }>('view_player', { p_name: ' thugo ' })
    expect(view.name).toBe('THugo')
    expect(view.items.map((item) => item.id)).toEqual([free])
    expect(view.robot).not.toBeNull()
  })
})
