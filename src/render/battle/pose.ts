import type { JointId } from '../frame'
import { WEAPON_SLOTS, WEAPONS, type WeaponMotion, type WeaponSlot } from '@/data/weapons'
import type { RobotWeapons } from '@/game/weapons'
import { fallAt, lastAt, positionAt, swingAt, usageAt, type Swing, type Track, type Use } from './timeline'

/** Ângulo de cada junta em graus (positivo inclina para a frente) e deslocamento em unidades do quadro de 640. */
export interface Pose {
  readonly joints: Partial<Record<JointId, number>>
  readonly forward: number
  readonly up: number
  readonly lean: number
}

type Shape = Partial<Record<JointId | 'forward' | 'up' | 'lean', number>>

export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const ease = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

type Blow = { readonly wind: Shape; readonly strike: Shape }

/** Braço armado: `golpe` desce de cima, `estocada` vai reto com a arma na horizontal. */
const ARMS: Readonly<Record<'bracoDireito' | 'bracoEsquerdo', Readonly<Record<'golpe' | 'estocada', Blow>>>> = {
  bracoDireito: {
    golpe: {
      wind: { ombroDireito: -58, punhoDireito: -18, tronco: -9, cabeca: 4, ombroEsquerdo: 6, forward: -14 },
      strike: { ombroDireito: -24, punhoDireito: 10, tronco: 12, cabeca: -6, ombroEsquerdo: -10, coxaDistante: -6, forward: 34 },
    },
    estocada: {
      wind: { ombroDireito: 24, punhoDireito: -16, tronco: -8, forward: -12 },
      strike: { ombroDireito: -40, punhoDireito: 29, tronco: 11, cabeca: -6, coxaDistante: -6, forward: 34 },
    },
  },
  bracoEsquerdo: {
    golpe: {
      wind: { ombroEsquerdo: -20, punhoEsquerdo: -22, tronco: -8, forward: -12 },
      strike: { ombroEsquerdo: 18, punhoEsquerdo: 28, tronco: 10, cabeca: -5, ombroDireito: 9, coxaDistante: -6, forward: 32 },
    },
    estocada: {
      wind: { ombroEsquerdo: 14, punhoEsquerdo: -8, tronco: -6, forward: -10 },
      strike: { ombroEsquerdo: -34, punhoEsquerdo: 24, tronco: 10, cabeca: -5, forward: 30 },
    },
  },
}
const RECOIL: Readonly<Record<WeaponSlot, Shape>> = {
  bracoDireito: { ombroDireito: 11, punhoDireito: -8, tronco: -3, forward: -8 },
  bracoEsquerdo: { ombroEsquerdo: -9, punhoEsquerdo: -7, tronco: -3, forward: -8 },
  cabeca: { tronco: -5, cabeca: 4, forward: -7 },
  pernas: { tronco: 3, up: 5 },
}
const FUSION = {
  wind: { ombroDireito: 34, punhoDireito: 20, ombroEsquerdo: -34, punhoEsquerdo: -20, tronco: -13, cabeca: -8, coxaProxima: -6, forward: -50, up: -10 },
  strike: { ombroDireito: -58, punhoDireito: -18, ombroEsquerdo: 24, punhoEsquerdo: 20, tronco: 18, cabeca: -8, coxaProxima: 14, coxaDistante: -12, forward: 130, up: 26 },
} as const

const CONTACT = 2.5
const HOLD = 3
const RECOVER = 9

function addSwing(add: (shape: Shape, amount: number) => void, swing: Swing, tick: number): void {
  const { wind, strike } = FUSION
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
  add(strike, contact * (1 - back))
}

/** Quanto do preparo e do golpe aparece neste momento, de 0 a 1 cada. */
export function blowOf({ from, hit, stopped }: Use, tick: number): { readonly wind: number; readonly strike: number } {
  const ready = ease((tick - from) / Math.max(1, hit - from - CONTACT))
  if (stopped !== null && tick >= stopped) return { wind: ready * (1 - ease((tick - stopped) / 5)), strike: 0 }
  const contact = clamp((tick - (hit - CONTACT)) / CONTACT)
  return { wind: ready * (1 - contact), strike: contact * (1 - ease((tick - hit - 2) / 8)) }
}

/** Saída de cada tiro de um uso. */
export const launchesOf = ({ launch, hit, landed }: Use): readonly number[] => landed.map((tick) => tick - (hit - launch))

const STILL: ReadonlySet<WeaponMotion> = new Set(['giro', 'passiva', 'contato', 'jato'])

