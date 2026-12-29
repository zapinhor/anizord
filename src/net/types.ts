import type { EditionId } from '@/data/editions'
import type { PackRef } from '@/data/packs'
import type { SlotId } from '@/data/slots'
import type { RobotSnapshot } from '@/game/snapshot'

/** Tipos que formam a coleção: rendem, vão no robô e podem ser desejados. */
export type CardKind = 'piloto' | 'peca'
export type ItemKind = CardKind | 'coringa'

/** Item da coleção. `ref` é o id do piloto no AniList, "set:encaixe" da peça ou, no coringa, "coringa" ou a especial que ele faz. */
export interface Item {
  readonly id: string
  readonly kind: ItemKind
  readonly ref: string
  readonly level: number
  /** Carta brilhante: arte laminada e renda maior. Ausente no modo visitante, que não abre pacotes. */
  readonly special?: boolean
  /** Carta especial, feita com coringa: não mostra nível. `level` guarda a força dela na luta. */
  readonly edition?: EditionId | null
  /** Item inicial ou de prêmio: não pode ser vendido nem trocado. */
  readonly bound: boolean
  /** Travado: ninguém pode pedir em troca, e não entra em fusão. */
  readonly locked: boolean
  readonly busy: 'leilao' | 'robo' | 'bico' | null
}

/** Carta sem dono definido: o que se deseja ou procura. */
export interface CardRef {
  readonly kind: CardKind
  readonly ref: string
}

export interface Gig {
  readonly id: string
  readonly job: string
  readonly level: number
  readonly endsAt: number
}

export interface CardInfo {
  readonly have: number
  readonly want: number
  readonly owners: readonly { readonly name: string; readonly level: number }[]
  readonly wishers: readonly string[]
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
  /** Caixas do ciclo guardadas. */
  readonly boxes: number
}

export type SlotItems = Readonly<Record<SlotId, { readonly pilot: string; readonly part: string }>>

export interface GameState {
  /** Segundos, no relógio do servidor. */
  readonly now: number
  readonly nextCycleAt: number
  readonly player: PlayerInfo
  readonly items: readonly Item[]
  readonly packs: readonly Stock[]
  readonly robot: { readonly name: string; readonly slots: Partial<SlotItems> }
  readonly campaign: readonly number[]
  readonly offersWaiting: number
  readonly wishes: readonly CardRef[]
  readonly gigs: readonly Gig[]
}

/** Universo ou caixa comprado e ainda fechado. */
export type Stock = PackRef & { readonly count: number }

export type OpenedPack = PackRef & Drawn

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
  readonly status: 'aberta' | 'aceita' | 'recusada' | 'cancelada' | 'vencida' | 'respondida'
  /** Resposta a uma proposta anterior. */
  readonly counter: boolean
  readonly valid: boolean
  readonly createdAt: number
  readonly expiresAt: number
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
  readonly kind: 'lendario' | 'fusao' | 'especial' | 'leilao' | 'troca'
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
  readonly wishes: readonly CardRef[]
}

/** Funções do banco que o navegador pode chamar: argumentos e resposta. */
export interface Rpc {
  start_game: [{ p_name: string }, GameState]
  get_state: [Record<string, never>, GameState | null]
  claim_cycle: [Record<string, never>, { coins: number }]
  buy_packs: [{ p_kind: PackRef['kind']; p_pack: PackRef['pack']; p_count: number }, null]
  open_packs: [{ p_packs: readonly PackRef[] }, { readonly packs: readonly OpenedPack[] }]
  fuse: [{ p_items: readonly string[] }, Drawn]
  fuse_all: [Record<string, never>, Drawn & { readonly count: number }]
  open_cycle_box: [Record<string, never>, Drawn]
  set_lock: [{ p_item: string; p_locked: boolean }, null]
  set_wish: [{ p_kind: CardKind; p_ref: string; p_on: boolean }, null]
  get_card: [{ p_kind: CardKind; p_ref: string }, CardInfo]
  start_gig: [{ p_job: string; p_items: readonly string[] }, null]
  finish_gig: [{ p_gig: string }, Drawn & { readonly coins: number }]
  cancel_gig: [{ p_gig: string }, null]
  save_robot: [{ p_name: string; p_slots: SlotItems }, RobotSnapshot]
  create_auction: [{ p_item: string; p_price: number; p_hours: number }, null]
  place_bid: [{ p_auction: string; p_amount: number }, null]
  cancel_auction: [{ p_auction: string }, null]
  get_market: [Record<string, never>, Market]
  create_offer: [{ p_player: string; p_give: readonly string[]; p_want: readonly string[] }, null]
  answer_offer: [{ p_offer: string; p_accept: boolean }, null]
  cancel_offer: [{ p_offer: string }, null]
  counter_offer: [{ p_offer: string; p_give: readonly string[]; p_want: readonly string[] }, null]
  get_offers: [Record<string, never>, readonly Offer[]]
  start_fight: [{ p_stage: number | null }, FightStart]
  finish_fight: [{ p_fight: string; p_won: boolean }, FightReward]
  get_ranking: [Record<string, never>, Ranking]
  view_player: [{ p_name: string }, OtherPlayer]
}
