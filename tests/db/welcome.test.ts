import { randomUUID } from 'node:crypto'
import { beforeAll, expect, it } from 'vitest'
import { RULES } from '@/data/economy'
import { openDb } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

it('o presente de boas-vindas vale só para o número certo de contas', async () => {
  const coinsOf = async (name: string) => (await (await game.player(name)).state()).player.coins
  expect(await coinsOf('Antes')).toBe(RULES.startCoins)

  await game.db.pg.query('insert into game.welcome_gift (coins, remaining) values (1000000, 3)')
  expect(await coinsOf('Primeira')).toBe(RULES.startCoins + 1_000_000)
  // Nome repetido não cria conta e não gasta a vaga.
  await expect(game.db.rpc(randomUUID(), 'start_game', { p_name: 'Primeira' })).rejects.toThrow('nome-usado')
  expect(await coinsOf('Segunda')).toBe(RULES.startCoins + 1_000_000)
  expect(await coinsOf('Terceira')).toBe(RULES.startCoins + 1_000_000)
  expect(await coinsOf('Quarta')).toBe(RULES.startCoins)
})
