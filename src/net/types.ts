import type { CupPrize } from '@/data/cup'
import type { EditionId } from '@/data/editions'
import type { PackRef } from '@/data/packs'
import type { CosmeticKind, Look } from '@/data/cosmetics'
import type { KitId } from '@/data/kits'
import type { MedalStat } from '@/data/medals'
import type { Perks, PerkId } from '@/data/prestige'
import type { SlotId } from '@/data/slots'
import type { RobotSnapshot } from '@/game/snapshot'

/** Tipos que formam a coleção: rendem, vão no robô e podem ser desejados. */
export type CardKind = 'piloto' | 'peca' | 'arma'
export type ItemKind = CardKind | 'coringa'

/** Item da coleção. `ref` é o id do piloto no AniList, "set:encaixe" da peça, o id da arma ou, no coringa, "coringa" ou a especial que ele faz. */
export interface Item {
  readonly id: string
  readonly kind: ItemKind
  readonly ref: string
  readonly level: number
  /** % a mais, dos palpites (só arma) e dos kits: força da arma, casco do tronco ou fusão da cabeça. */
  readonly tune?: number
  /** Carta brilhante: arte laminada e renda maior. Ausente no modo visitante, que não abre pacotes. */
  readonly special?: boolean
  /** Carta especial, feita com coringa: não mostra nível. `level` guarda a força dela na luta. */
  readonly edition?: EditionId | null
  /** Item inicial ou de prêmio: não pode ser vendido nem trocado. */
  readonly bound: boolean
  /** Travado: ninguém pode pedir em troca, e não entra em fusão. */
  readonly locked: boolean
  readonly busy: 'leilao' | 'robo' | 'bico' | 'posto' | null
  /** Voltou de um posto há pouco: até esta hora não vai a outro. */
  readonly restUntil?: number | null
}

/** O que se mostra de uma carta que não é sua. */
export type Card = Pick<Item, 'kind' | 'ref' | 'level' | 'special' | 'edition' | 'tune'>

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
  /** Ciclos à espera: cada um rendeu uma caixa. */
  readonly boxes: number
  /** Pacotes seguidos sem coringa de especial. */
  readonly pity: number
  /** Vitórias seguidas no ranking, o recorde e as coroas guardadas. */
  readonly streak: number
  readonly bestStreak: number
  readonly crowns: number
}

export type SlotItems = Readonly<Record<SlotId, { readonly pilot: string; readonly part: string; readonly weapon?: string }>>

/** Resumo leve do que pode mudar por causa dos outros. */
export interface Pulse {
  readonly notices: number
  readonly lastNotice: number
  /** Propostas abertas que chegaram e que foram mandadas. */
  readonly received: number
  readonly sent: number
  readonly trades: string
  readonly social: number
}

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
  /** Avisos não lidos. */
  readonly notices: number
  /** Mensagens não lidas e pedidos de amizade. */
  readonly social: number
  readonly wishes: readonly CardRef[]
  readonly gigs: readonly Gig[]
  readonly posts: readonly PostState[]
  /** Votações do comitê abertas em que o jogador ainda não votou. */
  readonly committee: number
  /** O que o robô parado ganhou neste ciclo de quem lutou contra ele e perdeu. */
  readonly defense: { readonly count: number; readonly coins: number }
  readonly cupRunsLeft: number
  readonly prestige: Prestige
  /** Kits de ferramentas guardados e quantos ainda dá para comprar hoje. */
  readonly kits: Partial<Readonly<Record<KitId, number>>>
  readonly kitsLeft: number
  readonly guessesLeft: number
}

export interface Prestige {
  /** Quantas vezes a campanha recomeçou. */
  readonly level: number
  /** Pontos livres para a árvore. */
  readonly points: number
  readonly perks: Perks
}

export interface PostState {
  readonly post: string
  /** O da carta mais fraca de lá. Vazio, fica no que estava. */
  readonly level: number
  readonly points: number
  /** Pontos da barra cheia neste nível. */
  readonly goal: number
  /** Pontos por ciclo com quem está lá agora. */
  readonly rate: number
  /** Lugar (de 1 a 4) e o id da carta. */
  readonly crew: Readonly<Record<string, string>>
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
  readonly createdAt: number
  /** Você já deu lance aqui, mesmo que tenha sido coberto. */
  readonly joined: boolean
  /** Teto do seu lance automático. */
  readonly auto: number | null
  readonly bidCount: number
  /** Os três últimos, do mais novo para o mais antigo. */
  readonly bids: readonly { readonly name: string; readonly amount: number; readonly auto: boolean; readonly at: number }[]
}

export interface Bidding {
  readonly leading: boolean
  readonly price: number
}

export interface Ledger {
  readonly bought: number
  readonly spent: number
  readonly sold: number
  readonly earned: number
  readonly fees: number
  readonly entries: readonly { readonly id: string; readonly item: Card; readonly sold: boolean; readonly other: string; readonly price: number; readonly fee: number; readonly at: number }[]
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
  readonly sticker: string | null
  readonly reply: string | null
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
  /** Só nas lutas do campeonato. */
  readonly cup?: CupRound
}

