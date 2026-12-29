import { randomUUID } from 'node:crypto'
import { CANDIDATES } from '@/data/candidates'
import { EDITION_IDS, EDITIONS, type EditionId } from '@/data/editions'
import { SET_IDS } from '@/data/sets'
import { STICKER_IDS } from '@/data/stickers'
import { SLOT_IDS } from '@/data/slots'
import { PILOTS } from '@/data/pilots'
import { WEAPON_IDS } from '@/data/weapons'
import type { ItemKind, VoteChoice } from '@/net/types'
import type { LocalDb } from './local-db'

/** Jogadores fictícios do servidor local, para testar trocas, leilões e ranking. */
const NAMES = ['Bolacha', 'TioParafuso', 'DonaFaisca'] as const
const COINS = 60_000

export interface Neighbour {
  readonly id: string
  readonly items: readonly string[]
}

async function give(db: LocalDb, owner: string, kind: ItemKind, ref: string, level: number, special = false, edition: EditionId | null = null): Promise<string> {
  const { rows } = await db.pg.query<{ id: string }>('select game.give_item($1, $2, $3, $4, false, $5, $6) as id', [owner, kind, ref, level, special, edition])
  const id = rows[0]?.id
  if (!id) throw new Error('item não criado')
  return id
}

const partRef = (index: number) => `${SET_IDS[index % SET_IDS.length] ?? 'guardiao'}:${SLOT_IDS[index % SLOT_IDS.length] ?? 'cabeca'}`

export async function seedNeighbours(db: LocalDb): Promise<Neighbour[]> {
  const neighbours: Neighbour[] = []
  for (const [index, name] of NAMES.entries()) {
    const id = randomUUID()
    await db.rpc(id, 'start_game', { p_name: name })
    await db.pg.query('update game.player set trophies = trophies + $2, wins = $3 where id = $1', [id, 40 - index * 30, 9 - index * 2])
    const pilot = PILOTS[index * 4]
    const items = [
      await give(db, id, 'piloto', String(pilot?.id), 1),
      await give(db, id, 'peca', partRef(index), 2),
      await give(db, id, 'peca', partRef(index + 3), 1),
      await give(db, id, 'peca', partRef(index + 9), 3),
    ]
    await db.rpc(id, 'create_auction', { p_item: items[0], p_price: 120 + index * 80, p_hours: 4 })
    await db.rpc(id, 'create_auction', { p_item: items[1], p_price: 40, p_hours: 12 })
    await db.rpc(id, 'set_wish', { p_kind: 'peca', p_ref: 'farol:cabeca', p_on: true })
    neighbours.push({ id, items: items.slice(2) })
  }
  // Uma troca já feita, para a aba Novidades ter o que mostrar.
  const [, giver, taker] = neighbours
  if (giver?.items[0] && taker?.items[0]) {
    await db.rpc(giver.id, 'create_offer', { p_player: NAMES[2], p_give: [giver.items[0]], p_want: [taker.items[0]] })
    const { rows } = await db.pg.query<{ id: string }>('select id from game.offer where receiver = $1', [taker.id])
    await db.rpc(taker.id, 'answer_offer', { p_offer: rows[0]?.id, p_accept: true })
  }
  // E um pacote aberto, para o mural do início.
  if (giver) {
    await db.pg.query(`insert into game.stock (player, kind, pack, count) values ($1, 'piloto', 'geral', 2)`, [giver.id])
    await db.rpc(giver.id, 'open_packs', { p_packs: [{ kind: 'piloto', pack: 'geral' }, { kind: 'piloto', pack: 'geral' }] })
  }
  await propose(db, neighbours)
  return neighbours
}

/** Votações do comitê: quatro abertas, uma já aprovada e uma recusada. */
async function propose(db: LocalDb, neighbours: readonly Neighbour[]): Promise<void> {
  const [first, second, third] = neighbours
  if (!first || !second || !third) return
  const suggest = async (player: string, index: number) => ((await db.rpc(player, 'suggest_candidate', { p_candidate: CANDIDATES[index]?.id })) as { id: number }).id
  const vote = (player: string, id: number, choice: VoteChoice) => db.rpc(player, 'vote_proposal', { p_proposal: id, p_choice: choice })
  const [passed, denied] = [await suggest(first.id, 2), await suggest(second.id, 9)]
  for (const { id } of neighbours) {
    await vote(id, passed, 'sim')
    await vote(id, denied, 'nao')
  }
  await db.pg.query(`update game.proposal set closes_at = game.clock() where id = any ($1)`, [[passed, denied]])
  for (const [turn, index] of [0, 14, 23, 31].entries()) {
    const id = await suggest([first, second, third][turn % 3]?.id ?? first.id, index)
    await vote(second.id, id, turn % 2 ? 'nao' : 'sim')
    await db.rpc(third.id, 'react_proposal', { p_proposal: id, p_sticker: STICKER_IDS[turn] })
  }
}

