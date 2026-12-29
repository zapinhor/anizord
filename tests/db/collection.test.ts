import { beforeAll, describe, expect, it } from 'vitest'
import { CLASS_IDS } from '@/data/classes'
import { partIncome, pilotIncome, RARITY_WEIGHT, RULES } from '@/data/economy'
import { PART_PACKS } from '@/data/packs'
import { PILOT_BY_ID } from '@/data/pilots'
import { RARITY_IDS, type RarityId } from '@/data/rarities'
import { parsePartRef, SETS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { totalBonus } from '@/state/bonus'
import { isExtra, openDb, robotSlots, type ItemRow, type State } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

/** Só a melhor cópia de cada carta rende. */
function incomeOf(items: readonly ItemRow[]): number {
  const best = new Map<string, number>()
  for (const { kind, ref, level, special } of items) {
    if (kind === 'coringa') continue
    const pilot = PILOT_BY_ID.get(Number(ref))
    const coins = (pilot && kind === 'piloto' ? pilotIncome(pilot.rarity, level) : partIncome(level)) * (special ? RULES.specialIncome : 1)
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
    // Quem chega já tem uma caixa à espera, sem moedas.
    expect(await caio.call('claim_cycle')).toEqual({ coins: 0, boxes: 1 })
    await expect(caio.call('claim_cycle')).rejects.toThrow('nada-a-receber')
    await game.advance(4)
    expect((await caio.state()).player.pending).toBe(income)
    await game.advance(4 * 20)
    expect((await caio.state()).player.pending).toBe(income * RULES.maxCycles)
    expect(await caio.call('claim_cycle')).toEqual({ coins: income * RULES.maxCycles, boxes: RULES.maxCycles })
    const after = await caio.state()
    expect(after.player).toMatchObject({ coins: RULES.startCoins + income * RULES.maxCycles, pending: 0, boxes: 0 })
    expect(after.packs).toEqual([{ kind: 'ciclo', pack: 'geral', count: 1 + RULES.maxCycles }])
    await expect(caio.call('claim_cycle')).rejects.toThrow('nada-a-receber')
  })

  it('item novo só rende a partir do ciclo seguinte', async () => {
    const duda = await game.player('Duda')
    const before = (await duda.state()).player.income
    await game.advance(4)
    await duda.openPack('peca', 'geral')
    const { player } = await duda.state()
    expect(player.pending).toBe(before)
    expect(player.income).toBe(incomeOf((await duda.state()).items) + totalBonus((await duda.state()).items))
  })
})

describe('lojas', () => {
  it('pacote geral mistura animes, traz 5 pilotos ou mais e cobra o preço', async () => {
    const eva = await game.player('Eva')
    await eva.setCoins(RULES.pilotPackPrice * 40)
    const counts = new Set<number>()
    const animes = new Set<number | undefined>()
    for (let i = 0; i < 40; i++) {
      const items = await eva.openPack('piloto', 'geral')
      counts.add(items.length)
      const base = items.filter((item) => !isExtra(item))
      expect(base).toHaveLength(RULES.cardsPerPack)
      for (const item of base) animes.add(PILOT_BY_ID.get(Number(item.ref))?.animeId)
      expect(base.every((item) => item.kind === 'piloto')).toBe(true)
      expect(items.every(({ bound }) => !bound)).toBe(true)
    }
    expect(Math.min(...counts)).toBe(RULES.cardsPerPack)
    expect(Math.max(...counts)).toBeLessThanOrEqual(RULES.cardsPerPack + 2)
    expect(counts.size).toBeGreaterThan(1)
    expect(animes.size).toBeGreaterThan(5)
    expect((await eva.state()).player.coins).toBe(0)
    await expect(eva.openPack('piloto', 'geral')).rejects.toThrow('sem-moedas')
  })

  it('pacote de poder só entrega pilotos daquele poder, em cada um dos poderes', async () => {
    const nina = await game.player('Nina')
    await nina.setCoins(RULES.powerPackPrice * CLASS_IDS.length)
    for (const id of CLASS_IDS) {
      const items = await nina.openPack('piloto', id)
      const pilots = items.filter(({ kind }) => kind === 'piloto')
      expect(pilots.map((item) => PILOT_BY_ID.get(Number(item.ref))?.classId)).toEqual(pilots.map(() => id))
    }
    expect((await nina.state()).player.coins).toBe(0)
    for (const p_pack of ['nada', '', null]) await expect(nina.call('buy_packs', { p_kind: 'piloto', p_pack, p_count: 1 })).rejects.toThrow('pacote-invalido')
  })

  it('a raridade sai na chance anunciada, em qualquer poder', async () => {
    for (const pool of [null, 'ataque', 'resistencia']) {
      const { rows } = await game.db.pg.query<{ rarity: RarityId; share: number }>(
        `select p.rarity, (count(*) * 100.0 / 6000)::float8 as share
         from (select game.draw_pilot(case when n > 0 then $1::text end) as id from generate_series(1, 6000) n) drawn
         join game.pilot p on p.id::text = drawn.id group by 1`,
        [pool],
      )
      for (const id of RARITY_IDS) expect(Math.abs((rows.find((row) => row.rarity === id)?.share ?? 0) - RARITY_WEIGHT[id])).toBeLessThan(3)
    }
  })

  it('caixa traz 5 peças diferentes ou mais, e a de atributo só peças que dão aquele atributo', async () => {
    const expectParts = (items: readonly ItemRow[]) => {
      const base = items.filter((item) => !isExtra(item)).map(({ ref }) => ref)
      expect([base.length, new Set(base).size]).toEqual([RULES.cardsPerPack, RULES.cardsPerPack])
    }
    const fabio = await game.player('Fabio')
    await fabio.setCoins(RULES.partPackPrice + RULES.statPackPrice * 30)
    expectParts(await fabio.openPack('peca', 'geral'))
    for (const pack of PART_PACKS.filter(({ id }) => id !== 'geral')) {
      const sets = new Set<string>()
      for (let i = 0; i < 10; i++) {
        const items = await fabio.openPack('peca', pack.id)
        expectParts(items)
        for (const { ref } of items.filter(({ kind }) => kind === 'peca')) {
          const set = parsePartRef(ref)!.setId
          sets.add(set)
          expect(pack.stats.some((stat) => (SETS[set].stats[stat] ?? 0) > 0)).toBe(true)
        }
      }
      expect(sets.size).toBeGreaterThan(1)
    }
    expect((await fabio.state()).player.coins).toBe(0)
    await expect(fabio.openPack('peca', 'guardiao')).rejects.toThrow('pacote-invalido')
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
