import { beforeAll, describe, expect, it } from 'vitest'
import { partIncome, pilotIncome, RULES } from '@/data/economy'
import { PILOT_BY_ID } from '@/data/pilots'
import { parsePartRef } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { totalBonus } from '@/state/bonus'
import { openDb, robotSlots, type ItemRow, type State } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

/** Só a melhor cópia de cada carta rende. */
function incomeOf(items: readonly ItemRow[]): number {
  const best = new Map<string, number>()
  for (const { kind, ref, level } of items) {
    const pilot = PILOT_BY_ID.get(Number(ref))
    const coins = pilot && kind === 'piloto' ? pilotIncome(pilot.rarity, level) : partIncome(level)
    best.set(`${kind}:${ref}`, Math.max(best.get(`${kind}:${ref}`) ?? 0, coins))
  }
  return [...best.values()].reduce((sum, coins) => sum + coins, 0)
}

describe('começo do jogo', () => {
  it('entrega 8 pilotos, 5 peças, moedas e um robô montado', async () => {
    const ana = await game.player('Ana')
    const state = await ana.state()
    const pilots = state.items.filter((item) => item.kind === 'piloto').map((item) => PILOT_BY_ID.get(Number(item.ref)))
    expect(pilots.filter((pilot) => pilot?.rarity === 'comum')).toHaveLength(6)
    expect(pilots.filter((pilot) => pilot?.rarity === 'raro')).toHaveLength(2)
    expect(new Set(pilots).size).toBe(8)
    expect(state.items.filter((item) => item.kind === 'peca').map((item) => parsePartRef(item.ref)?.slot).sort()).toEqual([...SLOT_IDS].sort())
    expect(state.items.every((item) => item.bound && item.level === 1)).toBe(true)
    expect(Object.keys(state.robot.slots).sort()).toEqual([...SLOT_IDS].sort())
    expect(state.player).toMatchObject({ name: 'Ana', coins: RULES.startCoins, pending: 0, trophies: RULES.startTrophies, income: incomeOf(state.items) })
  })

  it('recusa nome repetido, nome inválido e segunda conta', async () => {
    const beto = await game.player('Beto')
    await expect(beto.call('start_game', { p_name: 'Outro' })).rejects.toThrow('ja-comecou')
    await expect(game.player('bETO')).rejects.toThrow('nome-usado')
    for (const name of ['ab', 'nome com espaço', 'a'.repeat(17), "x'; drop"]) {
      await expect(game.player(name)).rejects.toThrow('nome-invalido')
    }
  })
})

describe('ciclo de 4 horas', () => {
  it('rende a soma da coleção, guarda no máximo 6 ciclos e paga uma vez só', async () => {
    const caio = await game.player('Caio')
    const { income } = (await caio.state()).player
    await expect(caio.call('claim_cycle')).rejects.toThrow('nada-a-receber')
    await game.advance(4)
    expect((await caio.state()).player.pending).toBe(income)
    await game.advance(4 * 20)
    expect((await caio.state()).player.pending).toBe(income * (1 + RULES.maxCycles))
    expect(await caio.call('claim_cycle')).toEqual({ coins: income * 7 })
    expect((await caio.state()).player).toMatchObject({ coins: RULES.startCoins + income * 7, pending: 0 })
    await expect(caio.call('claim_cycle')).rejects.toThrow('nada-a-receber')
  })

  it('item novo só rende a partir do ciclo seguinte', async () => {
    const duda = await game.player('Duda')
    const before = (await duda.state()).player.income
    await game.advance(4)
    await duda.call('open_box', { p_set: null })
    const { player } = await duda.state()
    expect(player.pending).toBe(before)
    expect(player.income).toBe(incomeOf((await duda.state()).items) + totalBonus((await duda.state()).items))
  })
})

describe('lojas', () => {
  it('universo entrega de 2 a 5 personagens só daquele anime e cobra o preço', async () => {
    const eva = await game.player('Eva')
    await eva.setCoins(RULES.universePrice * 40)
    const counts = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const { items } = await eva.call<{ items: ItemRow[] }>('open_universe', { p_anime: 20 })
      counts.add(items.length)
      expect(items.every((item) => PILOT_BY_ID.get(Number(item.ref))?.animeId === 20 && !item.bound)).toBe(true)
    }
    expect(Math.min(...counts)).toBe(2)
    expect(Math.max(...counts)).toBeLessThanOrEqual(5)
    expect(counts.size).toBeGreaterThan(1)
    expect((await eva.state()).player.coins).toBe(0)
    await expect(eva.call('open_universe', { p_anime: 20 })).rejects.toThrow('sem-moedas')
    await expect(eva.call('open_universe', { p_anime: 999 })).rejects.toThrow('universo-invalido')
  })

  it('caixa entrega 3 peças diferentes, e a do set só peças dele', async () => {
    const fabio = await game.player('Fabio')
    await fabio.setCoins(RULES.mixedBoxPrice + RULES.setBoxPrice)
    const mixed = await fabio.call<{ items: ItemRow[] }>('open_box', { p_set: null })
    expect(new Set(mixed.items.map((item) => item.ref)).size).toBe(3)
    const ofSet = await fabio.call<{ items: ItemRow[] }>('open_box', { p_set: 'farol' })
    expect(new Set(ofSet.items.map((item) => item.ref)).size).toBe(3)
    expect(ofSet.items.every((item) => item.ref.startsWith('farol:'))).toBe(true)
    expect((await fabio.state()).player.coins).toBe(0)
    await expect(fabio.call('open_box', { p_set: 'nada' })).rejects.toThrow('set-invalido')
  })
})

