import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { isWeaponId, LOAD, WEAPON_SLOTS, WEAPONS, type WeaponId } from '@/data/weapons'
import { fromSnapshot } from '@/game/snapshot'
import { isExtra, openDb, robotSlots, type Player } from './helpers'

let open: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  open = await openDb()
}, 60_000)
afterAll(() => open.db.pg.close())

let count = 0
async function start() {
  count += 1
  return { ...open, me: await open.player(`Teste${count}`) }
}

const weaponsOf = async (player: Player) => (await player.state()).items.filter(({ kind }) => kind === 'arma')

describe('armas no banco', () => {
  it('quem começa já sai armado, dentro da carga', async () => {
    const { me } = await start()
    const state = await me.state()
    const starters = state.items.filter(({ kind }) => kind === 'arma')
    expect(starters).toHaveLength(4)
    expect(new Set(starters.map(({ ref }) => ref)).size).toBe(4)
    expect(starters.every(({ busy, bound }) => busy === 'robo' && bound)).toBe(true)
    expect(starters.reduce((sum, { ref }) => sum + WEAPONS[ref as WeaponId].weight, 0)).toBeLessThanOrEqual(LOAD.base)
    expect(state.robot.slots.tronco).not.toHaveProperty('weapon')
    const snapshot = await me.call('save_robot', { p_name: 'Armado', p_slots: robotSlots(state) })
    expect(Object.keys(fromSnapshot(snapshot)?.weapons ?? {}).sort()).toEqual([...WEAPON_SLOTS].sort())
  })

  it('rodar as armas iniciais de novo não dá nada a mais', async () => {
    const { db, me } = await start()
    await db.pg.query('select game.arm_robot(id) from game.player')
    expect(await weaponsOf(me)).toHaveLength(4)
  })

  it('a caixa traz cinco armas do encaixe prometido e cobra o preço dela', async () => {
    const { me } = await start()
    await me.setCoins(5000)
    const items = await me.openPack('arma', 'base')
    const base = items.filter((item) => !isExtra(item))
    expect(base).toHaveLength(RULES.cardsPerPack)
    expect(base.every(({ kind, ref, level }) => kind === 'arma' && isWeaponId(ref) && WEAPONS[ref].mount === 'base' && level === 1)).toBe(true)
    expect((await me.state()).player.coins).toBe(5000 - RULES.mountPackPrice)
    await expect(me.openPack('arma', 'inventada')).rejects.toThrow()
  })

  it('a caixa do ciclo traz pilotos, uma peça e uma arma', async () => {
    const { db, me } = await start()
    await db.pg.query(`insert into game.stock (player, kind, pack, count) values ($1, 'ciclo', 'geral', 1)`, [me.id])
    const { packs } = await me.call<{ packs: { items: Awaited<ReturnType<Player['openPack']>> }[] }>('open_packs', { p_packs: [{ kind: 'ciclo', pack: 'geral' }] })
    const kinds = (packs[0]?.items ?? []).filter((item) => !isExtra(item)).map(({ kind }) => kind)
    expect(kinds.sort()).toEqual(['arma', 'peca', 'piloto', 'piloto', 'piloto'])
  })

  it('funde duas iguais, três diferentes e com coringa especial', async () => {
    const { me } = await start()
    const pair = [await me.give('arma', 'serra'), await me.give('arma', 'serra')]
    const made = await me.call<{ items: { kind: string; ref: string; level: number }[] }>('fuse', { p_items: pair })
    expect(made.items[0]).toMatchObject({ kind: 'arma', ref: 'serra', level: 2 })
    const mixed = [await me.give('arma', 'gelo'), await me.give('arma', 'ima'), await me.give('arma', 'mina')]
    const random = await me.call<{ items: { kind: string; ref: string; level: number }[] }>('fuse', { p_items: mixed })
    expect(random.items[0]).toMatchObject({ kind: 'arma', level: 2 })
    expect(isWeaponId(random.items[0]?.ref)).toBe(true)
    await expect(me.call('fuse', { p_items: [await me.give('arma', 'gelo'), await me.give('peca', 'farol:cabeca')] })).rejects.toThrow('fusao-invalida')
  })

  it('troca de arma, tira a arma e recusa a do encaixe errado', async () => {
    const { me } = await start()
    const slots = robotSlots(await me.state())
    const lance = await me.give('arma', 'lanca')
    const saved = await me.call<{ slots: Record<string, { weapon?: string }> }>('save_robot', { p_name: 'Lanceiro', p_slots: { ...slots, bracoDireito: { ...slots.bracoDireito, weapon: lance } } })
    expect(saved.slots.bracoDireito?.weapon).toBe('lanca')
    expect((await weaponsOf(me)).filter(({ busy }) => busy === null)).toHaveLength(1)
    const bare = Object.fromEntries(Object.entries(slots).map(([slot, { pilot, part }]) => [slot, { pilot, part }]))
    expect((await me.call<{ slots: Record<string, object> }>('save_robot', { p_name: 'Pelado', p_slots: bare })).slots.pernas).not.toHaveProperty('weapon')
    await expect(me.call('save_robot', { p_name: 'Errado', p_slots: { ...bare, cabeca: { ...bare.cabeca, weapon: lance } } })).rejects.toThrow('arma-invalida')
    await expect(me.call('save_robot', { p_name: 'Errado', p_slots: { ...bare, tronco: { ...bare.tronco, weapon: lance } } })).rejects.toThrow('robo-incompleto')
  })

  it('recusa carga acima do limite, que cresce com o tronco', async () => {
    const { me } = await start()
    const slots = robotSlots(await me.state())
    const heavy = {
      bracoDireito: { ...slots.bracoDireito, weapon: await me.give('arma', 'canhaoLaser') },
      bracoEsquerdo: { ...slots.bracoEsquerdo, weapon: await me.give('arma', 'chicote') },
      cabeca: { pilot: slots.cabeca.pilot, part: slots.cabeca.part },
      pernas: { ...slots.pernas, weapon: await me.give('arma', 'gelo') },
    }
    await expect(me.call('save_robot', { p_name: 'Pesado', p_slots: { ...slots, ...heavy } })).rejects.toThrow('carga-excedida')
    const torso = await me.give('peca', 'farol:tronco', 2)
    await me.call('save_robot', { p_name: 'Pesado', p_slots: { ...slots, ...heavy, tronco: { ...slots.tronco, part: torso } } })
  })

  it('não equipa arma de outro jogador, e a do robô não vai para troca', async () => {
    const { me, player } = await start()
    const other = await player('Outro')
    const slots = robotSlots(await me.state())
    const stolen = await other.give('arma', 'lanca')
    await expect(me.call('save_robot', { p_name: 'Ladrao', p_slots: { ...slots, bracoDireito: { ...slots.bracoDireito, weapon: stolen } } })).rejects.toThrow('arma-invalida')
    const mine = await me.give('arma', 'lanca')
    await me.call('save_robot', { p_name: 'Lanceiro', p_slots: { ...slots, bracoDireito: { ...slots.bracoDireito, weapon: mine } } })
    await expect(me.call('create_auction', { p_item: mine, p_price: 100, p_hours: 4 })).rejects.toThrow('item-em-uso')
  })

  it('aceita arma nos desejos e na sucataria', async () => {
    const { me, advance } = await start()
    await me.call('set_wish', { p_kind: 'arma', p_ref: 'satelite', p_on: true })
    await expect(me.call('set_wish', { p_kind: 'arma', p_ref: 'nada', p_on: true })).rejects.toThrow('itens-indisponiveis')
    expect((await me.state()).wishes).toEqual([{ kind: 'arma', ref: 'satelite' }])
    const kinds = new Set<string>()
    for (let turn = 0; turn < 2; turn += 1) {
      const { offers } = await me.call<{ offers: { slot: number; price: number; item: { kind: string } }[] }>('get_bazaar')
      expect(offers).toHaveLength(4)
      kinds.add(offers.find(({ slot }) => slot === 2)?.item.kind ?? '')
      await advance(4)
    }
    expect([...kinds].sort()).toEqual(['arma', 'peca'])
  })
})
