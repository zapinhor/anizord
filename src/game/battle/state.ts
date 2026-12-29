import { BATTLE, HULL } from '@/data/balance'
import type { SlotId } from '@/data/slots'
import type { WeaponInfo } from '@/data/weapons'
import type { CombatProfile } from '../profile'
import type { Rng } from '../rng'
import type { ArmedWeapon } from '../weapons'
import type { BattleEvent, Side, Source } from './events'

/** Acerto a caminho: golpe descendo, volta da corrente ou projétil no ar. */
export interface Pending {
  readonly tick: number
  /** Projétil que já saiu: não some se quem atirou for atordoado. */
  readonly loose: boolean
}

export interface ArmState {
  readonly weapon: ArmedWeapon
  /** Segundos até o próximo uso. */
  clock: number
  pending: Pending[]
  /** Quanto o escudo ainda aguenta. 0 quando não é escudo ou já quebrou. */
  shield: number
}

export interface Timed {
  amount: number
  untilTick: number
}

export interface Curse {
  readonly source: Source
  damageLeft: number
  pulsesLeft: number
}

export type TimedKind = 'guard' | 'weaken' | 'chill' | 'blind'

export interface Fighter {
  readonly side: Side
  readonly profile: CombatProfile
  readonly arms: readonly ArmState[]
  x: number
  /** Última velocidade informada em um evento move. */
  v: number
  /** Empurrão ou puxão em andamento, em metros por segundo. */
  slide: { v: number; untilTick: number }
  hp: number
  fusion: number
  /** Passo em que o Golpe Fusão acerta, ou null. */
  fusionAt: number | null
  curses: Curse[]
  readonly timed: Readonly<Record<TimedKind, Timed>>
  stunUntil: number
  /** De costas no chão até este passo. */
  toppledUntil: number
  /** Pulsos já levados da prensa. */
  crushed: number
  glitch: { slot: SlotId; untilTick: number }
  readonly perk: { damage: number; haste: number; reduction: number; dodge: number }
}

export interface Battle {
  tick: number
  readonly rng: Rng
  readonly events: BattleEvent[]
  halfWidth: number
  /** Os robôs estavam encostados no passo anterior. */
  touching: boolean
  readonly fighters: Readonly<Record<Side, Fighter>>
}

const NEVER = -1

const firstUse = ({ first, every, motion }: WeaponInfo): number => first ?? (motion === 'tiro' || motion === 'feixe' ? every * 0.35 : 0)

export function createFighter(side: Side, profile: CombatProfile): Fighter {
  const idle = (): Timed => ({ amount: 0, untilTick: NEVER })
  return {
    side,
    profile,
    arms: profile.weapons.map((weapon) => ({ weapon, clock: firstUse(weapon.info), pending: [], shield: (weapon.info.shield?.hp ?? 0) * weapon.power * HULL })),
    x: (side === 'a' ? -1 : 1) * (BATTLE.startGap / 2),
    v: 0,
    slide: { v: 0, untilTick: NEVER },
    hp: profile.maxHp,
    fusion: 0,
    fusionAt: null,
    curses: [],
    timed: { guard: idle(), weaken: idle(), chill: idle(), blind: idle() },
    stunUntil: NEVER,
    toppledUntil: NEVER,
    crushed: 0,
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

/** De costas no chão: não anda, e só parte das armas funciona. */
export function isToppled(battle: Battle, fighter: Fighter): boolean {
  return battle.tick < fighter.toppledUntil
}

/** A peça está travada por briga de rivais? */
export function isGlitched(battle: Battle, fighter: Fighter, slot: SlotId): boolean {
  return fighter.glitch.slot === slot && battle.tick < fighter.glitch.untilTick
}

export function shownHp(fighter: Fighter): number {
  return Math.max(0, fighter.hp)
}
