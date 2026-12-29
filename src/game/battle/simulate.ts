import { BATTLE, FUSION, HULL, RIVALRY, SHRINK } from '@/data/balance'
import { CHAOS_PERKS, FUSION_CURSE_SECONDS, FUSION_GUARD_SECONDS, FUSION_PARTS } from '@/data/moves'
import { buildProfile } from '../profile'
import { requireCrew, type RobotBuild } from '../robot'
import { createRng } from '../rng'
import { resolveArms, runArms } from './arms'
import { addCurse, applyTimed, heal, pulseCurses, strike } from './effects'
import type { BattleEvent, EndReason, Side } from './events'
import { isCornered, moveFighters } from './movement'
import { createFighter, isStunned, shownHp, ticks, type Battle, type Fighter } from './state'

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
  battle.events.push({ tick: battle.tick, type: 'chaos', side: fighter.side, label: perk.label })
}

function rollRivalry(battle: Battle, fighter: Fighter): void {
  const { rivalries } = fighter.profile
  if (rivalries.length === 0 || !battle.rng.chance(RIVALRY.chance)) return
  const rivalry = battle.rng.pick(rivalries)
  const slot = battle.rng.pick(rivalry.slots)
  const untilTick = battle.tick + ticks(RIVALRY.failSeconds)
  fighter.glitch = { slot, untilTick }
  // A arma que falhou larga o golpe que estava no meio.
  for (const arm of fighter.arms) if (arm.weapon.slot === slot) arm.pending = arm.pending.filter(({ loose }) => loose)
  battle.events.push({
    tick: battle.tick,
    type: 'glitch',
    side: fighter.side,
    slot,
    line: battle.rng.pick(rivalry.lines),
    untilTick,
  })
}

/** Barra cheia: prepara o Golpe Fusão e, quando chega a hora, soma o que cada piloto traz. Nunca erra e não pode ser cancelado. */
function runFusion(battle: Battle, fighter: Fighter): void {
  if (fighter.fusionAt === null) {
    if (fighter.fusion < FUSION.full || isStunned(battle, fighter)) return
    fighter.fusion = 0
    fighter.fusionAt = battle.tick + ticks(FUSION.windup)
    battle.events.push({ tick: battle.tick, type: 'charge', side: fighter.side, value: 0 })
    battle.events.push({ tick: battle.tick, type: 'windup', side: fighter.side, label: fighter.profile.fusionName, hitTick: fighter.fusionAt })
    return
  }
  if (battle.tick < fighter.fusionAt) return
  fighter.fusionAt = null
  const total = { damage: FUSION.baseDamage as number, curse: 0, heal: 0, guard: 0 }
  for (const classId of fighter.profile.fusionClasses) {
    const part = FUSION_PARTS[classId]
    total.damage += part.damage + (part.randomDamage ? battle.rng.range(0, part.randomDamage) : 0)
    total.curse += part.curse ?? 0
    total.heal += part.heal ?? 0
    total.guard += part.guard ?? 0
  }
  strike(battle, fighter, 'fusao', total.damage, { pierce: true })
  if (total.curse > 0) addCurse(battle, fighter, 'fusao', total.curse, FUSION_CURSE_SECONDS)
  if (total.heal > 0) heal(battle, fighter, 'fusao', (total.heal * fighter.profile.maxHp) / HULL)
  if (total.guard > 0) applyTimed(battle, fighter, 'guard', total.guard, FUSION_GUARD_SECONDS)
}

/** Depois de um tempo as prensas fecham e esmagam quem encosta nelas, cada vez mais forte. */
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
    for (const fighter of order) {
      // Só a prensa machuca: quem brigou longe da parede leva a melhor.
      if (!isCornered(battle, fighter)) continue
      const damage = Math.max(1, Math.round(fighter.profile.maxHp * (SHRINK.crush + SHRINK.crushStep * fighter.crushed)))
      fighter.crushed += 1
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
  // Sorteia quem é processado primeiro: armas iguais batem no mesmo passo, e um lado fixo levaria sempre a melhor.
  const order = battle.rng.chance(0.5) ? [a, b] : [b, a]

  // O movimento vem primeiro: ele cobre o trecho entre o passo anterior e este.
  moveFighters(battle)
  if (battle.tick % PULSE_TICKS === 0) for (const fighter of order) pulseCurses(battle, fighter)
  if (battle.tick % REGEN_TICKS === 0) {
    for (const fighter of order) {
      const { regen, maxHp, quality } = fighter.profile
      if (regen > 0) heal(battle, fighter, 'tronco', (regen * quality.tronco * maxHp) / HULL)
    }
  }
  if (battle.tick % RIVALRY_TICKS === 0) for (const fighter of order) rollRivalry(battle, fighter)
  shrinkArena(battle, order)
  for (const fighter of order) {
    resolveArms(battle, fighter)
    runFusion(battle, fighter)
  }
  if (a.hp <= 0 || b.hp <= 0) return
  for (const fighter of order) runArms(battle, fighter)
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
    touching: false,
    fighters: {
      a: createFighter('a', buildProfile(a)),
      b: createFighter('b', buildProfile(b)),
    },
  }
  const robot = (build: RobotBuild, { profile, x }: Fighter) => ({
    name: build.name,
    pilots: { ...build.pilots },
    parts: build.parts,
    weapons: build.weapons,
    maxHp: profile.maxHp,
    attack: profile.attack,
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
