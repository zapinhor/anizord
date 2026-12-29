import { BATTLE } from '@/data/balance'
import { strike } from './effects'
import { activeAmount, gapOf, isGlitched, isStunned, isToppled, rivalOf, ticks, type Battle, type Fighter } from './state'

const STEP = 1 / BATTLE.ticksPerSecond
/** Folga para contar como encostado, e para valer um novo choque. */
const TOUCH = 0.05
const APART = 0.5
/** Quem anda de ré tenta manter esta distância. */
const RETREAT_GAP = 5
/** Diferença de força pequena demais para alguém sair do lugar. */
const TIE = 0.06

const canWalk = (battle: Battle, fighter: Fighter) => !isStunned(battle, fighter) && !isToppled(battle, fighter) && !isGlitched(battle, fighter, 'pernas')

/** Metros por segundo para a frente (positivo) ou para trás (negativo). Os robôs só sabem andar reto. */
function ownSpeed(battle: Battle, fighter: Fighter): number {
  if (battle.tick < fighter.slide.untilTick) return fighter.slide.v
  if (!canWalk(battle, fighter)) return 0
  const speed = fighter.profile.speed * (1 - activeAmount(battle, fighter.timed.chill))
  // Marcha a ré só enquanto sobra espaço atrás: a prensa também conta.
  const fleeing = battle.tick < ticks(fighter.profile.retreat) && gapOf(battle) < RETREAT_GAP && Math.abs(fighter.x) < battle.halfWidth - 1.2
  return fleeing ? speed * -0.6 : speed
}

const strengthOf = (battle: Battle, fighter: Fighter) => (canWalk(battle, fighter) ? fighter.profile.push : fighter.profile.push * (fighter.profile.steady ? 0.8 : 0.4))

/** Joga para trás (metros positivos) ou puxa para perto (negativos). */
export function shove(battle: Battle, target: Fighter, meters: number): void {
  const distance = target.profile.steady ? meters * 0.2 : meters
  target.slide = { v: -distance / BATTLE.slideSeconds, untilTick: battle.tick + ticks(BATTLE.slideSeconds) }
}

export function moveFighters(battle: Battle): void {
  const { a, b } = battle.fighters
  const before = { a: a.x, b: b.x }
  const gap = gapOf(battle)
  let [stepA, stepB] = [ownSpeed(battle, a) * STEP, ownSpeed(battle, b) * STEP]

  if (gap <= BATTLE.minGap + TOUCH && stepA + stepB >= 0) {
    // Encostados: o mais forte ganha terreno, e o outro escorrega para trás.
    const difference = strengthOf(battle, a) - strengthOf(battle, b)
    const drift = Math.abs(difference) < TIE ? 0 : Math.max(-BATTLE.maxPush, Math.min(BATTLE.maxPush, difference * BATTLE.pushSpeed)) * STEP
    stepA = drift
    stepB = -drift
  } else if (stepA + stepB > gap - BATTLE.minGap) {
    const share = (gap - BATTLE.minGap) / (stepA + stepB)
    stepA *= share
    stepB *= share
  }

  // As paredes mandam em tudo. O tamanho mínimo da arena sempre comporta os dois.
  const wall = battle.halfWidth
  a.x = Math.max(-wall, Math.min(a.x + stepA, wall - BATTLE.minGap))
  b.x = Math.min(wall, Math.max(b.x - stepB, a.x + BATTLE.minGap))
  // Quem empurra contra a parede para junto com o outro.
  a.x = Math.min(a.x, b.x - BATTLE.minGap)

  for (const fighter of [a, b]) {
    const start = before[fighter.side]
    const v = (fighter.x - start) / STEP
    if (Math.abs(v - fighter.v) > 1e-6) {
      fighter.v = v
      // O deslocamento deste passo já começou no passo anterior.
      battle.events.push({ tick: battle.tick - 1, type: 'move', side: fighter.side, x: start, v })
    }
  }
  clash(battle)
}

/** Choque de frente: vale cada vez que os dois se encontram depois de se separar. */
function clash(battle: Battle): void {
  const gap = gapOf(battle)
  if (battle.touching) {
    if (gap > BATTLE.minGap + APART) battle.touching = false
    return
  }
  if (gap > BATTLE.minGap + TOUCH) return
  battle.touching = true
  battle.events.push({ tick: battle.tick, type: 'clash' })
  for (const fighter of [battle.fighters.a, battle.fighters.b]) {
    if (fighter.profile.ram > 0 && canWalk(battle, fighter)) {
      strike(battle, fighter, 'pernas', fighter.profile.ram)
      shove(battle, rivalOf(battle, fighter), 0.4)
    }
  }
}

export const isCornered = (battle: Battle, fighter: Fighter): boolean => Math.abs(fighter.x) >= battle.halfWidth - 0.02
