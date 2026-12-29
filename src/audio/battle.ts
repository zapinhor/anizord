import { HULL } from '@/data/balance'
import { WEAPONS, type WeaponId, type WeaponInfo, type WeaponMotion } from '@/data/weapons'
import type { BattleEvent, Side } from '@/game/battle/events'
import type { Timeline } from '@/render/battle/timeline'
import type { Kit } from './kit'
import { thump, type Sound } from './sounds'

/** Um som da luta e o momento dele. Sons da mesma família não se atropelam. */
export interface Cue {
  readonly tick: number
  readonly family: string
  readonly sound: Sound
}

const clank = (kit: Kit, pitch: number, gain: number) =>
  [1, 2.61, 4.13].forEach((step, index) => kit.tone({ freq: pitch * step, length: 0.22 / (index + 1) + 0.05, gain: gain / (index + 1), type: 'sine', attack: 0.002 }))

const swoosh: Sound = (kit) => kit.hiss({ length: 0.17, gain: 0.07, filter: 'bandpass', freq: 700, to: 2600, q: 1.4, attack: 0.09 })
const bullet: Sound = (kit) => {
  kit.hiss({ length: 0.06, gain: 0.1, filter: 'bandpass', freq: 2100, to: 500 })
  kit.tone({ freq: 240, to: 70, length: 0.06, gain: 0.1, type: 'square' })
}
const blast: Sound = (kit) => {
  kit.hiss({ length: 0.24, gain: 0.2, filter: 'lowpass', freq: 3200, to: 260 })
  kit.tone({ freq: 150, to: 45, length: 0.22, gain: 0.26, type: 'sine' })
}
const launch: Sound = (kit) => {
  kit.hiss({ length: 0.42, gain: 0.1, filter: 'bandpass', freq: 500, to: 2300, attack: 0.05 })
  kit.tone({ freq: 95, to: 190, length: 0.35, gain: 0.07, type: 'sawtooth', attack: 0.04 })
}
const beam: Sound = (kit) => {
  kit.tone({ freq: 1900, to: 260, length: 0.32, gain: 0.08, type: 'sawtooth' })
  kit.tone({ freq: 950, to: 130, length: 0.36, gain: 0.08, type: 'square' })
}
const strikeFromSky: Sound = (kit) => {
  beam(kit)
  kit.tone({ freq: 60, to: 28, length: 0.8, gain: 0.4, type: 'sine' })
  kit.hiss({ length: 0.6, gain: 0.16, filter: 'lowpass', freq: 3400, to: 160 })
}
const zap: Sound = (kit) => {
  for (let index = 0; index < 5; index += 1) kit.hiss({ at: index * 0.03, length: 0.025, gain: 0.13, filter: 'highpass', freq: 2400 + index * 300 })
  kit.tone({ freq: 118, length: 0.16, gain: 0.07, type: 'sawtooth' })
}
const bell: Sound = (kit) => [523, 1244, 1662, 2637].forEach((freq, index) => kit.tone({ freq, length: 0.9 / (index + 1), gain: 0.1 / (index + 1), type: 'sine', attack: 0.002 }))
const pulse: Sound = (kit) => kit.tone({ freq: 130, to: 460, length: 0.26, gain: 0.14, type: 'sine', attack: 0.03 })
const spray: Sound = (kit) => kit.hiss({ length: 0.4, gain: 0.07, filter: 'bandpass', freq: 1100, to: 700, attack: 0.05 })
const grind: Sound = (kit) => {
  kit.tone({ freq: 205, to: 172, length: 0.24, gain: 0.05, type: 'sawtooth' })
  kit.hiss({ length: 0.24, gain: 0.06, filter: 'bandpass', freq: 3100, q: 5 })
}
const boing: Sound = (kit) => kit.tone({ freq: 150, to: 620, length: 0.26, gain: 0.1, type: 'triangle' })
const chime: Sound = (kit) => [880, 1175].forEach((freq, index) => kit.tone({ at: index * 0.07, freq, length: 0.2, gain: 0.05, type: 'sine' }))

