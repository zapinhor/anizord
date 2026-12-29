import { BATTLE, RIVALRY, SHRINK } from '@/data/balance'
import { CHAOS_PERKS } from '@/data/moves'
import { buildProfile } from '../profile'
import { requireCrew, type RobotBuild } from '../robot'
import { createRng } from '../rng'
import { chooseAction, resolveAction } from './actions'
import { heal, pulseCurses } from './effects'
import type { BattleEvent, EndReason, Side } from './events'
import { moveFighters } from './movement'
import {
  activeAmount,
  createFighter,
  isGlitched,
  shownHp,
  ticks,
  type Battle,
  type CooldownSlot,
  type Fighter,
} from './state'

const MAX_TICKS = ticks(BATTLE.maxSeconds)
const PULSE_TICKS = ticks(BATTLE.pulseSeconds)
const REGEN_TICKS = ticks(1)
const SHRINK_START = ticks(SHRINK.startSeconds)
const SHRINK_TICKS = ticks(SHRINK.closeSeconds)
const RIVALRY_TICKS = ticks(RIVALRY.checkSeconds)

function rollChaosPerk(battle: Battle, fighter: Fighter): void {
  if (!fighter.profile.chaosPerk) return
  const perk = battle.rng.pick(CHAOS_PERKS)
  const field = { dano: 'damage', turbo: 'haste', casco: 'reduction', esquiva: 'dodge' } as const
  fighter.perk[field[perk.id]] = perk.amount
  battle.events.push({ tick: battle.tick, type: 'chaos', side: fighter.side, source: 'tronco', label: perk.label })
}

function rollRivalry(battle: Battle, fighter: Fighter): void {
  const { rivalries } = fighter.profile
  if (rivalries.length === 0 || !battle.rng.chance(RIVALRY.chance)) return
  const rivalry = battle.rng.pick(rivalries)
  const slot = battle.rng.pick(rivalry.slots)
  const untilTick = battle.tick + ticks(RIVALRY.failSeconds)
  fighter.glitch = { slot, untilTick }
  // A peça que falhou larga o golpe que estava preparando.
  const { action } = fighter
  const usedSlot = action?.kind === 'ataque' ? action.source : action?.kind === 'especial' ? 'cabeca' : null
  if (usedSlot === slot) fighter.action = null
  battle.events.push({
    tick: battle.tick,
    type: 'glitch',
    side: fighter.side,
    slot,
    line: battle.rng.pick(rivalry.lines),
    untilTick,
  })
}

function coolDown(battle: Battle, fighter: Fighter): void {
  const rate = fighter.profile.haste + fighter.perk.haste + activeAmount(battle, fighter.haste)
  for (const slot of Object.keys(fighter.cooldown) as CooldownSlot[]) {
    // Peça travada por rivais não recarrega.
    if (!isGlitched(battle, fighter, slot)) {
      fighter.cooldown[slot] = Math.max(0, fighter.cooldown[slot] - rate / BATTLE.ticksPerSecond)
    }
  }
}

/** Depois dos 20 s as paredes fecham, e cada pulso machuca mais que o anterior. */
function shrinkArena(battle: Battle, order: readonly Fighter[]): void {
  const elapsed = battle.tick - SHRINK_START
  if (elapsed < 0) return
  if (elapsed === 0) {
    battle.events.push({
      tick: battle.tick,
      type: 'shrink',
      toHalfWidth: SHRINK.minHalfWidth,
      untilTick: battle.tick + SHRINK_TICKS,
    })
  }
  const progress = Math.min(1, elapsed / SHRINK_TICKS)
  battle.halfWidth = BATTLE.arenaHalfWidth + (SHRINK.minHalfWidth - BATTLE.arenaHalfWidth) * progress

  if (elapsed > 0 && elapsed % PULSE_TICKS === 0) {
    const share = SHRINK.damageStep * (elapsed / PULSE_TICKS)
    for (const fighter of order) {
      const damage = Math.max(1, Math.round(fighter.profile.maxHp * share))
      fighter.hp -= damage
      battle.events.push({ tick: battle.tick, type: 'arena', side: fighter.side, damage, hp: shownHp(fighter) })
    }
  }
}

function pickWinner(battle: Battle): Side {
  const { a, b } = battle.fighters
  // Se os dois caem juntos, vence quem passou menos do zero.
  const difference = a.hp / a.profile.maxHp - b.hp / b.profile.maxHp
  if (difference !== 0) return difference > 0 ? 'a' : 'b'
  return battle.rng.chance(0.5) ? 'a' : 'b'
}

function endReason(battle: Battle): EndReason | null {
  const { a, b } = battle.fighters
  if (a.hp <= 0 || b.hp <= 0) {
    const fatal = battle.events.find((event) => 'hp' in event && event.hp === 0)
    return fatal?.type === 'arena' ? 'arena' : 'nocaute'
  }
  return battle.tick >= MAX_TICKS ? 'tempo' : null
}

function step(battle: Battle): void {
  const { a, b } = battle.fighters
  // Alterna quem é processado primeiro, para nenhum lado ter vantagem fixa.
  const order = battle.tick % 2 === 0 ? [a, b] : [b, a]

  // O movimento vem primeiro: ele cobre o trecho entre o passo anterior e este.
  moveFighters(battle)
  if (battle.tick % PULSE_TICKS === 0) for (const fighter of order) pulseCurses(battle, fighter)
  if (battle.tick % REGEN_TICKS === 0) {
    for (const fighter of order) {
      const { regen, maxHp, quality } = fighter.profile
      if (regen > 0) heal(battle, fighter, 'tronco', regen * quality.tronco * maxHp)
    }
  }
  if (battle.tick % RIVALRY_TICKS === 0) for (const fighter of order) rollRivalry(battle, fighter)
  shrinkArena(battle, order)
  for (const fighter of order) resolveAction(battle, fighter)
  if (a.hp <= 0 || b.hp <= 0) return
  for (const fighter of order) {
    coolDown(battle, fighter)
    chooseAction(battle, fighter)
  }
}

/**
 * Simula a luta inteira e devolve os eventos em ordem. Mesmos robôs e mesma
 * seed dão sempre a mesma lista. Lança erro se algum robô não puder lutar.
 */
export function simulateBattle(a: RobotBuild, b: RobotBuild, seed: number): BattleEvent[] {
  requireCrew(a)
  requireCrew(b)
  const battle: Battle = {
    tick: 0,
    rng: createRng(seed),
    events: [],
    halfWidth: BATTLE.arenaHalfWidth,
    fighters: {
      a: createFighter('a', buildProfile(a)),
      b: createFighter('b', buildProfile(b)),
    },
  }
  const robot = (build: RobotBuild, { profile, x }: Fighter) => ({
    name: build.name,
    pilots: { ...build.pilots },
    parts: build.parts,
    maxHp: profile.maxHp,
    x,
  })
  battle.events.push({
    tick: 0,
    type: 'start',
    seed,
    halfWidth: battle.halfWidth,
    robots: { a: robot(a, battle.fighters.a), b: robot(b, battle.fighters.b) },
  })
  rollChaosPerk(battle, battle.fighters.a)
  rollChaosPerk(battle, battle.fighters.b)

  let reason: EndReason | null = null
  while (!reason) {
    battle.tick += 1
    step(battle)
    reason = endReason(battle)
  }

  const { a: left, b: right } = battle.fighters
  battle.events.push({
    tick: battle.tick,
    type: 'end',
    winner: pickWinner(battle),
    reason,
    hp: { a: shownHp(left), b: shownHp(right) },
    x: { a: left.x, b: right.x },
  })
  return battle.events
}
