import type { JointId } from '../frame'
import { lastAt, positionAt, previousSwing, swingAt, type Swing, type Track } from './timeline'

/** Ângulo de cada junta em graus (positivo inclina para a frente) e deslocamento em unidades do quadro de 640. */
export interface Pose {
  readonly joints: Partial<Record<JointId, number>>
  readonly forward: number
  readonly up: number
  readonly lean: number
}

type Shape = Partial<Record<JointId | 'forward' | 'up' | 'lean', number>>

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

const RIGHT = {
  wind: { ombroDireito: 26, punhoDireito: 14, tronco: -9, cabeca: 4, ombroEsquerdo: 8, forward: -26 },
  strike: { ombroDireito: -46, punhoDireito: -14, tronco: 13, cabeca: -6, ombroEsquerdo: -14, coxaDistante: -8, forward: 88 },
} as const
const LEFT = {
  wind: { ombroEsquerdo: -24, punhoEsquerdo: -16, tronco: -8, forward: -20 },
  strike: { ombroEsquerdo: 30, punhoEsquerdo: 24, tronco: 11, cabeca: -5, ombroDireito: 12, coxaDistante: -8, forward: 80 },
} as const
const HEAD = {
  wind: { tronco: -14, cabeca: -12, ombroDireito: 12, ombroEsquerdo: -10, forward: -24 },
  strike: { tronco: 20, cabeca: 14, ombroDireito: 20, ombroEsquerdo: 10, forward: 84 },
} as const
const FUSION = {
  wind: { ombroDireito: 34, punhoDireito: 20, ombroEsquerdo: -34, punhoEsquerdo: -20, tronco: -13, cabeca: -8, coxaProxima: -6, forward: -50, up: -10 },
  strike: { ombroDireito: -58, punhoDireito: -18, ombroEsquerdo: 24, punhoEsquerdo: 20, tronco: 18, cabeca: -8, coxaProxima: 14, coxaDistante: -12, forward: 130, up: 26 },
} as const

const SHAPES: Readonly<Record<Swing['source'], { readonly wind: Shape; readonly strike: Shape }>> = {
  bracoDireito: RIGHT,
  bracoEsquerdo: LEFT,
  cabeca: HEAD,
  tronco: HEAD,
  pernas: HEAD,
  fusao: FUSION,
}

const CONTACT = 2.5
const HOLD = 3
const RECOVER = 9

function addSwing(add: (shape: Shape, amount: number) => void, swing: Swing, tick: number): void {
  const { wind, strike } = SHAPES[swing.source]
  const ready = ease((tick - swing.from) / Math.max(1, swing.hit - swing.from - CONTACT))
  if (swing.cancelled !== null) {
    add(wind, tick < swing.cancelled ? ready : 1 - ease((tick - swing.cancelled) / 6))
    return
  }
  const contact = clamp((tick - (swing.hit - CONTACT)) / CONTACT)
  const beat = lastAt(swing.beats, tick, (at) => at) ?? swing.hit
  const next = swing.beats.find((at) => at > tick)
  // Entre dois acertos seguidos o braço volta só um pouco.
  const back = next === undefined ? ease((tick - beat - HOLD) / RECOVER) : 0.55 * Math.sin(Math.PI * clamp((tick - beat) / (next - beat)))
  add(wind, ready * (1 - contact))
  const { forward = 0, ...body } = strike
  add(body, contact * (1 - back))
  add({ forward: swing.ranged ? forward * 0.2 : forward }, contact * (1 - back))
}

/** Fração do efeito que ainda resta: sobe em 1,5 passo e some em `length`. */
function bump(tick: number, from: number, length: number): number {
  const age = tick - from
  if (age < 0 || age > length) return 0
  return age < 1.5 ? age / 1.5 : 1 - ease((age - 1.5) / (length - 1.5))
}

