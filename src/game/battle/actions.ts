import { BATTLE, FUSION, RIVALRY } from '@/data/balance'
import {
  CHAOS_OUTCOMES,
  FUSION_CURSE_SECONDS,
  FUSION_GUARD_SECONDS,
  FUSION_PARTS,
  SPECIAL,
  type SpecialMove,
} from '@/data/moves'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { addCurse, applyTimed, heal, strike, stun } from './effects'
import type { EvadeReason } from './events'
import {
  gapOf,
  isGlitched,
  isStunned,
  rivalOf,
  ticks,
  type AttackSpec,
  type Battle,
  type Fighter,
  type PendingAction,
} from './state'

const SUPPORT_WINDUP = 0.35
const SECONDS_BETWEEN_HITS = 0.15
/** Só vale a pena curar quando já falta vida. */
const HEAL_BELOW = 0.85

const BASIC_SPECIALS = Object.values(SPECIAL).filter(
  (special): special is Exclude<SpecialMove, { kind: 'caos' }> => special.kind !== 'caos',
)

function begin(battle: Battle, fighter: Fighter, source: SlotId | 'fusao', label: GameText, action: PendingAction): void {
  fighter.action = action
  battle.events.push({
    tick: battle.tick,
    type: 'windup',
    side: fighter.side,
    source,
    label,
    hitTick: action.nextTick,
  })
}

function beginAttack(battle: Battle, fighter: Fighter, source: SlotId, move: AttackSpec, label = move.label): void {
  const nextTick = battle.tick + ticks(move.windup)
  begin(battle, fighter, source, label, { kind: 'ataque', source, move, hitsLeft: move.hits ?? 1, nextTick })
}

function beginSpecial(battle: Battle, fighter: Fighter): void {
  const { special, specialRecharge } = fighter.profile
  fighter.cooldown.cabeca = specialRecharge
  const chosen = special.kind === 'caos' ? battle.rng.pick(BASIC_SPECIALS) : special
  const name = chosen.kind === 'ataque' ? chosen.move.label : chosen.label
  const label =
    special.kind === 'caos'
      ? { pt: `${special.label.pt}: ${name.pt}`, en: `${special.label.en}: ${name.en}` }
      : name
  if (chosen.kind === 'ataque') {
    beginAttack(battle, fighter, 'cabeca', chosen.move, label)
  } else {
    const nextTick = battle.tick + ticks(SUPPORT_WINDUP)
    begin(battle, fighter, 'cabeca', label, { kind: 'especial', special: chosen, nextTick })
  }
}

function specialIsUseful(fighter: Fighter, gap: number): boolean {
  const { special, maxHp } = fighter.profile
  if (special.kind === 'ataque') return gap <= special.move.range
  if (special.kind === 'cura') return fighter.hp < maxHp * HEAL_BELOW
  return true
}

/** Escolhe o próximo golpe: fusão, especial, braço direito e braço esquerdo. */
export function chooseAction(battle: Battle, fighter: Fighter): void {
  if (fighter.action || isStunned(battle, fighter)) return
  const { profile, cooldown } = fighter
  const gap = gapOf(battle)
  const ready = (slot: 'cabeca' | 'bracoDireito' | 'bracoEsquerdo') =>
    cooldown[slot] <= 0 && !isGlitched(battle, fighter, slot)

  if (fighter.fusion >= FUSION.full) {
    fighter.fusion = 0
    battle.events.push({ tick: battle.tick, type: 'charge', side: fighter.side, value: 0 })
    begin(battle, fighter, 'fusao', profile.fusionName, {
      kind: 'fusao',
      nextTick: battle.tick + ticks(FUSION.windup),
    })
  } else if (ready('cabeca') && specialIsUseful(fighter, gap)) {
    beginSpecial(battle, fighter)
  } else if (ready('bracoDireito') && gap <= profile.right.range) {
    cooldown.bracoDireito = profile.right.cooldown
    beginAttack(battle, fighter, 'bracoDireito', profile.right)
  } else if (profile.left.kind === 'arma' && ready('bracoEsquerdo') && gap <= profile.left.move.range) {
    cooldown.bracoEsquerdo = profile.left.move.cooldown
    beginAttack(battle, fighter, 'bracoEsquerdo', profile.left.move)
  }
}

