import { readFile } from 'node:fs/promises'
import { beforeAll, describe, expect, it } from 'vitest'
import { catalogSql } from '../../scripts/build-catalog'
import { openDb } from './helpers'

const PLAYER_FUNCTIONS = [
  'add_perk', 'answer_friend', 'answer_offer', 'ask_friend', 'block_player', 'buy_bazaar', 'buy_cosmetic', 'buy_kits', 'buy_packs', 'cancel_auction', 'cancel_gig',
  'cancel_offer', 'claim_cycle', 'claim_post', 'counter_offer', 'create_auction', 'create_offer', 'drop_friend', 'finish_fight',
  'finish_gig', 'finish_guess', 'fuse', 'fuse_all', 'get_bazaar', 'get_card', 'get_chat', 'get_cup', 'get_feed', 'get_friends', 'get_guess', 'get_ledger',
  'get_market', 'get_notices', 'get_offers', 'get_profile', 'get_proposals', 'get_pulse', 'get_ranking', 'get_rival', 'get_state', 'open_packs', 'place_bid', 'place_guess',
  'react_proposal', 'read_notices', 'reset_perks', 'save_profile', 'save_robot', 'send_message', 'set_auto_bid', 'set_lock', 'set_look', 'set_post', 'set_wish',
  'skip_rival', 'spin_wheel', 'start_cup', 'start_fight', 'start_game', 'start_gig', 'start_prestige', 'suggest_candidate', 'use_kits', 'view_player', 'vote_proposal',
]

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

/** Funções dos esquemas do jogo que o papel consegue executar. */
async function allowed(role: string): Promise<string[]> {
  const { rows } = await game.db.pg.query<{ name: string }>(
    `select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'game') and has_function_privilege($1, p.oid, 'execute')
       and has_schema_privilege($1, n.oid, 'usage') order by 1`,
    [role],
  )
  return rows.map((row) => row.name)
}

describe('permissões do banco', () => {
  it('quem fez login só executa as funções do jogador; quem não fez, nenhuma', async () => {
    expect(await allowed('authenticated')).toEqual(PLAYER_FUNCTIONS)
    expect(await allowed('anonymous')).toEqual([])
  })

  it('ninguém lê nem escreve nas tabelas', async () => {
    const { rows } = await game.db.pg.query<{ name: string; rls: boolean; open: boolean }>(
      `select c.relname as name, c.relrowsecurity as rls,
         bool_or(has_table_privilege(r.role, c.oid, 'select, insert, update, delete')) as open
       from pg_class c join pg_namespace n on n.oid = c.relnamespace, (values ('anonymous'), ('authenticated')) r(role)
       where n.nspname = 'game' and c.relkind = 'r' and c.relname <> 'test_clock' group by 1, 2`,
    )
    expect(rows.length).toBeGreaterThan(14)
    expect(rows.filter((row) => row.open || !row.rls)).toEqual([])
  })

  it('toda função fixa o search_path', async () => {
    const { rows } = await game.db.pg.query(
      `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'game') and not coalesce(p.proconfig::text like '%search_path=%', false)`,
    )
    expect(rows).toEqual([])
  })

  it('sem login ou sem conta no jogo, nada funciona', async () => {
    await expect(game.db.rpc(null, 'get_state')).rejects.toThrow('permission denied')
    const stranger = '00000000-0000-4000-8000-000000000001'
    expect(await game.db.rpc(stranger, 'get_state')).toBeNull()
    await expect(game.db.rpc(stranger, 'claim_cycle')).rejects.toThrow('sem-jogador')
    await expect(game.db.rpc(stranger, 'buy_packs', { p_kind: 'peca', p_pack: 'geral', p_count: 1 })).rejects.toThrow('sem-jogador')
  })
})

describe('catálogo', () => {
  it('db/catalog.sql está em dia com src/data', async () => {
    const saved = await readFile(new URL('../../db/catalog.sql', import.meta.url), 'utf8')
    expect(saved.replaceAll('\r\n', '\n')).toBe(catalogSql())
  })

  it('pode ser aplicado de novo por cima', async () => {
    await expect(game.db.pg.exec(catalogSql())).resolves.toBeDefined()
  })
})
