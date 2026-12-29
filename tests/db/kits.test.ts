import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { kitFor, stageKit } from '@/data/kits'
import { PART_REFS } from '@/data/sets'
import { buildProfile } from '@/game/profile'
import { fromSnapshot } from '@/game/snapshot'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const use = (player: Player, item: string, count = 1) => player.call<{ tune: number; used: number }>('use_kits', { p_item: item, p_count: count })
const buy = (player: Player, kit: string, count = 1) => player.call('buy_kits', { p_kit: kit, p_count: count })
const stock = (player: Player, kit: string, count: number) => game.db.pg.query('select game.add_kit($1, $2, $3)', [player.id, kit, count])
const snapshotOf = async (player: Player) => (await game.db.pg.query<{ robot: unknown }>('select game.snapshot($1) as robot', [player.id])).rows[0]?.robot

describe('kits', () => {
  it('o banco e o site concordam sobre qual kit serve em cada peça', async () => {
    const ana = await game.player('KAna')
    for (const ref of PART_REFS) {
      const id = await ana.give('peca', ref)
      const { rows } = await game.db.pg.query<{ kit: string | null }>('select game.kit_for(item) as kit from game.item where id = $1', [id])
      expect(rows[0]?.kit).toBe(kitFor('peca', ref))
    }
  })

  it('compra com moedas do jogo, até o limite do dia', async () => {
    const bia = await game.player('KBia')
    await bia.setCoins(RULES.kitPrice * 5)
    await buy(bia, 'casco', 2)
    expect(await bia.state()).toMatchObject({ kits: { casco: 2 }, kitsLeft: RULES.kitsPerDay - 2, player: { coins: RULES.kitPrice * 3 } })
    await expect(buy(bia, 'ataque', RULES.kitsPerDay - 1)).rejects.toThrow('sem-kits-hoje')
    await expect(buy(bia, 'ataque', -1)).rejects.toThrow('kit-invalido')
    await expect(buy(bia, 'nada')).rejects.toThrow('kit-invalido')
    await buy(bia, 'ataque')
    await expect(buy(bia, 'ataque')).rejects.toThrow('sem-kits-hoje')
    await game.advance(24)
    await buy(bia, 'ataque')
    expect(await bia.state()).toMatchObject({ kits: { casco: 2, ataque: 2 }, kitsLeft: RULES.kitsPerDay - 1 })
    await bia.setCoins(0)
    await expect(buy(bia, 'ataque')).rejects.toThrow('sem-moedas')
  })

  it('melhora a carta certa, para no limite e não gasta o que sobra', async () => {
    const caio = await game.player('KCaio')
    const [sword, torso, arm, pilot] = [await caio.give('arma', 'espada'), await caio.give('peca', 'guardiao:tronco'), await caio.give('peca', 'guardiao:bracoDireito'), await caio.give('piloto', '17')]
    await expect(use(caio, sword)).rejects.toThrow('sem-kits')
    await stock(caio, 'ataque', 10)
    await stock(caio, 'casco', 1)
    expect(await use(caio, sword)).toEqual({ tune: RULES.kitStep, used: 1 })
    expect(await use(caio, sword, 9)).toEqual({ tune: RULES.maxTune, used: RULES.maxTune / RULES.kitStep - 1 })
    await expect(use(caio, sword)).rejects.toThrow('afinacao-maxima')
    expect(await use(caio, torso)).toEqual({ tune: RULES.kitStep, used: 1 })
    await expect(use(caio, torso)).rejects.toThrow('sem-kits')
    for (const item of [arm, pilot]) await expect(use(caio, item)).rejects.toThrow('kit-invalido')
    const duda = await game.player('KDuda')
    await stock(duda, 'ataque', 1)
    await expect(use(duda, sword)).rejects.toThrow('itens-indisponiveis')
    expect((await caio.state()).kits).toEqual({ ataque: 10 - RULES.maxTune / RULES.kitStep })
  })

  it('com 1% faltando, um kit completa sem passar', async () => {
    const eva = await game.player('KEva')
    const sword = await eva.give('arma', 'espada')
    await stock(eva, 'ataque', 2)
    await game.db.pg.query('update game.item set tune = $2 where id = $1', [sword, RULES.maxTune - 1])
    expect(await use(eva, sword, 2)).toEqual({ tune: RULES.maxTune, used: 1 })
  })

  it('casco e energia valem na luta', async () => {
    const fabio = await game.player('KFabio')
    const before = fromSnapshot(await snapshotOf(fabio))
    const { slots } = (await fabio.state()).robot
    await stock(fabio, 'casco', 5)
    await stock(fabio, 'energia', 5)
    await use(fabio, slots.tronco.part, 5)
    await use(fabio, slots.cabeca.part, 5)
    const after = fromSnapshot(await snapshotOf(fabio))
    if (!before || !after) throw new Error('robô inválido')
    const [old, now] = [buildProfile(before), buildProfile(after)]
    expect(now.maxHp / old.maxHp).toBeCloseTo(1 + RULES.maxTune / 100, 2)
    expect(now.fusionRate / old.fusionRate).toBeCloseTo(1 + RULES.maxTune / 100, 5)
  })

  it('a primeira vitória em cada fase da campanha dá um kit', async () => {
    const gil = await game.player('KGil')
    for (const stage of [1, 2, 3, 3]) {
      const { id } = await gil.call<{ id: string }>('start_fight', { p_stage: stage })
      const reward = await gil.call<{ kit?: string }>('finish_fight', { p_fight: id, p_won: true })
      expect(reward.kit ?? null).toBe((await gil.state()).campaign.length === stage && !seen.has(stage) ? stageKit(stage) : null)
      seen.add(stage)
    }
    expect((await gil.state()).kits).toEqual({ ataque: 1, casco: 1, energia: 1 })
  })
})
const seen = new Set<number>()