export interface FightReward {
  readonly coins: number
  readonly trophies: number
  readonly items: readonly Item[]
  readonly streak?: number
  /** Esta vitória completou uma série e deu uma coroa. */
  readonly crown?: boolean
  /** Kit da primeira vitória numa fase da campanha. */
  readonly kit?: KitId
  readonly cup?: CupResult
}

/** O próximo rival do ranking. */
export interface Rival {
  readonly name: string
  readonly npc: number | null
  readonly trophies: number
  readonly robot: RobotSnapshot
}

export interface CupRound {
  readonly league: number
  readonly round: number
  readonly rounds: number
}

export interface CupResult {
  readonly league: number
  /** Vitórias da sequência, já com esta. */
  readonly run: number
  readonly rounds: number
  readonly over: boolean
  readonly promoted: boolean
  readonly prize: readonly CupPrize[]
}

export interface Cup {
  readonly league: number
  readonly run: number
  readonly best: number
  readonly champion: boolean
  readonly runsLeft: number
  readonly renewsAt: number
  readonly endsAt: number
  readonly table: readonly { readonly name: string; readonly league: number; readonly best: number; readonly champion: boolean; readonly mine: boolean }[]
}

/** Lado de um palpite: robô de um jogador ou de uma liga do campeonato. */
export interface GuessSide {
  readonly robot: RobotSnapshot
  readonly player?: string
  readonly league?: number
  readonly round?: number
}

export type Side = 'a' | 'b'

export interface Guess {
  readonly left: number
  readonly guess: {
    readonly id: string
    readonly a: GuessSide
    readonly b: GuessSide
    /** Já escolhidos, se a página fechou antes do fim da luta. */
    readonly pick: Side | null
    readonly item: string | null
    readonly seed: number | null
    readonly version: number
  } | null
}

export interface GuessResult {
  readonly right: boolean
  readonly bonus: number
  readonly tune: number | null
}

export interface RankedPlayer {
  readonly position: number
  readonly name: string
  readonly trophies: number
  readonly wins: number
  readonly losses: number
  readonly mine: boolean
  readonly look: Look
  readonly prestige: number
  readonly robot: RobotSnapshot | null
}

export interface FeedEntry {
  readonly kind: 'pacote' | 'lendario' | 'fusao' | 'especial' | 'leilao' | 'troca' | 'roleta' | 'comite' | 'campeonato' | 'prestigio'
  readonly player: string
  readonly data: Readonly<Record<string, unknown>>
  readonly at: number
}

