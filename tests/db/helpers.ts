import { randomUUID } from 'node:crypto'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { LocalDb } from '../../scripts/lib/local-db'

export interface ItemRow {
  id: string
  kind: 'piloto' | 'peca' | 'arma' | 'coringa'
  ref: string
  level: number
  tune: number
  bound: boolean
  locked: boolean
  special: boolean
  edition: 'aurora' | 'blindada' | 'magma' | 'eclipse' | null
  busy: 'leilao' | 'robo' | 'bico' | 'posto' | null
  restUntil: number | null
}

export interface State {
  nextCycleAt: number
  now: number
  player: { name: string; coins: number; pending: number; income: number; trophies: number; wins: number; losses: number; pilotWins: number; paidFightsLeft: number; boxes: number; pity: number; streak: number; bestStreak: number; crowns: number }
  defense: { count: number; coins: number }
  cupRunsLeft: number
  guessesLeft: number
  prestige: { level: number; points: number; perks: Record<string, number> }
  kits: Record<string, number>
  kitsLeft: number
  items: ItemRow[]
  packs: { kind: 'piloto' | 'peca' | 'arma' | 'ciclo'; pack: string; count: number }[]
  robot: { name: string; slots: Record<SlotId, { pilot: string; part: string; weapon?: string }> }
  campaign: number[]
  offersWaiting: number
  notices: number
  social: number
  committee: number
  posts: { post: string; level: number; points: number; goal: number; rate: number; crew: Record<string, string> }[]
  wishes: { kind: string; ref: string }[]
  gigs: { id: string; job: string; level: number; endsAt: number }[]
}

/** Carta que vem além das 5: brilhante ou coringa, sempre livre. */
export const isExtra = (item: ItemRow) => (item.kind === 'coringa' ? !item.special : item.special)

/** Banco novo com o relógio na mão do teste. */
export async function openDb() {
  const db = await LocalDb.create()
  await db.pg.exec(`
    create table game.test_clock (shift interval not null);
    insert into game.test_clock values ('0');
    create or replace function game.clock() returns timestamptz language sql volatile set search_path = ''
      as $$ select clock_timestamp() + shift from game.test_clock $$;
  `)
  const player = async (name: string) => {
    const id = randomUUID()
    await db.rpc(id, 'start_game', { p_name: name })
    return {
      id,
      call: <T = unknown>(fn: string, args?: Record<string, unknown>) => db.rpc(id, fn, args) as Promise<T>,
      state: () => db.rpc(id, 'get_state') as Promise<State>,
      /** Compra um pacote e abre em seguida. */
      openPack: async (kind: 'piloto' | 'peca' | 'arma', pack: string) => {
        await db.rpc(id, 'buy_packs', { p_kind: kind, p_pack: pack, p_count: 1 })
        const { packs } = (await db.rpc(id, 'open_packs', { p_packs: [{ kind, pack }] })) as { packs: { items: ItemRow[] }[] }
        return packs[0]?.items ?? []
      },
      give: async (kind: ItemRow['kind'], ref: string, level = 1, bound = false, special = false, edition: ItemRow['edition'] = null) => {
        const { rows } = await db.pg.query<{ id: string }>('select game.give_item($1, $2, $3, $4, $5, $6, $7) as id', [id, kind, ref, level, bound, special, edition])
        const row = rows[0]
        if (!row) throw new Error('item não criado')
        return row.id
      },
      setCoins: (coins: number) => db.pg.query('update game.player set coins = $2 where id = $1', [id, coins]),
    }
  }
  return {
    db,
    player,
    advance: (hours: number) => db.pg.query(`update game.test_clock set shift = shift + make_interval(secs => $1)`, [hours * 3600]),
  }
}

export type Player = Awaited<ReturnType<Awaited<ReturnType<typeof openDb>>['player']>>

/** Pedido de montagem com os itens que já estão no robô. */
export function robotSlots(state: State) {
  return Object.fromEntries(SLOT_IDS.map((slot) => [slot, { ...state.robot.slots[slot] }])) as State['robot']['slots']
}