const OWN: Partial<Record<WeaponId, Sound>> = { satelite: strikeFromSky, escopeta: blast, chicote: zap, bobina: zap, sino: bell, reparo: chime, gerador: chime, fumaca: spray, mola: boing, morteiro: blast, bumerangue: swoosh, mina: bullet, arpao: blast, punhoFoguete: launch }
const BY_MOTION: Partial<Record<WeaponMotion, Sound>> = { golpe: swoosh, estocada: swoosh, giro: swoosh, tiro: bullet, arco: launch, feixe: beam, pulso: pulse, jato: spray, contato: grind }

const crash = (share: number): Sound => (kit) => {
  thump(kit, 0, Math.min(0.5, 0.12 + share * 3))
  if (share > 0.05) clank(kit, 330 + Math.random() * 160, 0.08)
}
const clang: Sound = (kit) => clank(kit, 690, 0.1)
const knockout: Sound = (kit) => {
  thump(kit, 0, 0.65)
  kit.tone({ freq: 72, to: 26, length: 1.2, gain: 0.45, type: 'sine' })
  kit.hiss({ length: 1, gain: 0.24, filter: 'lowpass', freq: 3800, to: 120 })
  // Pedaços caindo.
  for (let index = 0; index < 7; index += 1) kit.tone({ at: 0.45 + index * 0.12 + Math.random() * 0.06, freq: 380 + Math.random() * 900, to: 200, length: 0.1, gain: 0.05, attack: 0.002 })
}
const medal: Sound = (kit) => [587.33, 739.99, 880, 1174.66].forEach((freq, index) => kit.tone({ at: index * 0.09, freq, length: 0.45, gain: 0.08 }))
const fusion: Sound = (kit) => kit.engine(0.7, 0.12)

const infoOf = ({ start }: Timeline, side: Side, source: string): (WeaponInfo & { readonly id: WeaponId }) | null => {
  const weapon = start.robots[side].weapons[source as 'cabeca']
  return weapon ? { ...WEAPONS[weapon.id], id: weapon.id } : null
}

function cueOf(timeline: Timeline, event: BattleEvent): Cue | null {
  const { tick } = event
  if (event.type === 'clash') return { tick, family: 'choque', sound: crash(0.12) }
  if (event.type === 'windup') return { tick, family: 'fusao', sound: fusion }
  if (event.type === 'break') return { tick, family: 'quebra', sound: clang }
  if (event.type === 'end') return { tick, family: 'fim', sound: knockout }
  if (event.type === 'arena') return { tick, family: 'prensa', sound: crash(0.08) }
  if (event.type === 'fire') {
    const info = infoOf(timeline, event.side, event.source)
    const sound = info && (OWN[info.id] ?? BY_MOTION[info.motion])
    // Quem gira faz barulho ao passar na frente, não ao começar a volta.
    return info && sound ? { tick: info.motion === 'giro' ? event.hitTick - 3 : event.launchTick, family: info.id, sound } : null
  }
  if (event.type !== 'hit') return null
  const info = infoOf(timeline, event.side, event.source)
  const steady = info && (info.motion === 'contato' || info.motion === 'jato') ? BY_MOTION[info.motion] : undefined
  if (info && steady) return { tick, family: info.id, sound: steady }
  if (event.blocked) return { tick, family: 'escudo', sound: clang }
  return { tick, family: 'acerto', sound: crash((event.damage * HULL) / timeline.start.robots[event.side === 'a' ? 'b' : 'a'].maxHp) }
}

/** Todos os sons da luta, em ordem. */
export function cuesOf(timeline: Timeline): readonly Cue[] {
  const cues = timeline.events.flatMap((event) => cueOf(timeline, event) ?? [])
  cues.push({ tick: timeline.end.tick + 32, family: 'medalha', sound: medal })
  return cues.sort((a, b) => a.tick - b.tick)
}