/** 0 a 1: quanto a arma de contato está mordendo agora. */
export function biteAt({ contacts }: Track, slot: WeaponSlot, tick: number): number {
  const last = lastAt(contacts[slot], tick + 2, (at) => at)
  return last === undefined ? 0 : 1 - ease((tick - last - 9) / 6)
}

const JUMP = 125
/** Altura das molas em repouso: o robô anda em cima delas. */
export const SPRING = 52

function addWeapon(add: (shape: Shape, amount: number) => void, track: Track, slot: WeaponSlot, motion: WeaponMotion, tick: number): void {
  const hand = slot === 'bracoDireito' || slot === 'bracoEsquerdo' ? ARMS[slot] : null
  if (motion === 'contato' && hand) add(hand.estocada.strike, 0.62 * biteAt(track, slot, tick))
  const use = usageAt(track, slot, tick)
  if (!use || STILL.has(motion)) return
  if (motion !== 'golpe' && motion !== 'estocada') {
    if (use.stopped === null) add(RECOIL[slot], Math.max(0, ...launchesOf(use).map((at) => bump(tick, at, 7))))
    return
  }
  const { wind, strike } = blowOf(use, tick)
  if (hand) {
    add(hand[motion].wind, wind)
    add(hand[motion].strike, strike)
  } else if (slot === 'pernas') add({ forward: 40, tronco: -7, coxaDistante: -8 }, strike)
}

/** Salto das molas: sai do chão no preparo e pisa na hora do acerto. */
function jumpOf(track: Track, tick: number): number {
  const use = usageAt(track, 'pernas', tick)
  if (!use || use.stopped !== null || tick > use.hit) return 0
  return Math.sin(Math.PI * clamp((tick - use.from) / Math.max(1, use.hit - use.from)) ** 1.3)
}

/** Fração do efeito que ainda resta: sobe em 1,5 passo e some em `length`. */
export function bump(tick: number, from: number, length: number): number {
  const age = tick - from
  if (age < 0 || age > length) return 0
  return age < 1.5 ? age / 1.5 : 1 - ease((age - 1.5) / (length - 1.5))
}

/** Pose de um robô em qualquer momento. `offset` tira os dois do mesmo compasso. */
export function poseAt(track: Track, tick: number, offset: number, weapons: RobotWeapons = {}): Pose {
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
  if (swing) addSwing(add, swing, tick)
  // No Golpe Fusão o corpo inteiro é dele.
  const busy = swing && tick < (swing.cancelled ?? Math.max(swing.hit, ...swing.beats)) + HOLD
  for (const slot of WEAPON_SLOTS) {
    const weapon = weapons[slot]
    if (weapon && !busy) addWeapon(add, track, slot, WEAPONS[weapon.id].motion, tick)
  }
  if (weapons.pernas?.id === 'mola') {
    const jump = jumpOf(track, tick)
    add({ up: 1 }, SPRING + JUMP * jump)
    add({ coxaProxima: 14, canelaProxima: -18, coxaDistante: -14, canelaDistante: 16 }, jump)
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
  const pose = { joints, forward: Math.max(-110, Math.min(140, forward)), up, lean }
  const fall = fallAt(track, tick)
  if (!fall) return pose
  // Cai depressa e levanta nos últimos passos.
  return lying(pose, ease((tick - fall.from) / 6) * (1 - ease((tick - (fall.to - 7)) / 7)))
}

/** De costas no chão, sem sair do quadro: os pés escorregam para a frente. */
function lying(pose: Pose, amount: number): Pose {
  const joints = { ombroDireito: -30, ombroEsquerdo: -18, cabeca: -14, coxaProxima: -22, coxaDistante: -30, canelaProxima: 26, canelaDistante: 20 } as const
  const mixed = { ...pose.joints }
  for (const [joint, angle] of Object.entries(joints)) mixed[joint as JointId] = (mixed[joint as JointId] ?? 0) * (1 - amount * 0.5) + angle * amount
  return { joints: mixed, forward: pose.forward * (1 - amount) + 210 * amount, up: pose.up * (1 - amount) + 150 * amount + 60 * Math.sin(Math.PI * amount), lean: -80 * amount }
}

/** Comemoração do vencedor: braço para cima e dois pulinhos. */
export function winnerPose(pose: Pose, age: number): Pose {
  const raise = ease(age / 12)
  return {
    joints: { ...pose.joints, ombroDireito: -112 * raise + (pose.joints.ombroDireito ?? 0) * (1 - raise), punhoDireito: -20 * raise, cabeca: -7 * raise, tronco: -4 * raise },
    forward: pose.forward * (1 - raise),
    up: pose.up + (age > 12 && age < 48 ? 26 * Math.abs(Math.sin(((age - 12) / 18) * Math.PI)) : 0),
    lean: pose.lean * (1 - raise),
  }
}
