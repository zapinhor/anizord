import type { WeaponSlot } from '@/data/weapons'
import type { WeaponMove } from '../weapons'
import { biteAt, blowOf, bump, launchesOf, SPRING, type Pose } from './pose'
import { usageAt, type Track, type Use } from './timeline'

/** Onde uma camada da arma está em relação ao desenho parado. */
export interface LayerPose {
  /** Giro em graus em volta do eixo da camada. */
  readonly turn: number
  readonly x: number
  readonly y: number
  readonly wide: number
  readonly tall: number
  readonly hidden: boolean
  /** 0 a 1: tamanho do rastro em arco deixado pela ponta. */
  readonly trail: number
}

const STILL: LayerPose = { turn: 0, x: 0, y: 0, wide: 1, tall: 1, hidden: false, trail: 0 }

/** Peça atirada volta para a arma neste tempo. */
export const RETURN_TICKS = 9
/** Menor tempo em que um projétil aparece no ar, mesmo à queima-roupa. */
export const MIN_FLIGHT = 5

/** Do disparo até a peça estar de volta. */
export function awayOf(use: Use): { readonly from: number; readonly to: number } {
  return { from: Math.min(use.launch, use.hit - MIN_FLIGHT), to: (use.landed.at(-1) ?? use.hit) + RETURN_TICKS }
}

/** Volta que termina com a arma apontando para o rival na hora do acerto. */
function orbit(use: Use | undefined, tick: number): number {
  if (!use) return 0
  return 360 * Math.min(1, (tick - use.from) / Math.max(1, use.hit - use.from))
}

const kick = (use: Use | undefined, tick: number) => (use && use.stopped === null ? Math.max(0, ...launchesOf(use).map((at) => bump(tick, at, 6))) : 0)

export function layerPose(move: WeaponMove, slot: WeaponSlot, track: Track, tick: number, pose: Pose): LayerPose {
  const use = usageAt(track, slot, tick)
  switch (move) {
    case 'fixa':
      return STILL
    case 'bate': {
      if (!use) return STILL
      const { wind, strike } = blowOf(use, tick)
      // Rampa sobe em vez de descer, e o sino só balança.
      if (slot === 'pernas') return { ...STILL, turn: 6 * wind - 46 * strike }
      if (slot === 'cabeca') return { ...STILL, turn: Math.sin((tick - use.hit) * 0.5) * 30 * strike + 26 * wind }
      const cutting = tick > use.hit - 2.5 && tick < use.hit + 3 && use.stopped === null
      return { ...STILL, turn: -40 * wind + 58 * strike, trail: cutting ? 1 - Math.max(0, tick - use.hit) / 3 : 0 }
    }
    case 'estoca': {
      if (!use) return STILL
      const { wind, strike } = blowOf(use, tick)
      return { ...STILL, x: -34 * wind + 78 * strike }
    }
    case 'volta':
      return { ...STILL, turn: orbit(use, tick), trail: use ? 1 : 0 }
    case 'gira':
      return { ...STILL, turn: tick * 19 }
    case 'fura': {
      const bite = slot === 'cabeca' ? 1 : 0.3 + 0.7 * biteAt(track, slot, tick)
      return { ...STILL, x: slot === 'cabeca' ? 0 : Math.sin(tick * 2.7) * 7 * bite, y: Math.sin(tick * 3.9) * 2.5 * bite, wide: slot === 'cabeca' ? Math.cos(tick * 1.9) : 1, tall: 1 - 0.07 * bite * Math.abs(Math.sin(tick * 1.7)) }
    }
    case 'varre':
      return { ...STILL, wide: Math.cos((orbit(use, tick) * Math.PI) / 180) }
    case 'coice':
      return { ...STILL, x: -24 * kick(use, tick), y: 5 * kick(use, tick) }
    case 'sai': {
      if (!use || use.stopped !== null) return STILL
      const { from, to } = awayOf(use)
      return { ...STILL, hidden: tick >= from && tick < to }
    }
    case 'voa':
      return { ...STILL, x: Math.cos(tick * 0.09) * 16 - 14 * kick(use, tick), y: Math.sin(tick * 0.15) * 10 }
    case 'chama':
      return { ...STILL, wide: 0.95 + 0.3 * Math.sin(tick * 1.9), tall: 1 + 0.14 * Math.sin(tick * 2.6 + 1) }
    case 'mola':
      return { ...STILL, tall: Math.max(0.25, pose.up / SPRING) }
  }
}
