import { beforeAll, expect, it } from 'vitest'
import type { Offer, Pulse } from '@/net/types'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const pulse = (player: Player) => player.call<Pulse>('get_pulse')

it('mudam na hora: mandar, contrapor, aceitar e cancelar uma troca', async () => {
  const [ana, beto] = [await game.player('PAna'), await game.player('PBeto')]
  const [mine, theirs] = [await ana.give('peca', 'farol:cabeca'), await beto.give('peca', 'farol:tronco')]
  const seen: string[] = []
  const check = async (player: Player, expected: Partial<Pulse>) => {
    const now = await pulse(player)
    expect(now).toMatchObject(expected)
    seen.push(now.trades)
  }
  await check(ana, { received: 0, sent: 0, notices: 0 })

  await ana.call('create_offer', { p_player: 'PBeto', p_give: [mine], p_want: [theirs] })
  await check(ana, { received: 0, sent: 1, notices: 0 })
  expect(await pulse(beto)).toMatchObject({ received: 1, sent: 0, notices: 1 })

  const [offer] = await beto.call<Offer[]>('get_offers')
  await beto.call('counter_offer', { p_offer: offer?.id, p_give: [theirs], p_want: [mine] })
  await check(ana, { received: 1, sent: 0, notices: 1 })

  const counter = (await ana.call<Offer[]>('get_offers')).find(({ status }) => status === 'aberta')
  await ana.call('answer_offer', { p_offer: counter?.id, p_accept: true })
  await check(ana, { received: 0, sent: 0 })
  expect(await pulse(beto)).toMatchObject({ received: 0, sent: 0, notices: 2 })

  await ana.call('create_offer', { p_player: 'PBeto', p_give: [theirs], p_want: [mine] })
  const before = await pulse(beto)
  const [again] = await ana.call<Offer[]>('get_offers')
  await ana.call('cancel_offer', { p_offer: again?.id })
  expect((await pulse(beto)).trades).not.toBe(before.trades)
  expect(new Set(seen).size).toBe(seen.length)
})

it('proposta vencida sai da conta sozinha', async () => {
  const [ana, beto] = [await game.player('VAna'), await game.player('VBeto')]
  await ana.call('create_offer', { p_player: 'VBeto', p_give: [await ana.give('peca', 'farol:cabeca')], p_want: [await beto.give('peca', 'farol:tronco')] })
  expect((await pulse(beto)).received).toBe(1)
  await game.advance(24 * 30)
  expect((await pulse(beto)).received).toBe(0)
})
