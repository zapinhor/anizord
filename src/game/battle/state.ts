import { BATTLE } from '@/data/balance'
import type { AttackMove, SpecialMove } from '@/data/moves'
import type { SlotId } from '@/data/slots'
import type { CombatProfile } from '../profile'
import type { Rng } from '../rng'
import type { BattleEvent, Side, Source } from './events'

export type CooldownSlot = 'cabeca' | 'bracoDireito' | 'bracoEsquerdo'

export type AttackSpec = Omit<AttackMove, 'cooldown'>

/** Golpe já iniciado, esperando o momento de acertar. */
export type PendingAction = {
  nextTick: number
} & (
  | { readonly kind: 'ataque'; readonly source: SlotId; readonly move: AttackSpec; hitsLeft: number }
  | { readonly kind: 'especial'; readonly special: Exclude<SpecialMove, { kind: 'ataque' | 'caos' }> }
  | { readonly kind: 'fusao' }
)

export interface Timed {
  amount: number
  untilTick: number
}

export interface Curse {
  readonly source: Source
  damageLeft: number
  pulsesLeft: number
}

export interface Fighter {
  readonly side: Side
  readonly profile: CombatProfile
  x: number
  /** Última velocidade informada em um evento move. */
  v: number
  hp: number
  fusion: number
  readonly cooldown: Record<CooldownSlot, number>
  action: PendingAction | null
  curses: Curse[]
  guard: Timed
  haste: Timed
  weaken: Timed
  stunUntil: number
  glitch: { slot: SlotId; untilTick: number }
  readonly perk: { damage: number; haste: number; reduction: number; dodge: number }
}

export interface Battle {
  tick: number
  readonly rng: Rng
  readonly events: BattleEvent[]
  halfWidth: number
  readonly fighters: Readonly<Record<Side, Fighter>>
}

const NEVER = -1

export function createFighter(side: Side, profile: CombatProfile): Fighter {
  return {
    side,
    profile,
    x: (side === 'a' ? -1 : 1) * (BATTLE.startGap / 2),
    v: 0,
    hp: profile.maxHp,
    fusion: 0,
    cooldown: { cabeca: profile.specialRecharge * 0.6, bracoDireito: 0, bracoEsquerdo: 0.4 },
    action: null,
    curses: [],
    guard: { amount: 0, untilTick: NEVER },
    haste: { amount: 0, untilTick: NEVER },
    weaken: { amount: 0, untilTick: NEVER },
    stunUntil: NEVER,
    glitch: { slot: 'cabeca', untilTick: NEVER },
    perk: { damage: 0, haste: 0, reduction: 0, dodge: 0 },
  }
}

export function ticks(seconds: number): number {
  return Math.round(seconds * BATTLE.ticksPerSecond)
}

export function rivalOf(battle: Battle, fighter: Fighter): Fighter {
  return battle.fighters[fighter.side === 'a' ? 'b' : 'a']
}

export function gapOf(battle: Battle): number {
  return battle.fighters.b.x - battle.fighters.a.x
}

export function activeAmount(battle: Battle, effect: Timed): number {
  return battle.tick < effect.untilTick ? effect.amount : 0
}

export function isStunned(battle: Battle, fighter: Fighter): boolean {
  return battle.tick < fighter.stunUntil
}

/** A peça está travada por briga de rivais? */
export function isGlitched(battle: Battle, fighter: Fighter, slot: SlotId): boolean {
  return fighter.glitch.slot === slot && battle.tick < fighter.glitch.untilTick
}

export function shownHp(fighter: Fighter): number {
  return Math.max(0, fighter.hp)
}