export interface Ranking {
  readonly players: readonly RankedPlayer[]
  /** Você e os dois de cada lado. */
  readonly near: readonly RankedPlayer[]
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

export interface Notice {
  readonly id: number
  readonly kind: string
  readonly data: Readonly<Record<string, unknown>>
  readonly read: boolean
  readonly at: number
}

export interface Bazaar {
  readonly cycle: number
  readonly endsAt: number
  readonly offers: readonly { readonly slot: number; readonly price: number; readonly item: Card; readonly sold: boolean }[]
}

export type BlockId = 'vitrine' | 'robo' | 'medalhas' | 'numeros'

export interface Profile {
  readonly name: string
  readonly mine: boolean
  readonly bio: string
  readonly look: Look
  readonly blocks: readonly BlockId[]
  readonly since: number
  readonly seenAt: number
  readonly trophies: number
  readonly wins: number
  readonly losses: number
  readonly position: number
  readonly income: number
  readonly packs: number
  readonly robot: RobotSnapshot | null
  readonly showcase: readonly Item[]
  readonly stats: Readonly<Record<MedalStat, number>>
  readonly medals: readonly { readonly id: string; readonly at: number }[]
  readonly cosmetics: readonly string[]
}

export interface Friend {
  readonly name: string
  readonly look: Look
  readonly trophies: number
  readonly seenAt: number
  readonly unread: number
  readonly last: Omit<Message, 'id'> | null
}

export interface Friends {
  readonly friends: readonly Friend[]
  readonly incoming: readonly string[]
  readonly outgoing: readonly string[]
  readonly blocked: readonly string[]
}

export interface Message {
  readonly id: number
  readonly mine: boolean
  readonly body: string
  readonly sticker: string | null
  readonly at: number
}

export type VoteChoice = 'sim' | 'nao' | 'abster'

export interface Proposal {
  readonly id: number
  /** Personagem de src/data/candidates. */
  readonly candidate: number
  readonly status: 'aberta' | 'aprovada' | 'recusada'
  readonly author: string
  readonly mine: boolean
  readonly createdAt: number
  readonly closesAt: number
  readonly closedAt: number | null
  /** Votos já com o peso: o de quem está na mesa vale 2. */
  readonly yes: number
  readonly no: number
  readonly abstain: number
  readonly choice: VoteChoice | null
  readonly seats: readonly { readonly name: string; readonly look: Look; readonly mine: boolean; readonly voted: boolean }[]
  readonly reactions: Readonly<Record<string, number>>
  readonly reaction: string | null
}

export interface Committee {
  /** Votos que decidem na hora. */
  readonly needed: number
  readonly suggestionsLeft: number
  readonly paidLeft: number
  readonly proposals: readonly Proposal[]
}

/** Funções do banco que o navegador pode chamar: argumentos e resposta. */
export interface Rpc {
  start_game: [{ p_name: string }, GameState]
  get_state: [Record<string, never>, GameState | null]
  get_pulse: [Record<string, never>, Pulse]
  claim_cycle: [Record<string, never>, { readonly coins: number; readonly boxes: number }]
  buy_packs: [{ p_kind: PackRef['kind']; p_pack: PackRef['pack']; p_count: number }, null]
  open_packs: [{ p_packs: readonly PackRef[] }, { readonly packs: readonly OpenedPack[] }]
  fuse: [{ p_items: readonly string[] }, Drawn]
  /** p_skip: cartas que ficam de fora, como "piloto:17". */
  fuse_all: [{ p_skip: readonly string[]; p_mix: boolean }, Drawn & { readonly count: number }]
  spin_wheel: [Record<string, never>, Drawn & { readonly prize: string }]
  set_lock: [{ p_item: string; p_locked: boolean }, null]
  set_wish: [{ p_kind: CardKind; p_ref: string; p_on: boolean }, null]
  get_card: [{ p_kind: CardKind; p_ref: string }, CardInfo]
  start_gig: [{ p_job: string; p_items: readonly string[] }, null]
  finish_gig: [{ p_gig: string }, Drawn & { readonly coins: number }]
  cancel_gig: [{ p_gig: string }, null]
  save_robot: [{ p_name: string; p_slots: SlotItems }, RobotSnapshot]
  create_auction: [{ p_item: string; p_price: number; p_hours: number }, null]
  place_bid: [{ p_auction: string; p_amount: number }, Bidding]
  set_auto_bid: [{ p_auction: string; p_max: number | null }, Bidding]
  get_ledger: [Record<string, never>, Ledger]
  cancel_auction: [{ p_auction: string }, null]
  get_market: [Record<string, never>, Market]
  create_offer: [{ p_player: string; p_give: readonly string[]; p_want: readonly string[]; p_sticker: string | null }, null]
  answer_offer: [{ p_offer: string; p_accept: boolean; p_sticker: string | null }, null]
  cancel_offer: [{ p_offer: string }, null]
  counter_offer: [{ p_offer: string; p_give: readonly string[]; p_want: readonly string[]; p_sticker: string | null }, null]
  get_offers: [Record<string, never>, readonly Offer[]]
  start_fight: [{ p_stage: number | null }, FightStart]
  finish_fight: [{ p_fight: string; p_won: boolean }, FightReward]
  get_rival: [Record<string, never>, Rival]
  skip_rival: [Record<string, never>, Rival]
  get_cup: [Record<string, never>, Cup]
  start_cup: [Record<string, never>, FightStart]
  get_guess: [Record<string, never>, Guess]
  place_guess: [{ p_guess: string; p_item: string; p_pick: Side }, { readonly seed: number; readonly version: number }]
  finish_guess: [{ p_guess: string; p_winner: Side }, GuessResult]
  buy_kits: [{ p_kit: KitId; p_count: number }, null]
  use_kits: [{ p_item: string; p_count: number }, { readonly tune: number; readonly used: number }]
  start_prestige: [Record<string, never>, { readonly level: number }]
  add_perk: [{ p_perk: PerkId }, null]
  reset_perks: [Record<string, never>, null]
  get_ranking: [Record<string, never>, Ranking]
  view_player: [{ p_name: string }, OtherPlayer]
  get_notices: [Record<string, never>, readonly Notice[]]
  read_notices: [{ p_until: number }, null]
  get_feed: [Record<string, never>, readonly FeedEntry[]]
  set_post: [{ p_post: string; p_slot: number; p_item: string | null }, null]
  claim_post: [{ p_post: string }, Drawn & { readonly count: number }]
  get_bazaar: [Record<string, never>, Bazaar]
  buy_bazaar: [{ p_cycle: number; p_slot: number }, Drawn]
  get_profile: [{ p_name: string | null }, Profile]
  save_profile: [{ p_bio: string; p_showcase: readonly string[]; p_blocks: readonly BlockId[] }, null]
  buy_cosmetic: [{ p_id: string }, null]
  set_look: [{ p_kind: CosmeticKind; p_id: string | null }, null]
  ask_friend: [{ p_name: string }, null]
  answer_friend: [{ p_name: string; p_accept: boolean }, null]
  drop_friend: [{ p_name: string }, null]
  block_player: [{ p_name: string; p_on: boolean }, null]
  get_friends: [Record<string, never>, Friends]
  get_chat: [{ p_name: string }, readonly Message[]]
  send_message: [{ p_name: string; p_body: string; p_sticker: string | null }, null]
  get_proposals: [Record<string, never>, Committee]
  suggest_candidate: [{ p_candidate: number }, { readonly id: number }]
  vote_proposal: [{ p_proposal: number; p_choice: VoteChoice }, { readonly coins: number; readonly status: Proposal['status'] }]
  react_proposal: [{ p_proposal: number; p_sticker: string | null }, null]
}
