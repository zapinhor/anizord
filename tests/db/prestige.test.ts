import { beforeAll, describe, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { OPPONENTS } from '@/data/opponents'
import { PERK_IDS, PERKS } from '@/data/prestige'
import { boostOf, rivalBoost } from '@/game/boost'
import { opponentBuild } from '@/game/opponent-build'
import { fromSnapshot } from '@/game/snapshot'
import { openDb, type Player } from './helpers'

interface Fight { id: string; mine: { boost?: unknown }; theirs: unknown }

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})
const beatAll = (player: Player) => game.db.pg.query('insert into game.campaign (player, stage) select $1, stage from game.npc on conflict do nothing', [player.id])
const setPrestige = (player: Player, level: number) => game.db.pg.query('update game.player set prestige = $2 where id = $1', [player.id, level])
const restart = (player: Player) => player.call<{ level: number }>('start_prestige')
const add = (player: Player, perk: string) => player.call('add_perk', { p_perk: perk })
const start = (player: Player, stage: number | null) => player.call<Fight>('start_fight', { p_stage: stage })
const win = async (player: Player, stage: number | null) =>
  player.call<{ coins: number }>('finish_fight', { p_fight: (await start(player, stage)).id, p_won: true })

describe('prestígio', () => {
  it('só recomeça com a campanha inteira vencida, e nada da coleção muda', async () => {
    const ana = await game.player('PAna')
    await expect(restart(ana)).rejects.toThrow('campanha-incompleta')
    await beatAll(ana)
    const before = await ana.state()
    expect(await restart(ana)).toEqual({ level: 1 })
    const after = await ana.state()
    expect(after).toMatchObject({ campaign: [], prestige: { level: 1, points: RULES.prestigePoints, perks: {} } })
    expect(after.items).toEqual(before.items)
    expect(after.robot).toEqual(before.robot)
    expect(after.player).toMatchObject({ coins: before.player.coins, trophies: before.player.trophies })
    await expect(restart(ana)).rejects.toThrow('campanha-incompleta')
  })

  it('a luta aberta antes do recomeço não vale para a campanha nova', async () => {
    const bia = await game.player('PBia')
    await beatAll(bia)
    const { id } = await start(bia, 10)
    await restart(bia)
    await expect(bia.call('finish_fight', { p_fight: id, p_won: true })).rejects.toThrow('luta-encerrada')
    expect((await bia.state()).campaign).toEqual([])
  })

  it('os rivais voltam mais fortes e pagam de novo', async () => {
    const caio = await game.player('PCaio')
    await setPrestige(caio, 3)
    const [first] = OPPONENTS
    if (!first) throw new Error('campanha vazia')
    expect(fromSnapshot((await start(caio, 1)).theirs)).toEqual({ ...opponentBuild(first), boost: rivalBoost(3) })
    expect((await win(caio, 1)).coins).toBe(RULES.campaignBaseCoins)
  })

  it('o ponto vira bônus na luta, no limite de cada melhoria', async () => {
    const duda = await game.player('PDuda')
    await expect(add(duda, 'mao')).rejects.toThrow('sem-pontos')
    await setPrestige(duda, 3)
    await expect(add(duda, 'voar')).rejects.toThrow('melhoria-invalida')
    for (let i = 0; i < RULES.perkMax; i++) await add(duda, 'mao')
    await expect(add(duda, 'mao')).rejects.toThrow('melhoria-maxima')
    await add(duda, 'energia')
    const perks = { mao: RULES.perkMax, energia: 1 }
    expect((await duda.state()).prestige).toEqual({ level: 3, points: 3 * RULES.prestigePoints - RULES.perkMax - 1, perks })
    const { mine } = await start(duda, 1)
    expect(mine.boost).toEqual(boostOf(perks))
    expect(fromSnapshot(mine)?.boost).toEqual(boostOf(perks))
  })

  it('renda e prêmio crescem', async () => {
    const eva = await game.player('PEva')
    const { income } = (await eva.state()).player
    const plain = (await win(eva, null)).coins
    await setPrestige(eva, 4)
    for (let i = 0; i < RULES.perkMax; i++) for (const perk of ['renda', 'premio']) await add(eva, perk)
    expect((await eva.state()).player.income).toBe(Math.round(income * (1 + (RULES.perkMax * PERKS.renda.step) / 100)))
    expect((await win(eva, null)).coins).toBe(Math.round(plain * (1 + (RULES.perkMax * PERKS.premio.step) / 100)))
  })

  it('redistribuir custa moedas e devolve todos os pontos', async () => {
    const fabio = await game.player('PFabio')
    await setPrestige(fabio, 1)
    await expect(fabio.call('reset_perks')).rejects.toThrow('sem-pontos')
    await add(fabio, 'casco')
    await fabio.setCoins(RULES.perkResetPrice - 1)
    await expect(fabio.call('reset_perks')).rejects.toThrow('sem-moedas')
    expect((await fabio.state()).prestige.perks).toEqual({ casco: 1 })
    await fabio.setCoins(RULES.perkResetPrice)
    await fabio.call('reset_perks')
    expect(await fabio.state()).toMatchObject({ player: { coins: 0 }, prestige: { points: RULES.prestigePoints, perks: {} } })
  })

  it('para no último prestígio, e os pontos não enchem a árvore toda', async () => {
    const gil = await game.player('PGil')
    await setPrestige(gil, RULES.maxPrestige)
    await beatAll(gil)
    await expect(restart(gil)).rejects.toThrow('prestigio-maximo')
    expect(RULES.maxPrestige * RULES.prestigePoints).toBeLessThan(PERK_IDS.length * RULES.perkMax)
    expect((await gil.state()).notices).toBeGreaterThan(0)
  })
})
