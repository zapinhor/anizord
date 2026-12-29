import { beforeAll, describe, expect, it } from 'vitest'
import { EXTRA_CARDS, RULES } from '@/data/economy'
import { EDITION_IDS } from '@/data/editions'
import { WHEEL, WHEEL_TOTAL } from '@/data/wheel'
import type { Drawn } from '@/net/types'
import { openDb, type ItemRow } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

describe('roleta', () => {
  it('cobra, entrega o que saiu e respeita as chances anunciadas', async () => {
    const ana = await game.player('RAna')
    await ana.setCoins(10_000_000)
    const spins = 1200
    const seen = new Map<string, number>()
    let expected = 10_000_000
    let cards = 0
    const packs = { piloto: 0, peca: 0, arma: 0 }
    const before = (await ana.state()).items.length
    for (let turn = 0; turn < spins; turn += 1) {
      const { prize: id, items } = await ana.call<Drawn & { prize: string }>('spin_wheel')
      seen.set(id, (seen.get(id) ?? 0) + 1)
      const prize = WHEEL.find((one) => one.id === id)?.prize
      expected -= RULES.wheelPrice
      if (prize?.kind === 'moedas') expected += prize.amount
      if (prize?.kind === 'pacote' && prize.ref.kind !== 'ciclo') packs[prize.ref.kind] += prize.amount
      expect(items).toHaveLength(prize?.kind === 'brilhante' || prize?.kind === 'coringa' || prize?.kind === 'especial' ? 1 : 0)
      if (prize?.kind === 'brilhante') expect(items[0]).toMatchObject({ kind: 'piloto', special: true, bound: false })
      if (prize?.kind === 'especial') expect(EDITION_IDS).toContain(items[0]?.ref)
      cards += items.length
    }
    for (const { id, weight } of WHEEL) expect(Math.abs(((seen.get(id) ?? 0) / spins - weight / WHEEL_TOTAL) * 100)).toBeLessThan(5)
    const state = await ana.state()
    expect(state.player.coins).toBe(expected)
    expect(state.items).toHaveLength(before + cards)
    for (const kind of ['piloto', 'peca'] as const) expect(state.packs.find((stock) => stock.kind === kind)?.count ?? 0).toBe(packs[kind])
  }, 60_000)

  it('sem moedas não gira', async () => {
    const beto = await game.player('RBeto')
    await beto.setCoins(RULES.wheelPrice - 1)
    await expect(beto.call('spin_wheel')).rejects.toThrow('sem-moedas')
    expect((await beto.state()).player.coins).toBe(RULES.wheelPrice - 1)
  })

  it('as chances somam 1.000 e nenhum prêmio se repete', () => {
    expect(WHEEL_TOTAL).toBe(1000)
    expect(new Set(WHEEL.map(({ id }) => id)).size).toBe(WHEEL.length)
  })
})

describe('garantia do coringa de especial', () => {
  it('vem no pacote do limite e recomeça a conta', async () => {
    const caio = await game.player('RCaio')
    await caio.setCoins(1_000_000)
    const molds = (items: ItemRow[]) => items.filter(({ kind, ref }) => kind === 'coringa' && ref !== 'coringa').length
    // Sem sorte nenhuma nas extras, para medir só a garantia.
    await game.db.pg.query('delete from game.extra_count where count > 0')
    await game.db.pg.query('update game.player set pity = $2 where id = $1', [caio.id, RULES.pityPacks - 2])
    expect(molds(await caio.openPack('peca', 'geral'))).toBe(0)
    expect((await caio.state()).player.pity).toBe(RULES.pityPacks - 1)
    expect(molds(await caio.openPack('piloto', 'magia'))).toBe(1)
    expect((await caio.state()).player.pity).toBe(0)
    expect(EXTRA_CARDS.length).toBeGreaterThan(0)
  })
})
