import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { JOB_BY_ID, jobCoins } from '@/data/jobs'
import { PILOTS } from '@/data/pilots'
import { SLOT_IDS } from '@/data/slots'
import { totalBonus } from '@/state/bonus'
import { isExtra, openDb, robotSlots, type ItemRow, type Player } from './helpers'

interface Offer {
  id: string
  mine: boolean
  status: string
  counter: boolean
  valid: boolean
}
interface Card {
  have: number
  want: number
  owners: { name: string; level: number }[]
  wishers: string[]
}

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const itemOf = async (player: Player, id: string) => (await player.state()).items.find((item) => item.id === id)
const offers = (player: Player) => player.call<Offer[]>('get_offers')
const incomeOf = async (player: Player) => (await player.state()).player.income
const pilotOf = (classId: string, skip = 0) => {
  const pilot = PILOTS.filter((option) => option.classId === classId)[skip]
  if (!pilot) throw new Error(`sem piloto de ${classId}`)
  return String(pilot.id)
}

describe('bônus de coleção', () => {
  it('paga pelo set e pelo universo completos, no nível da carta mais fraca', async () => {
    const ana = await game.player('BAna')
    const before = await incomeOf(ana)
    const start = totalBonus((await ana.state()).items)
    expect(start).toBe(0)
    for (const slot of SLOT_IDS) await ana.give('peca', `farol:${slot}`, 2)
    const universe = PILOTS.filter(({ animeId }) => animeId === PILOTS[0]?.animeId)
    for (const pilot of universe) await ana.give('piloto', String(pilot.id))
    const { items, player } = await ana.state()
    const bonus = totalBonus(items)
    expect(bonus).toBeGreaterThanOrEqual(RULES.setBonus * 2 + RULES.universeBonus)
    const { rows } = await game.db.pg.query<{ bonus: number }>('select game.bonus_of($1) as bonus', [ana.id])
    expect(rows[0]?.bonus).toBe(bonus)
    expect(player.income).toBeGreaterThan(before + bonus)
    // Cópia repetida ou de nível menor não rende de novo.
    await ana.give('peca', 'farol:cabeca', 1)
    await ana.give('peca', 'farol:cabeca', 2)
    expect(await incomeOf(ana)).toBe(player.income)
  })
})

describe('trava', () => {
  it('impede pedir e fundir, cancela pedidos abertos e cai quando o item muda de dono', async () => {
    const [ana, beto] = [await game.player('TrAna'), await game.player('TrBeto')]
    const [mine, twin] = [await ana.give('peca', 'farol:cabeca'), await ana.give('peca', 'farol:cabeca')]
    const his = await beto.give('peca', 'socorro:pernas')
    await beto.call('create_offer', { p_player: 'TrAna', p_give: [his], p_want: [mine] })
    await ana.call('set_lock', { p_item: mine, p_locked: true })
    expect((await itemOf(ana, mine))?.locked).toBe(true)
    expect((await offers(ana)).map(({ status }) => status)).toEqual(['cancelada'])
    await expect(beto.call('create_offer', { p_player: 'TrAna', p_give: [his], p_want: [mine] })).rejects.toThrow('item-travado')
    expect((await beto.call<{ items: ItemRow[] }>('view_player', { p_name: 'TrAna' })).items.map(({ id }) => id)).toEqual([twin])
    await expect(ana.call('fuse', { p_items: [mine, twin] })).rejects.toThrow('item-travado')
    await expect(beto.call('set_lock', { p_item: mine, p_locked: false })).rejects.toThrow('itens-indisponiveis')
    // Quem é dono ainda pode oferecer.
    await ana.call('create_offer', { p_player: 'TrBeto', p_give: [mine], p_want: [his] })
    const [offer] = await offers(beto)
    await beto.call('answer_offer', { p_offer: offer?.id, p_accept: true })
    expect((await itemOf(beto, mine))?.locked).toBe(false)
  })
})

