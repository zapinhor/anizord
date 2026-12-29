import { BATTLE } from '@/data/balance'
import { activeAmount, gapOf, isGlitched, isStunned, type Battle, type Fighter } from './state'

const STEP = 1 / BATTLE.ticksPerSecond
/** Folga para o robô não ficar tremendo em volta da distância ideal. */
const TOO_FAR = 0.1
const TOO_CLOSE = 0.5
const READY_SOON = 0.3

/** Distância que o robô quer agora: chega perto para bater e depois volta à preferida. */
function wantedGap(battle: Battle, fighter: Fighter): number {
  const { profile, cooldown } = fighter
  let wanted = profile.distance
  const reach = (slot: 'cabeca' | 'bracoDireito' | 'bracoEsquerdo', range: number) => {
    if (cooldown[slot] <= READY_SOON && !isGlitched(battle, fighter, slot)) {
      wanted = Math.min(wanted, range * 0.92)
    }
  }
  reach('bracoDireito', profile.right.range)
  if (profile.left.kind === 'arma') reach('bracoEsquerdo', profile.left.move.range)
  if (profile.special.kind === 'ataque') reach('cabeca', profile.special.move.range)
  return Math.max(BATTLE.minGap, wanted)
}

/** Quanto o robô quer se aproximar (positivo) ou recuar (negativo) neste passo. */
function wantedStep(battle: Battle, fighter: Fighter): number {
  if (fighter.action || isStunned(battle, fighter) || isGlitched(battle, fighter, 'pernas')) return 0
  const extra = gapOf(battle) - wantedGap(battle, fighter)
  const step = fighter.profile.speed * (1 + activeAmount(battle, fighter.haste) / 2) * STEP
  if (extra > TOO_FAR) return Math.min(step, extra)
  if (extra < -TOO_CLOSE) return -step * BATTLE.retreatFactor
  return 0
}

export function moveFighters(battle: Battle): void {
  const { a, b } = battle.fighters
  const before = { a: a.x, b: b.x }
  let ax = a.x + wantedStep(battle, a)
  let bx = b.x - wantedStep(battle, b)

  const overlap = BATTLE.minGap - (bx - ax)
  if (overlap > 0) {
    ax -= overlap / 2
    bx += overlap / 2
  }
  // As paredes mandam em tudo. O tamanho mínimo da arena sempre comporta os dois.
  ax = Math.max(-battle.halfWidth, Math.min(ax, battle.halfWidth - BATTLE.minGap))
  bx = Math.min(battle.halfWidth, Math.max(bx, ax + BATTLE.minGap))

  a.x = ax
  b.x = bx
  for (const fighter of [a, b]) {
    const start = before[fighter.side]
    const v = (fighter.x - start) / STEP
    if (Math.abs(v - fighter.v) > 1e-6) {
      fighter.v = v
      // O deslocamento deste passo já começou no passo anterior.
      battle.events.push({ tick: battle.tick - 1, type: 'move', side: fighter.side, x: start, v })
    }
  }
}
