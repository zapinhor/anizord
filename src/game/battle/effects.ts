import type { SlotId } from '@/data/slots'
import { BATTLE, FUSION, HULL, RIVALRY } from '@/data/balance'
import { worksToppled } from '@/data/weapons'
import type { Source, Status } from './events'
import { activeAmount, isGlitched, isStunned, isToppled, rivalOf, shownHp, ticks, type Battle, type Fighter, type TimedKind } from './state'

const STATUS_OF: Readonly<Record<TimedKind, Status>> = { guard: 'protegido', weaken: 'enfraquecido', chill: 'gelado', blind: 'cego' }

export function addCharge(battle: Battle, fighter: Fighter, points: number): void {
  if (points <= 0 || fighter.fusion >= FUSION.full || fighter.fusionAt !== null) return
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

export function applyTimed(battle: Battle, fighter: Fighter, kind: TimedKind, amount: number, seconds: number): void {
  const effect = fighter.timed[kind]
  const until = battle.tick + ticks(seconds)
  const running = battle.tick < effect.untilTick
  // Um efeito mais fraco nunca substitui um mais forte que ainda está valendo.
  effect.amount = Math.max(amount, activeAmount(battle, effect))
  effect.untilTick = Math.max(effect.untilTick, until)
  // Efeito renovado sem parar não enche a lista: um aviso a cada meio segundo basta.
  if (running && effect.untilTick - battle.tick < ticks(seconds) + 1 && battle.tick % ticks(0.5) !== 0 && seconds < 1) return
  battle.events.push({ tick: battle.tick, type: 'status', side: fighter.side, status: STATUS_OF[kind], untilTick: effect.untilTick })
}

/** Atordoa: nada funciona. Cancela os golpes no meio do caminho; o que já foi atirado continua voando. */
export function stun(battle: Battle, fighter: Fighter, seconds: number): void {
  const untilTick = battle.tick + ticks(seconds)
  if (untilTick <= fighter.stunUntil) return
  fighter.stunUntil = untilTick
  for (const arm of fighter.arms) arm.pending = arm.pending.filter(({ loose }) => loose)
  battle.events.push({ tick: battle.tick, type: 'status', side: fighter.side, status: 'atordoado', untilTick })
}

/** Joga de costas no chão. Quem gira ou lança por cima continua lutando dali mesmo. */
export function topple(battle: Battle, fighter: Fighter, seconds: number): void {
  if (fighter.profile.steady || isToppled(battle, fighter)) return
  fighter.toppledUntil = battle.tick + ticks(seconds)
  for (const arm of fighter.arms) if (!worksToppled(arm.weapon.info)) arm.pending = arm.pending.filter(({ loose }) => loose)
  battle.events.push({ tick: battle.tick, type: 'status', side: fighter.side, status: 'derrubado', untilTick: fighter.toppledUntil })
}

/** Dano do atacante antes das defesas do alvo. */
export function outgoing(battle: Battle, attacker: Fighter, base: number): number {
  const weakened = 1 - activeAmount(battle, attacker.timed.weaken)
  return base * (attacker.profile.damage + attacker.perk.damage) * weakened
}

function incomingFactor(battle: Battle, target: Fighter): number {
  const reduction = target.profile.reduction + target.perk.reduction + activeAmount(battle, target.timed.guard)
  const exposed = isGlitched(battle, target, 'tronco') ? 1 + RIVALRY.torsoExtraDamage : 1
  return (1 - Math.min(BATTLE.maxReduction, reduction)) * exposed
}

function chargeFromDamage(battle: Battle, attacker: Fighter, target: Fighter, source: Source, damage: number, bonus = 1): void {
  const share = (damage * HULL) / target.profile.maxHp
  if (source !== 'fusao') addCharge(battle, attacker, share * FUSION.chargeDealt * bonus)
  addCharge(battle, target, share * FUSION.chargeTaken)
}

/** Quanto do dano os escudos do alvo seguram. Escudo travado, ou de robô atordoado ou caído, não segura nada. */
function blockWithShields(battle: Battle, target: Fighter, full: number): { stopped: number; reflected: number; slot: SlotId } {
  let [stopped, reflected] = [0, 0]
  let slot: SlotId = 'tronco'
  if (isStunned(battle, target) || isToppled(battle, target)) return { stopped, reflected, slot }
  for (const arm of target.arms) {
    const { shield } = arm.weapon.info
    if (!shield || arm.shield <= 0 || isGlitched(battle, target, arm.weapon.slot)) continue
    const part = Math.min(arm.shield, (full - stopped) * shield.block)
    arm.shield -= part
    stopped += part
    if (shield.reflect) {
      reflected += part * shield.reflect
      slot = arm.weapon.slot
    }
    if (arm.shield <= 0) battle.events.push({ tick: battle.tick, type: 'break', side: target.side, slot: arm.weapon.slot })
  }
  return { stopped, reflected, slot }
}

export interface StrikeOptions {
  /** Passa por cima do escudo. */
  readonly pierce?: boolean
  /** Pegou de raspão. */
  readonly glance?: boolean
  /** Multiplica a barra de fusão que este acerto enche. */
  readonly charge?: number
}

/** Aplica um acerto direto, com os escudos do alvo. Devolve o dano final. */
export function strike(battle: Battle, attacker: Fighter, source: Source, base: number, { pierce = false, glance = false, charge = 1 }: StrikeOptions = {}): number {
  const target = rivalOf(battle, attacker)
  const spread = battle.rng.range(1 - BATTLE.damageSpread, 1 + BATTLE.damageSpread)
  const full = outgoing(battle, attacker, base) * spread * incomingFactor(battle, target)
  const { stopped, reflected, slot } = pierce ? { stopped: 0, reflected: 0, slot: 'tronco' as const } : blockWithShields(battle, target, full)

  const damage = Math.max(1, Math.round(full - stopped))
  target.hp -= damage
  battle.events.push({ tick: battle.tick, type: 'hit', side: attacker.side, source, damage, blocked: stopped > 0, glance, hp: shownHp(target) })
  chargeFromDamage(battle, attacker, target, source, damage, charge)

  const back = Math.round(reflected)
  if (back > 0) {
    attacker.hp -= back
    battle.events.push({ tick: battle.tick, type: 'hit', side: target.side, source: slot, damage: back, blocked: false, glance: true, hp: shownHp(attacker) })
    chargeFromDamage(battle, target, attacker, slot, back)
  }
  return damage
}

/** Deixa dano contínuo no alvo. O total é fechado na hora. */
export function addCurse(battle: Battle, attacker: Fighter, source: Source, base: number, seconds: number): void {
  const target = rivalOf(battle, attacker)
  const damageLeft = outgoing(battle, attacker, base) * incomingFactor(battle, target)
  if (damageLeft > 0) target.curses.push({ source, damageLeft, pulsesLeft: Math.max(1, Math.round(seconds / BATTLE.pulseSeconds)) })
}

/** Um pulso de dano contínuo, com um evento por arma de origem. */
export function pulseCurses(battle: Battle, target: Fighter): void {
  const bySource = new Map<Source, number>()
  for (const curse of target.curses) {
    const damage = curse.damageLeft / curse.pulsesLeft
    curse.damageLeft -= damage
    curse.pulsesLeft -= 1
    bySource.set(curse.source, (bySource.get(curse.source) ?? 0) + damage)
  }
  target.curses = target.curses.filter((curse) => curse.pulsesLeft > 0)
  for (const [source, exact] of bySource) {
    const damage = Math.round(exact)
    if (damage <= 0) continue
    target.hp -= damage
    battle.events.push({ tick: battle.tick, type: 'curse', side: target.side, source, damage, hp: shownHp(target) })
    chargeFromDamage(battle, rivalOf(battle, target), target, source, damage)
  }
}