describe('lista de desejos', () => {
  it('conta quem tem e quem quer, e esquece quem sumiu', async () => {
    const [ana, beto] = [await game.player('DAna'), await game.player('DBeto')]
    const card = { p_kind: 'peca', p_ref: 'curinga:tronco' }
    const before = await ana.call<Card>('get_card', card)
    await beto.give('peca', 'curinga:tronco', 3)
    await ana.call('set_wish', { ...card, p_on: true })
    await ana.call('set_wish', { ...card, p_on: true })
    expect((await ana.state()).wishes).toEqual([{ kind: 'peca', ref: 'curinga:tronco' }])
    const seen = await ana.call<Card>('get_card', card)
    expect(seen).toMatchObject({ have: before.have + 1, want: 1, wishers: [] })
    expect(seen.owners).toContainEqual({ name: 'DBeto', level: 3 })
    expect((await beto.call<Card>('get_card', card)).wishers).toEqual(['DAna'])
    expect((await beto.call<{ wishes: unknown[] }>('view_player', { p_name: 'DAna' })).wishes).toHaveLength(1)
    await game.advance(73)
    expect((await beto.call<Card>('get_card', card)).want).toBe(0)
    await ana.call('set_wish', { ...card, p_on: false })
    expect((await ana.state()).wishes).toEqual([])
  })

  it('recusa carta que não existe e passa do limite', async () => {
    const ana = await game.player('DLimite')
    await expect(ana.call('set_wish', { p_kind: 'peca', p_ref: 'nada:tronco', p_on: true })).rejects.toThrow('itens-indisponiveis')
    await expect(ana.call('set_wish', { p_kind: 'piloto', p_ref: 'farol:tronco', p_on: true })).rejects.toThrow('itens-indisponiveis')
    for (const pilot of PILOTS.slice(0, RULES.maxWishes)) await ana.call('set_wish', { p_kind: 'piloto', p_ref: String(pilot.id), p_on: true })
    await expect(ana.call('set_wish', { p_kind: 'piloto', p_ref: String(PILOTS[RULES.maxWishes]?.id), p_on: true })).rejects.toThrow('limite-de-desejos')
    expect((await ana.state()).wishes).toHaveLength(RULES.maxWishes)
  })
})

describe('caixa do ciclo', () => {
  const box = { p_packs: [{ kind: 'ciclo', pack: 'geral' }] }

  it('começa com uma, ganha uma por ciclo até o limite e traz 3 pilotos, 1 peça e 1 arma ou mais', async () => {
    const ana = await game.player('CxAna')
    await expect(ana.call('open_packs', box)).rejects.toThrow('sem-pacote')
    await ana.call('claim_cycle')
    const { packs } = await ana.call<{ packs: { items: ItemRow[] }[] }>('open_packs', box)
    const items = packs[0]?.items ?? []
    expect(items.filter((item) => !isExtra(item)).map(({ kind }) => kind)).toEqual(['piloto', 'piloto', 'piloto', 'peca', 'arma'])
    expect(items.every(({ level, bound }) => level === 1 && !bound)).toBe(true)
    await expect(ana.call('open_packs', box)).rejects.toThrow('sem-pacote')
    await expect(ana.call('buy_packs', { p_kind: 'ciclo', p_pack: 'geral', p_count: 1 })).rejects.toThrow('pacote-invalido')
    await game.advance(4)
    expect((await ana.state()).player.boxes).toBe(1)
    await game.advance(4 * 20)
    expect((await ana.state()).player.boxes).toBe(RULES.maxCycles)
  })
})

describe('trocas com prazo e contraproposta', () => {
  it('a contraproposta fecha a original e volta para quem mandou', async () => {
    const [ana, beto, caio] = [await game.player('KAna'), await game.player('KBeto'), await game.player('KCaio')]
    const [a, b, extra] = [await ana.give('peca', 'farol:cabeca'), await beto.give('peca', 'socorro:cabeca'), await ana.give('peca', 'farol:pernas')]
    await ana.call('create_offer', { p_player: 'KBeto', p_give: [a], p_want: [b] })
    const [first] = await offers(beto)
    const counter = { p_offer: first?.id, p_give: [b], p_want: [a, extra] }
    await expect(caio.call('counter_offer', counter)).rejects.toThrow('oferta-encerrada')
    await beto.call('counter_offer', counter)
    await expect(beto.call('counter_offer', counter)).rejects.toThrow('oferta-encerrada')
    const list = await offers(ana)
    expect(list.map(({ status, mine, counter: reply }) => [status, mine, reply])).toEqual([['aberta', false, true], ['respondida', true, false]])
    await ana.call('answer_offer', { p_offer: list[0]?.id, p_accept: true })
    expect(await itemOf(beto, extra)).toBeDefined()
    expect(await itemOf(ana, b)).toBeDefined()
  })

  it('vence em 48 horas', async () => {
    const [ana, beto] = [await game.player('VAna'), await game.player('VBeto')]
    const [a, b] = [await ana.give('peca', 'farol:cabeca'), await beto.give('peca', 'socorro:cabeca')]
    await ana.call('create_offer', { p_player: 'VBeto', p_give: [a], p_want: [b] })
    const [offer] = await offers(beto)
    await game.advance(47)
    expect((await beto.state()).offersWaiting).toBe(1)
    await game.advance(1.1)
    expect((await beto.state()).offersWaiting).toBe(0)
    await expect(beto.call('answer_offer', { p_offer: offer?.id, p_accept: true })).rejects.toThrow('oferta-encerrada')
    expect((await offers(ana))[0]?.status).toBe('vencida')
  })
})