/** Pose de um robô em qualquer momento. `offset` tira os dois do mesmo compasso. */
export function poseAt(track: Track, tick: number, offset: number): Pose {
  const total: Record<string, number> = {}
  const add = (shape: Shape, amount: number) => {
    if (amount === 0) return
    for (const [key, value] of Object.entries(shape)) total[key] = (total[key] ?? 0) + value * amount
  }

  const breath = Math.sin(tick * 0.16 + offset)
  add({ tronco: 1.2, ombroDireito: 2.2, ombroEsquerdo: -2.2, cabeca: -0.8, up: 2 }, breath)

  const { x, v } = positionAt(track, tick)
  if (v !== 0) {
    const step = Math.sin(x * 4.2 + offset)
    const strength = Math.min(1, Math.abs(v) / 1.6)
    add({ coxaProxima: 15, canelaProxima: -11, coxaDistante: -15, canelaDistante: 11, ombroDireito: -6, ombroEsquerdo: 5 }, step * strength)
    add({ up: 12, tronco: track.moves.length > 0 && v !== 0 ? 3 : 0 }, Math.abs(step) * strength)
  }

  const swing = swingAt(track, tick)
  if (swing) {
    addSwing(add, swing, tick)
    const before = previousSwing(track, swing)
    if (before && tick - before.hit < 30) addSwing(add, before, tick)
  }

  const hurt = lastAt(track.hurts, tick, ([at]) => at)
  if (hurt) add({ tronco: -13, cabeca: -15, ombroDireito: 12, ombroEsquerdo: -14, forward: -44 }, bump(tick, hurt[0], 10) * Math.min(1.5, 0.35 + hurt[1] * 11))
  const block = lastAt(track.blocks, tick, (at) => at)
  if (block !== undefined) add({ ombroEsquerdo: 20, punhoEsquerdo: 10, tronco: 6 }, bump(tick, block, 11))
  const dodge = lastAt(track.dodges, tick, (at) => at)
  if (dodge !== undefined) add({ tronco: -20, cabeca: 8, forward: -96, up: 26, coxaProxima: -14, coxaDistante: 10 }, bump(tick, dodge - 1, 12))

  const stunned = track.status.some(({ from, to, status }) => status === 'atordoado' && from <= tick && tick < to)
  if (stunned) add({ cabeca: 13, tronco: 5, ombroDireito: 9, ombroEsquerdo: 9 }, Math.sin(tick * 0.55))
  const glitch = lastAt(track.glitches, tick, ({ from }) => from)
  if (glitch && tick < glitch.to) {
    const joint = ({ cabeca: 'cabeca', tronco: 'tronco', bracoDireito: 'ombroDireito', bracoEsquerdo: 'ombroEsquerdo', pernas: 'coxaDistante' } as const)[glitch.slot]
    add({ [joint]: 9 }, Math.sin(tick * 2.1))
  }

  const { forward = 0, up = 0, lean = 0, ...joints } = total
  return { joints, forward, up, lean }
}

const FALL = 16

/** Queda de quem perdeu, contada a partir do fim da luta. */
export function fallenPose(pose: Pose, age: number): Pose {
  const fall = clamp(age / FALL) ** 2
  const bounce = age > FALL ? Math.max(0, Math.sin(((age - FALL) / 9) * Math.PI)) * Math.exp(-(age - FALL) / 9) : 0
  return {
    joints: { ...pose.joints, ombroDireito: 34 * fall, ombroEsquerdo: -46 * fall, cabeca: -18 * fall, coxaDistante: -16 * fall, tronco: -8 * fall },
    // Cai de costas sem sair do quadro: os pés escorregam para a frente.
    forward: 250 * fall,
    up: 142 * fall + 34 * bounce,
    lean: -76 * fall + 6 * bounce,
  }
}

/** Comemoração do vencedor: braço para cima e dois pulinhos. */
export function winnerPose(pose: Pose, age: number): Pose {
  const raise = ease(age / 12)
  return {
    joints: { ...pose.joints, ombroDireito: -112 * raise + (pose.joints.ombroDireito ?? 0) * (1 - raise), punhoDireito: -20 * raise, cabeca: -7 * raise, tronco: -4 * raise },
    forward: pose.forward * (1 - raise),
    up: age > 12 && age < 48 ? 26 * Math.abs(Math.sin(((age - 12) / 18) * Math.PI)) : 0,
    lean: 0,
  }
}
