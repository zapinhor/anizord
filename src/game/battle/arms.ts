import { BATTLE, HULL, RIVALRY } from '@/data/balance'
import { worksToppled, type WeaponInfo, type WeaponMotion } from '@/data/weapons'
import type { EvadeReason } from './events'
import { addCurse, applyTimed, heal, strike, stun, topple } from './effects'
import { shove } from './movement'
import { activeAmount, gapOf, isGlitched, isStunned, isToppled, rivalOf, ticks, type ArmState, type Battle, type Fighter } from './state'

const SHOT_GAP = 0.09
const CURSE_SECONDS = 1.5
const isShot = (motion: WeaponMotion) => motion === 'tiro' || motion === 'arco'
/** Fere sem preparo nem aviso, enquanto o rival estiver ao alcance. */
const isSteady = (motion: WeaponMotion) => motion === 'contato' || motion === 'jato'

/** Quanto o relógio das armas anda neste passo. */
function paceOf(battle: Battle, fighter: Fighter): number {
  return Math.max(0.3, (fighter.profile.haste + fighter.perk.haste) * (1 - activeAmount(battle, fighter.timed.chill)))
}

/** Segundos entre um projétil e outro do mesmo uso. O bumerangue acerta de novo na volta. */
const shotGap = ({ motion, flight, close }: WeaponInfo, gap: number) => (motion === 'arco' && !close && flight ? Math.max(0.16, (gap / flight) * 0.6) : SHOT_GAP)

/** Começa um uso da arma: marca quando cada acerto chega. */
function fire(battle: Battle, fighter: Fighter, arm: ArmState, pace: number): void {
  const { info, slot, rate } = arm.weapon
  const gap = gapOf(battle)
  const spin = info.motion === 'giro'
  // Quem gira leva a volta inteira para chegar na frente.
  const launchTick = battle.tick + ticks(spin ? 0 : (info.wind ?? 0))
  const travel = spin ? info.every / (rate * pace) : info.flight ? Math.max(0, gap - BATTLE.minGap * 0.6) / info.flight : 0
  const hitTick = Math.max(battle.tick + 1, launchTick + ticks(travel))
  const between = Math.max(1, ticks(shotGap(info, gap)))
  arm.clock = info.every
  // O coice só vale depois do choque: antes dele, os robôs nunca se encontrariam.
  if (info.recoil && battle.touching) shove(battle, fighter, info.recoil)
  for (let shot = 0; shot < (info.shots ?? 1); shot += 1) arm.pending.push({ tick: hitTick + shot * between, loose: isShot(info.motion) })
  battle.events.push({ tick: battle.tick, type: 'fire', side: fighter.side, source: slot, launchTick, hitTick })
}

/** Anda o relógio das armas e dispara as que estão prontas. */
export function runArms(battle: Battle, fighter: Fighter): void {
  if (isStunned(battle, fighter)) return
  const pace = paceOf(battle, fighter)
  const gap = gapOf(battle)
  for (const arm of fighter.arms) {
    const { info, slot, rate } = arm.weapon
    if (info.motion === 'passiva' || isGlitched(battle, fighter, slot)) continue
    if (isToppled(battle, fighter) && !worksToppled(info)) continue
    arm.clock = Math.max(0, arm.clock - (rate * pace) / BATTLE.ticksPerSecond)
    if (arm.clock > 0) continue
    // Pá, mangual e plataforma giram mesmo sem ninguém na frente.
    if (info.motion !== 'giro' && gap > info.reach) continue
    if (isSteady(info.motion)) {
      arm.clock = info.every
      land(battle, fighter, arm)
    } else if (arm.pending.length === 0) fire(battle, fighter, arm, pace)
  }
}

/** Entrega os acertos que chegaram neste passo. */
export function resolveArms(battle: Battle, fighter: Fighter): void {
  for (const arm of fighter.arms) {
    const due = arm.pending.filter(({ tick }) => tick <= battle.tick)
    if (due.length === 0) continue
    arm.pending = arm.pending.filter(({ tick }) => tick > battle.tick)
    for (let count = 0; count < due.length; count += 1) land(battle, fighter, arm)
  }
}