function rollEvasion(battle: Battle, attacker: Fighter, move: AttackSpec): EvadeReason | null {
  if (gapOf(battle) > move.range + BATTLE.rangeSlack) return 'longe'
  const target = rivalOf(battle, attacker)
  const canDodge = !isStunned(battle, target) && !isGlitched(battle, target, 'pernas')
  const dodge = canDodge ? target.profile.dodge + target.perk.dodge : 0
  const blurred = isGlitched(battle, attacker, 'cabeca') ? RIVALRY.headAccuracyLoss : 0
  const accuracy = Math.min(1, attacker.profile.accuracy - blurred)

  const hitChance = Math.max(BATTLE.minHitChance, accuracy - dodge)
  const roll = battle.rng.next()
  if (roll < hitChance) return null
  return roll < hitChance + dodge ? 'esquivou' : 'errou'
}

function resolveAttack(battle: Battle, fighter: Fighter, source: SlotId, move: AttackSpec): void {
  const evasion = rollEvasion(battle, fighter, move)
  if (evasion) battle.events.push({ tick: battle.tick, type: 'evade', side: fighter.side, source, reason: evasion })
  if (evasion && !(move.area && evasion === 'esquivou')) return

  const outcome = move.chaos ? battle.rng.pick(CHAOS_OUTCOMES) : null
  if (outcome) battle.events.push({ tick: battle.tick, type: 'chaos', side: fighter.side, source, label: outcome.label })
  if (outcome?.stunSelf) stun(battle, fighter, outcome.stunSelf)

  const quality = fighter.profile.quality[source]
  const factor = quality * (evasion ? BATTLE.areaDodgedFactor : 1) * (outcome?.factor ?? 1)
  if (factor <= 0) return

  const target = rivalOf(battle, fighter)
  const damage = strike(battle, fighter, source, move.damage * factor)
  if (move.drain) heal(battle, fighter, source, damage * move.drain)
  if (move.curse) addCurse(battle, fighter, source, move.curse.damage * factor, move.curse.seconds)
  if (outcome?.curse) addCurse(battle, fighter, source, outcome.curse.damage * quality, outcome.curse.seconds)
  if (move.weaken) applyTimed(battle, target, 'weaken', move.weaken.amount, move.weaken.seconds)
  if (outcome?.stunTarget) stun(battle, target, outcome.stunTarget)

  const isClose = gapOf(battle) <= BATTLE.minGap * 2
  if (target.profile.thorns > 0 && isClose) {
    addCurse(battle, target, 'tronco', target.profile.thorns * target.profile.quality.tronco, 1)
  }
}

/** Soma o que cada piloto traz, conforme a classe. Nunca erra. */
function resolveFusion(battle: Battle, fighter: Fighter): void {
  const total = { damage: FUSION.baseDamage as number, curse: 0, heal: 0, guard: 0 }
  for (const classId of fighter.profile.fusionClasses) {
    const part = FUSION_PARTS[classId]
    total.damage += part.damage + (part.randomDamage ? battle.rng.range(0, part.randomDamage) : 0)
    total.curse += part.curse ?? 0
    total.heal += part.heal ?? 0
    total.guard += part.guard ?? 0
  }
  strike(battle, fighter, 'fusao', total.damage)
  if (total.curse > 0) addCurse(battle, fighter, 'fusao', total.curse, FUSION_CURSE_SECONDS)
  if (total.heal > 0) heal(battle, fighter, 'fusao', total.heal * fighter.profile.maxHp)
  if (total.guard > 0) applyTimed(battle, fighter, 'guard', total.guard, FUSION_GUARD_SECONDS)
}

/** Executa o golpe preparado quando chega a hora. */
export function resolveAction(battle: Battle, fighter: Fighter): void {
  const { action } = fighter
  if (!action || battle.tick < action.nextTick) return

  if (action.kind === 'ataque') {
    action.hitsLeft -= 1
    action.nextTick = battle.tick + ticks(SECONDS_BETWEEN_HITS)
    resolveAttack(battle, fighter, action.source, action.move)
    if (action.hitsLeft <= 0) fighter.action = null
    return
  }

  fighter.action = null
  if (action.kind === 'fusao') {
    resolveFusion(battle, fighter)
    return
  }
  const { special } = action
  const quality = fighter.profile.quality.cabeca
  if (special.kind === 'cura') heal(battle, fighter, 'cabeca', special.amount * quality * fighter.profile.maxHp)
  else applyTimed(battle, fighter, special.kind === 'turbo' ? 'haste' : 'guard', special.amount, special.seconds)
}
