import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { PILOT_BY_ID } from '@/data/pilots'
import { isExtra, openDb, type ItemRow, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

type Pick = { kind: string; pack: string }
type Opened = { packs: (Pick & { items: ItemRow[] })[] }
const buy = (player: Player, kind: string, pack: string, count: number) => player.call('buy_packs', { p_kind: kind, p_pack: pack, p_count: count })
const open = (player: Player, ...picks: Pick[]) => player.call<Opened>('open_packs', { p_packs: picks })

describe('comprar e guardar', () => {
  it('comprar cobra tudo, guarda e não entrega carta', async () => {
    const ana = await game.player('EstAna')
    await ana.setCoins(RULES.powerPackPrice * 7 + 10)
    const before = (await ana.state()).items.length
    await buy(ana, 'piloto', 'magia', 3)
    await buy(ana, 'piloto', 'magia', 4)
    const { player, items, packs } = await ana.state()
    expect(player.coins).toBe(10)
    expect(items).toHaveLength(before)
    expect(packs).toEqual([{ kind: 'piloto', pack: 'magia', count: 7 }])
  })

  it('sem moedas para todos, não compra nenhum', async () => {
    const beto = await game.player('EstBeto')
    await beto.setCoins(RULES.partPackPrice * 3 - 1)
    await expect(buy(beto, 'peca', 'geral', 3)).rejects.toThrow('sem-moedas')
    expect(await beto.state()).toMatchObject({ packs: [], player: { coins: RULES.partPackPrice * 3 - 1 } })
  })

  it('recusa quantidade e pacote que não existem', async () => {
    const caio = await game.player('EstCaio')
    await caio.setCoins(1_000_000)
    for (const count of [0, -1, RULES.maxPacksPerBuy + 1, null]) {
      await expect(caio.call('buy_packs', { p_kind: 'piloto', p_pack: 'geral', p_count: count })).rejects.toThrow('quantidade-invalida')
    }
    for (const [kind, pack] of [['peca', 'magia'], ['piloto', 'defesa'], ['coringa', 'geral'], ['caixa', 'geral']] as const) {
      await expect(buy(caio, kind, pack, 1)).rejects.toThrow('pacote-invalido')
    }
    expect((await caio.state()).player.coins).toBe(1_000_000)
  })
})

describe('abrir de 1 a 5', () => {
  it('abre cinco misturados, na ordem pedida, cada um com as cartas dele', async () => {
    const duda = await game.player('EstDuda')
    await duda.setCoins(1_000_000)
    await buy(duda, 'piloto', 'ataque', 2)
    await buy(duda, 'piloto', 'geral', 1)
    await buy(duda, 'peca', 'geral', 3)
    const before = (await duda.state()).items.length
    const picks = [
      { kind: 'peca', pack: 'geral' },
      { kind: 'piloto', pack: 'ataque' },
      { kind: 'peca', pack: 'geral' },
      { kind: 'piloto', pack: 'geral' },
      { kind: 'piloto', pack: 'ataque' },
    ]
    const { packs } = await open(duda, ...picks)
    expect(packs.map(({ kind, pack }) => ({ kind, pack }))).toEqual(picks)
    for (const { kind, pack, items } of packs) {
      const base = items.filter((item) => !isExtra(item))
      expect(base).toHaveLength(RULES.cardsPerPack)
      expect(base.every((item) => item.kind === kind)).toBe(true)
      if (pack === 'ataque') expect(base.every(({ ref }) => PILOT_BY_ID.get(Number(ref))?.classId === 'ataque')).toBe(true)
    }
    const after = await duda.state()
    expect(after.items).toHaveLength(before + packs.reduce((sum, { items }) => sum + items.length, 0))
    expect(after.packs).toEqual([{ kind: 'peca', pack: 'geral', count: 1 }])
  })

  it('se faltar um, não abre nenhum', async () => {
    const enzo = await game.player('EstEnzo')
    await enzo.setCoins(1_000_000)
    await buy(enzo, 'piloto', 'geral', 1)
    const before = await enzo.state()
    const pick = { kind: 'piloto', pack: 'geral' }
    await expect(open(enzo, pick, pick)).rejects.toThrow('sem-pacote')
    const after = await enzo.state()
    expect([after.packs, after.items]).toEqual([before.packs, before.items])
  })

  it('recusa lista vazia, longa demais ou quebrada', async () => {
    const fabi = await game.player('EstFabi')
    const pick = { kind: 'piloto', pack: 'geral' }
    await expect(open(fabi)).rejects.toThrow('quantidade-invalida')
    await expect(open(fabi, ...Array.from({ length: RULES.packsPerOpening + 1 }, () => pick))).rejects.toThrow('quantidade-invalida')
    for (const p_packs of [null, {}]) await expect(fabi.call('open_packs', { p_packs })).rejects.toThrow('quantidade-invalida')
    for (const p_packs of [[null], ['geral'], [{}]]) await expect(fabi.call('open_packs', { p_packs })).rejects.toThrow('sem-pacote')
  })

  it('ninguém abre o pacote de outro jogador', async () => {
    const [gabi, hugo] = [await game.player('EstGabi'), await game.player('EstHugo')]
    await gabi.setCoins(RULES.pilotPackPrice)
    await buy(gabi, 'piloto', 'geral', 1)
    await expect(open(hugo, { kind: 'piloto', pack: 'geral' })).rejects.toThrow('sem-pacote')
    expect((await gabi.state()).packs).toHaveLength(1)
  })
})
