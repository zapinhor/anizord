import { BATTLE, FUSION, RIVALRY } from '@/data/balance'
import type { Source } from './events'
import {
  activeAmount,
  isGlitched,
  isStunned,
  rivalOf,
  shownHp,
  ticks,
  type Battle,
  type Fighter,
  type Timed,
} from './state'

export function addCharge(battle: Battle, fighter: Fighter, points: number): void {
  if (points <= 0 || fighter.fusion >= FUSION.full) return
  fighter.fusion = Math.min(FUSION.full, fighter.fusion + points * fighter.profile.fusionRate)
  battle.events.push({ tick: battle.tick, type: 'charge', side: fighter.side, value: fighter.fusion })
}

export function heal(battle: Battle, fighter: Fighter, source: Source, rawAmount: number): void {
  if (fighter.hp <= 0) return
  const amount = Math.min(Math.round(rawAmount), fighter.profile.maxHp - fighter.hp)
  if (amount <= 0) return
  fighter.hp += amount
  battle.events.push({ tick: battle.tick, type: 'heal', side: fighter.side, source, amount, hp: fighter.hp })
}

export function applyTimed(
  battle: Battle,
  fighter: Fighter,
  kind: 'guard' | 'haste' | 'weaken',
  amount: number,
  seconds: number,
): void {
  const effect: Timed = fighter[kind]
  // Um efeito mais fraco nunca substitui um mais forte que ainda está valendo.
  effect.amount = Math.max(amount, activeAmount(battle, effect))
  effect.untilTick = Math.max(effect.untilTick, battle.tick + ticks(seconds))
  const status = { guard: 'protegido', haste: 'acelerado', weaken: 'enfraquecido' } as const
  battle.events.push({
    tick: battle.tick,
    type: 'status',
    side: fighter.side,
    status: status[kind],
    untilTick: effect.untilTick,
  })
}

/** Atordoa e cancela o golpe que estava sendo preparado. */
export function stun(battle: Battle, fighter: Fighter, seconds: number): void {
  fighter.stunUntil = Math.max(fighter.stunUntil, battle.tick + ticks(seconds))
  // A fusão já gastou a barra inteira: ela não pode ser cancelada.
  if (fighter.action?.kind !== 'fusao') fighter.action = null
  battle.events.push({
    tick: battle.tick,
    type: 'status',
    side: fighter.side,
    status: 'atordoado',
    untilTick: fighter.stunUntil,
  })
}

/** Dano do atacante antes das defesas do alvo. */
export function outgoing(battle: Battle, attacker: Fighter, base: number): number {
  const weakened = 1 - activeAmount(battle, attacker.weaken)
  return base * (attacker.profile.damage + attacker.perk.damage) * weakened
}

function incomingFactor(battle: Battle, target: Fighter): number {
  const reduction = target.profile.reduction + target.perk.reduction + activeAmount(battle, target.guard)
  const exposed = isGlitched(battle, target, 'tronco') ? 1 + RIVALRY.torsoExtraDamage : 1
  return (1 - Math.min(BATTLE.maxReduction, reduction)) * exposed
}

function chargeFromDamage(battle: Battle, attacker: Fighter, target: Fighter, source: Source, damage: number): void {
  const share = damage / target.profile.maxHp
  if (source !== 'fusao') addCharge(battle, attacker, share * FUSION.chargeDealt)
  addCharge(battle, target, share * FUSION.chargeTaken)
}

/** Aplica um acerto direto, com escudo e efeitos do escudo. Devolve o dano final. */
export function strike(battle: Battle, attacker: Fighter, source: Source, base: number): number {
  const target = rivalOf(battle, attacker)
  const spread = battle.rng.range(1 - BATTLE.damageSpread, 1 + BATTLE.damageSpread)
  const full = outgoing(battle, attacker, base) * spread * incomingFactor(battle, target)

  const { left, quality } = target.profile
  const canBlock = left.kind === 'escudo' && !isGlitched(battle, target, 'bracoEsquerdo') && !isStunned(battle, target)
  const blocked = canBlock && battle.rng.chance(left.shield.chance * quality.bracoEsquerdo)
  const stopped = blocked && left.kind === 'escudo' ? full * left.shield.block : 0

  const damage = Math.max(1, Math.round(full - stopped))
  target.hp -= damage
  battle.events.push({
    tick: battle.tick,
    type: 'hit',
    side: attacker.side,
    source,
    damage,
    blocked,
    hp: shownHp(target),
  })
  chargeFromDamage(battle, attacker, target, source, damage)

  if (blocked && left.kind === 'escudo') {
    const reflected = Math.round(stopped * (left.shield.reflect ?? 0))
    if (reflected > 0) {
      attacker.hp -= reflected
      battle.events.push({
        tick: battle.tick,
        type: 'hit',
        side: target.side,
        source: 'bracoEsquerdo',
        damage: reflected,
        blocked: false,
        hp: shownHp(attacker),
      })
      chargeFromDamage(battle, target, attacker, 'bracoEsquerdo', reflected)
    }
    heal(battle, target, 'bracoEsquerdo', stopped * (left.shield.recycle ?? 0))
  }
  return damage
}

/** Deixa uma maldição no alvo. O total é fechado na hora, em pontos inteiros. */
export function addCurse(battle: Battle, attacker: Fighter, source: Source, base: number, seconds: number): void {
  const target = rivalOf(battle, attacker)
  const damageLeft = Math.round(outgoing(battle, attacker, base) * incomingFactor(battle, target))
  if (damageLeft <= 0) return
  target.curses.push({ source, damageLeft, pulsesLeft: Math.max(1, Math.round(seconds / BATTLE.pulseSeconds)) })
}

/** Um pulso de dano contínuo, com um evento por peça de origem. */
export function pulseCurses(battle: Battle, target: Fighter): void {
  const bySource = new Map<Source, number>()
  for (const curse of target.curses) {
    const damage = Math.round(curse.damageLeft / curse.pulsesLeft)
    curse.damageLeft -= damage
    curse.pulsesLeft -= 1
    bySource.set(curse.source, (bySource.get(curse.source) ?? 0) + damage)
  }
  target.curses = target.curses.filter((curse) => curse.pulsesLeft > 0)
  for (const [source, damage] of bySource) {
    if (damage <= 0) continue
    target.hp -= damage
    battle.events.push({ tick: battle.tick, type: 'curse', side: target.side, source, damage, hp: shownHp(target) })
    chargeFromDamage(battle, rivalOf(battle, target), target, source, damage)
  }
}