/** Como o acerto falha, ou null. Arma encostada pega ao menos de raspão, e isso não é falha. */
function rollEvasion(battle: Battle, fighter: Fighter, arm: ArmState): EvadeReason | 'raspao' | null {
  const { info, touch } = arm.weapon
  const target = rivalOf(battle, fighter)
  if (isShot(info.motion) && target.profile.deflect > 0 && battle.rng.chance(target.profile.deflect)) return 'desviou'
  const canDodge = !isStunned(battle, target) && !isToppled(battle, target) && !isGlitched(battle, target, 'pernas')
  const dodge = canDodge ? target.profile.dodge + target.perk.dodge : 0
  const blurred = (isGlitched(battle, fighter, 'cabeca') ? RIVALRY.headAccuracyLoss : 0) + activeAmount(battle, fighter.timed.blind)
  const accuracy = Math.min(1, fighter.profile.accuracy + (touch.accuracy ?? 0)) - blurred
  const chance = Math.max(BATTLE.minHitChance, accuracy - dodge)
  const roll = battle.rng.next()
  if (roll < chance) return null
  if (!isShot(info.motion) && info.motion !== 'feixe') return 'raspao'
  return roll < chance + dodge ? 'esquivou' : 'errou'
}

/** Ajuda ao próprio robô ou atrapalho no rival que não depende de acertar. */
function support(battle: Battle, fighter: Fighter, { weapon }: ArmState): void {
  const { info, power, slot } = weapon
  if (info.heal) heal(battle, fighter, slot, (info.heal * power * fighter.profile.maxHp) / HULL)
  if (info.guard) applyTimed(battle, fighter, 'guard', info.guard.amount * Math.min(1.3, power), info.guard.seconds)
  if (info.blind) applyTimed(battle, rivalOf(battle, fighter), 'blind', info.blind.amount * Math.min(1.5, power), info.blind.seconds)
}

function land(battle: Battle, fighter: Fighter, arm: ArmState): void {
  const { info, power, slot, touch } = arm.weapon
  if (fighter.hp <= 0) return
  support(battle, fighter, arm)
  if (info.damage <= 0) return

  const target = rivalOf(battle, fighter)
  const gap = gapOf(battle)
  if (gap > info.reach + (info.motion === 'giro' ? 0 : BATTLE.rangeSlack)) {
    if (info.motion !== 'giro') battle.events.push({ tick: battle.tick, type: 'evade', side: fighter.side, source: slot, reason: 'longe' })
    return
  }
  const evasion = rollEvasion(battle, fighter, arm)
  if (evasion && evasion !== 'raspao') {
    battle.events.push({ tick: battle.tick, type: 'evade', side: fighter.side, source: slot, reason: evasion })
    return
  }
  const glance = evasion === 'raspao'
  const luck = touch.luck ? battle.rng.range(touch.luck[0], touch.luck[1]) : 1
  const near = info.close && gap <= BATTLE.minGap + 0.6 ? info.close : 1
  const factor = power * luck * (glance ? BATTLE.glanceFactor : 1)
  const damage = strike(battle, fighter, slot, info.damage * near * factor, { pierce: info.pierce, glance, charge: touch.charge })

  const drain = (info.drain ?? 0) + (touch.drain ?? 0)
  if (drain > 0) heal(battle, fighter, slot, damage * drain)
  if (info.burn) addCurse(battle, fighter, slot, info.burn.damage * factor, info.burn.seconds)
  if (touch.curse) addCurse(battle, fighter, slot, info.damage * near * factor * touch.curse, CURSE_SECONDS)
  if (target.profile.thorns > 0 && gap <= BATTLE.minGap + 0.6 && !isShot(info.motion)) {
    addCurse(battle, target, 'tronco', target.profile.thorns * target.profile.quality.tronco * Math.min(1, info.every), 1)
  }
  if (glance) return
  if (info.weaken) applyTimed(battle, target, 'weaken', info.weaken.amount, info.weaken.seconds)
  if (info.chill) applyTimed(battle, target, 'chill', info.chill.amount, info.chill.seconds)
  if (info.topple) topple(battle, target, info.topple)
  if (info.stun) stun(battle, target, info.stun)
  if (info.knock) shove(battle, target, info.knock)
}