describe('Bicos', () => {
  it('prende os pilotos, paga no fim e libera todos', async () => {
    const ana = await game.player('GAna')
    const job = JOB_BY_ID.get('entregar-pastel')
    if (!job) throw new Error('bico sumiu')
    const [fast, any] = [await ana.give('piloto', pilotOf('velocidade'), 3), await ana.give('piloto', pilotOf('cura'), 2)]
    await expect(ana.call('start_gig', { p_job: job.id, p_items: [any, fast] })).rejects.toThrow('bico-classe')
    await expect(ana.call('start_gig', { p_job: job.id, p_items: [fast] })).rejects.toThrow('bico-invalido')
    await expect(ana.call('start_gig', { p_job: 'nada', p_items: [fast] })).rejects.toThrow('bico-invalido')
    await expect(ana.call('start_gig', { p_job: job.id, p_items: null })).rejects.toThrow('bico-invalido')
    await ana.call('start_gig', { p_job: job.id, p_items: [fast, any] })
    expect((await itemOf(ana, fast))?.busy).toBe('bico')
    const state = await ana.state()
    const gig = state.gigs[0]
    expect(gig).toMatchObject({ job: job.id, level: 2 })
    // Piloto trabalhando não vai a leilão nem entra no robô.
    await expect(ana.call('create_auction', { p_item: fast, p_price: 50, p_hours: 4 })).rejects.toThrow('item-em-uso')
    const slots = robotSlots(state)
    slots.cabeca.pilot = fast
    await expect(ana.call('save_robot', { p_name: 'Teste', p_slots: slots })).rejects.toThrow('robo-incompleto')
    await expect(ana.call('finish_gig', { p_gig: gig?.id })).rejects.toThrow('bico-em-andamento')
    await game.advance(4)
    const before = (await ana.state()).player.coins
    expect(await ana.call('finish_gig', { p_gig: gig?.id })).toEqual({ coins: jobCoins(job, 2), items: [] })
    expect((await ana.state()).player.coins).toBe(before + jobCoins(job, 2))
    expect((await itemOf(ana, fast))?.busy).toBeNull()
    await expect(ana.call('finish_gig', { p_gig: gig?.id })).rejects.toThrow('bico-invalido')
  })

  it('dá o prêmio, respeita o limite e deixa cancelar', async () => {
    const [ana, beto] = [await game.player('HAna'), await game.player('HBeto')]
    const crew = await Promise.all([pilotOf('caos'), pilotOf('cura', 1), pilotOf('laser'), pilotOf('ataque'), pilotOf('magia')].map((ref) => ana.give('piloto', ref)))
    await expect(ana.call('start_gig', { p_job: 'barraca-de-recrutamento', p_items: [crew[0], crew[1], await ana.give('piloto', pilotOf('cura', 1))] })).rejects.toThrow('piloto-repetido')
    await ana.call('start_gig', { p_job: 'barraca-de-recrutamento', p_items: crew.slice(0, 3) })
    await ana.call('start_gig', { p_job: 'passear-cachorro', p_items: [crew[3]] })
    await expect(ana.call('start_gig', { p_job: 'espantar-pombos', p_items: [await ana.give('piloto', pilotOf('maldicao')), crew[4]] })).rejects.toThrow('limite-de-bicos')
    const [booth, dog] = (await ana.state()).gigs
    await expect(beto.call('cancel_gig', { p_gig: dog?.id })).rejects.toThrow('bico-invalido')
    await ana.call('cancel_gig', { p_gig: dog?.id })
    expect((await ana.state()).gigs).toHaveLength(1)
    await game.advance(24)
    const { items } = await ana.call<{ items: ItemRow[] }>('finish_gig', { p_gig: booth?.id })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ kind: 'piloto', bound: true })
  })
})