describe('fusão', () => {
  it('2 iguais viram o mesmo item no nível seguinte', async () => {
    const gil = await game.player('Gil')
    const pair = [await gil.give('piloto', '127691'), await gil.give('piloto', '127691')]
    const { items } = await gil.call<{ items: ItemRow[] }>('fuse', { p_items: pair })
    expect(items).toMatchObject([{ kind: 'piloto', ref: '127691', level: 2, bound: false }])
    expect((await gil.state()).items.some((item) => pair.includes(item.id))).toBe(false)
  })

  it('3 diferentes viram um aleatório do nível seguinte, preso se algum era', async () => {
    const hugo = await game.player('Hugo')
    const trio = [await hugo.give('peca', 'farol:cabeca', 2), await hugo.give('peca', 'farol:pernas', 2), await hugo.give('peca', 'curinga:tronco', 2, true)]
    const { items } = await hugo.call<{ items: ItemRow[] }>('fuse', { p_items: trio })
    expect(items).toMatchObject([{ kind: 'peca', level: 3, bound: true }])
  })

  it('recusa combinação errada, item alheio, em uso e no nível máximo', async () => {
    const iara = await game.player('Iara')
    const joao = await game.player('Joao')
    const a = await iara.give('piloto', '40')
    const b = await iara.give('piloto', '62')
    const a2 = await iara.give('piloto', '40', 2)
    const part = await iara.give('peca', 'farol:cabeca')
    const fuse = (...ids: string[]) => iara.call('fuse', { p_items: ids })
    await expect(fuse(a, b)).rejects.toThrow('fusao-invalida')
    await expect(fuse(a, a2)).rejects.toThrow('fusao-invalida')
    await expect(fuse(a, b, part)).rejects.toThrow('fusao-invalida')
    await expect(fuse(a, a)).rejects.toThrow('itens-invalidos')
    await expect(fuse()).rejects.toThrow('itens-invalidos')
    await expect(fuse(a, await joao.give('piloto', '40'))).rejects.toThrow('itens-indisponiveis')
    await expect(fuse(await iara.give('piloto', '40', 5), await iara.give('piloto', '40', 5))).rejects.toThrow('nivel-maximo')
    const state = await iara.state()
    const used = state.items.find((item) => item.id === state.robot.slots.cabeca.pilot)
    await expect(fuse(used?.id ?? '', await iara.give('piloto', used?.ref ?? ''))).rejects.toThrow('item-em-uso')
  })
})

describe('montagem do robô', () => {
  const save = (player: Awaited<ReturnType<typeof game.player>>, slots: unknown, name = 'Zé Lata') =>
    player.call('save_robot', { p_name: name, p_slots: JSON.stringify(slots) })

  it('salva pilotos e peças do jogador', async () => {
    const kaua = await game.player('Kaua')
    const slots = robotSlots(await kaua.state())
    slots.cabeca = { pilot: await kaua.give('piloto', '127691'), part: await kaua.give('peca', 'farol:cabeca', 2) }
    await save(kaua, slots)
    const state = await kaua.state()
    expect(state.robot).toEqual({ name: 'Zé Lata', slots })
    expect(state.items.find((item) => item.id === slots.cabeca.part)?.busy).toBe('robo')
  })

  it('recusa peça no lugar errado, item alheio, piloto repetido, energia demais e deixa o robô como estava', async () => {
    const lia = await game.player('Lia')
    const maria = await game.player('Maria')
    const before = await lia.state()
    const slots = robotSlots(before)
    const change = async (slot: 'cabeca' | 'bracoDireito', value: Partial<State['robot']['slots']['cabeca']>) => ({ ...slots, [slot]: { ...slots[slot], ...value } })
    await expect(save(lia, await change('cabeca', { part: await lia.give('peca', 'farol:pernas') }))).rejects.toThrow('robo-incompleto')
    await expect(save(lia, await change('cabeca', { pilot: await maria.give('piloto', '40') }))).rejects.toThrow('robo-incompleto')
    await expect(save(lia, await change('cabeca', { pilot: 'x' }))).rejects.toThrow('robo-incompleto')
    await expect(save(lia, { cabeca: slots.cabeca })).rejects.toThrow('robo-incompleto')
    await expect(save(lia, { ...slots, rabo: slots.cabeca })).rejects.toThrow('robo-incompleto')
    const sameAsArm = before.items.find((item) => item.id === slots.bracoDireito.pilot)?.ref ?? ''
    await expect(save(lia, await change('cabeca', { pilot: await lia.give('piloto', sameAsArm) }))).rejects.toThrow('piloto-repetido')
    const legends = { ...slots }
    for (const [slot, ref] of [['cabeca', '127691'], ['bracoDireito', '40'], ['pernas', '27']] as const) {
      legends[slot] = { ...slots[slot], pilot: await lia.give('piloto', ref) }
    }
    await expect(save(lia, legends)).rejects.toThrow('energia-excedida')
    await expect(save(lia, slots, '<b>oi</b>')).rejects.toThrow('nome-invalido')
    expect((await lia.state()).robot).toEqual(before.robot)
  })
})