/** Amizade com conversa, pedido de amizade, leilão com lances e um lance coberto. */
async function mingle(db: LocalDb, neighbours: readonly Neighbour[], player: string, name: string): Promise<void> {
  const [friend, stranger, bidder] = neighbours
  if (!friend || !stranger || !bidder) return
  await db.rpc(friend.id, 'ask_friend', { p_name: name })
  await db.rpc(player, 'answer_friend', { p_name: NAMES[0], p_accept: true })
  await db.rpc(stranger.id, 'ask_friend', { p_name: name })
  await db.rpc(friend.id, 'send_message', { p_name: name, p_body: 'Oi! Vi que você tem um Perfurador repetido. Troca comigo?', p_sticker: null })
  await db.rpc(friend.id, 'send_message', { p_name: name, p_body: '', p_sticker: STICKER_IDS[0] })
  const own = await give(db, player, 'piloto', String(PILOTS[30]?.id), 2)
  const { rows } = await db.pg.query<{ id: string }>(`select id from game.auction where seller = $1 and item ->> 'kind' = 'piloto'`, [stranger.id])
  await db.rpc(player, 'create_auction', { p_item: own, p_price: 100, p_hours: 4 })
  const { rows: mine } = await db.pg.query<{ id: string }>('select id from game.auction where item_id = $1', [own])
  await db.pg.query('update game.player set coins = $2 where id = any($1)', [[friend.id, bidder.id], COINS])
  await db.rpc(friend.id, 'place_bid', { p_auction: mine[0]?.id, p_amount: 100 })
  await db.rpc(bidder.id, 'set_auto_bid', { p_auction: mine[0]?.id, p_max: 400 })
  if (rows[0]) {
    await db.rpc(player, 'place_bid', { p_auction: rows[0].id, p_amount: 250 })
    await db.rpc(bidder.id, 'place_bid', { p_auction: rows[0].id, p_amount: 320 })
  }
}

/** Quem chega ganha moedas, itens repetidos, uma brilhante, coringas de todo tipo, cartas de cada nível, especiais prontas e uma proposta de troca. */
export async function greet(db: LocalDb, neighbours: readonly Neighbour[], player: string, name: string): Promise<void> {
  await db.pg.query('update game.player set coins = $2, pending = 53, boxes = 4, pity = 212 where id = $1', [player, COINS])
  // Um posto pronto e outro quase, para ver a barra e a cena do prêmio.
  await db.pg.query(`insert into game.post_progress (player, post, points, level) values ($1, 'padaria', 192, 3), ($1, 'virada', 60, 1)`, [player])
  // Já com o que abrir: dois universos e uma caixa.
  await db.pg.query(`insert into game.stock (player, kind, pack, count) values ($1, 'piloto', 'geral', 2), ($1, 'piloto', 'magia', 1), ($1, 'peca', 'geral', 2), ($1, 'arma', 'geral', 2)`, [player])
  const gift = await give(db, player, 'peca', 'perfurador:bracoDireito', 1)
  await give(db, player, 'peca', 'perfurador:bracoDireito', 1)
  await give(db, player, 'peca', 'farol:cabeca', 1)
  // Repetidas para o "Fundir todas": uma em cascata, uma com brilhante e outras simples.
  for (let copy = 0; copy < 5; copy++) await give(db, player, 'piloto', String(PILOTS[20]?.id), 1)
  for (const index of [22, 24, 26, 28]) for (let copy = 0; copy < 2; copy++) await give(db, player, 'piloto', String(PILOTS[index]?.id), 1, index === 22 && copy === 0)
  await give(db, player, 'peca', 'socorro:pernas', 1)
  // Quase todo o arsenal, com níveis variados, para experimentar na Oficina.
  for (const [index, id] of WEAPON_IDS.entries()) if (index % 7 !== 6) await give(db, player, 'arma', id, 1 + (index % 4))
  await give(db, player, 'arma', WEAPON_IDS[0] ?? '', 1)
  await give(db, player, 'piloto', String(PILOTS[0]?.id), 1, true)
  for (let index = 0; index < 3; index++) await give(db, player, 'coringa', 'coringa', 1)
  for (const [index, edition] of EDITION_IDS.entries()) {
    await give(db, player, 'coringa', edition, 1)
    await give(db, player, 'piloto', String(PILOTS[index + 1]?.id), EDITIONS[edition].level)
    await give(db, player, 'peca', partRef(index * 9 + 1), EDITIONS[edition].level)
    await give(db, player, 'piloto', String(PILOTS[index * 3 + 5]?.id), EDITIONS[edition].level, false, edition)
    await give(db, player, 'peca', partRef(index * 6 + 2), EDITIONS[edition].level, false, edition)
  }
  const sender = neighbours[0]
  if (sender?.items[0]) await db.rpc(sender.id, 'create_offer', { p_player: name, p_give: [sender.items[0]], p_want: [gift] })
  await mingle(db, neighbours, player, name)
}
