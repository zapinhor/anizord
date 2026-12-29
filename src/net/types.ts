import type { SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import type { RobotSnapshot } from '@/game/snapshot'

export type ItemKind = 'piloto' | 'peca'

/** Item da coleção. `ref` é o id do piloto no AniList ou "set:encaixe" da peça. */
export interface Item {
  readonly id: string
  readonly kind: ItemKind
  readonly ref: string
  readonly level: number
  /** Item inicial ou de prêmio: não pode ser vendido nem trocado. */
  readonly bound: boolean
  readonly busy: 'leilao' | 'robo' | null
}

export interface PlayerInfo {
  readonly name: string
  readonly coins: number
  readonly pending: number
  readonly income: number
  readonly trophies: number
  readonly wins: number
  readonly losses: number
  readonly pilotWins: number
  readonly paidFightsLeft: number
}

export type SlotItems = Readonly<Record<SlotId, { readonly pilot: string; readonly part: string }>>

export interface GameState {
  /** Segundos, no relógio do servidor. */
  readonly now: number
  readonly nextCycleAt: number
  readonly player: PlayerInfo
  readonly items: readonly Item[]
  readonly robot: { readonly name: string; readonly slots: Partial<SlotItems> }
  readonly campaign: readonly number[]
  readonly offersWaiting: number
}

export interface Drawn {
  readonly items: readonly Item[]
}

export interface Auction {
  readonly id: string
  readonly item: Item
  readonly seller: string
  readonly mine: boolean
  readonly leading: boolean
  readonly price: number | null
  readonly startPrice: number
  readonly endsAt: number
}

export interface Market {
  readonly now: number
  readonly auctions: readonly Auction[]
}

export interface Offer {
  readonly id: string
  readonly mine: boolean
  readonly other: string
  readonly give: readonly Item[]
  readonly get: readonly Item[]
  readonly status: 'aberta' | 'aceita' | 'recusada' | 'cancelada'
  readonly valid: boolean
  readonly createdAt: number
}

export interface FightStart {
  readonly id: string
  readonly seed: number
  readonly stage: number | null
  readonly version: number
  readonly mine: RobotSnapshot
  readonly theirs: RobotSnapshot
  readonly npc: number | null
  readonly opponent: string
  readonly opponentTrophies: number | null
}

export interface FightReward {
  readonly coins: number
  readonly trophies: number
  readonly items: readonly Item[]
}

export interface RankedPlayer {
  readonly position: number
  readonly name: string
  readonly trophies: number
  readonly wins: number
  readonly losses: number
  readonly mine: boolean
  readonly robot: RobotSnapshot | null
}

export interface FeedEntry {
  readonly kind: 'lendario' | 'fusao' | 'leilao' | 'troca'
  readonly player: string
  readonly data: Readonly<Record<string, unknown>>
  readonly at: number
}

export interface Ranking {
  readonly players: readonly RankedPlayer[]
  readonly position: number
  readonly feed: readonly FeedEntry[]
}

export interface OtherPlayer {
  readonly name: string
  readonly trophies: number
  readonly robot: RobotSnapshot | null
  readonly items: readonly Item[]
}

/** Funções do banco que o navegador pode chamar: argumentos e resposta. */
export interface Rpc {
  start_game: [{ p_name: string }, GameState]
  get_state: [Record<string, never>, GameState | null]
  claim_cycle: [Record<string, never>, { coins: number }]
  open_universe: [{ p_anime: number }, Drawn]
  open_box: [{ p_set: SetId | null }, Drawn]
  fuse: [{ p_items: readonly string[] }, Drawn]
  save_robot: [{ p_name: string; p_slots: SlotItems }, RobotSnapshot]
  create_auction: [{ p_item: string; p_price: number; p_hours: number }, null]
  place_bid: [{ p_auction: string; p_amount: number }, null]
  cancel_auction: [{ p_auction: string }, null]
  get_market: [Record<string, never>, Market]
  create_offer: [{ p_player: string; p_give: readonly string[]; p_want: readonly string[] }, null]
  answer_offer: [{ p_offer: string; p_accept: boolean }, null]
  cancel_offer: [{ p_offer: string }, null]
  get_offers: [Record<string, never>, readonly Offer[]]
  start_fight: [{ p_stage: number | null }, FightStart]
  finish_fight: [{ p_fight: string; p_won: boolean }, FightReward]
  get_ranking: [Record<string, never>, Ranking]
  view_player: [{ p_name: string }, OtherPlayer]
}
