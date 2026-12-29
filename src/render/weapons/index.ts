import type { Skin } from '@/data/editions'
import { parseSkin, skinOf, type EditionId } from '@/data/editions'
import { WEAPONS, type WeaponId, type WeaponSlot } from '@/data/weapons'
import type { JointId } from '../frame'
import type { Point } from '../geometry'
import { paintOf } from '../palette'
import { Pen, type Op } from '../pen'
import { BACKS } from './backs'
import { BASES } from './bases'
import { BLADES } from './blades'
import { GUNS } from './guns'
import type { WeaponArt } from './types'

export type { WeaponArt, WeaponLayer, WeaponMove } from './types'

export const WEAPON_ART: Readonly<Record<WeaponId, WeaponArt>> = { ...BLADES, ...GUNS, ...BACKS, ...BASES }

/** Onde a origem da arma cai no quadro de 640 e em que junta ela pendura. */
export interface WeaponAnchor {
  readonly at: Point
  readonly joint: JointId | null
  readonly scale: number
}

const ANCHORS: Readonly<Record<WeaponSlot, WeaponAnchor>> = {
  bracoDireito: { at: [340, 392], joint: 'punhoDireito', scale: 1 },
  bracoEsquerdo: { at: [556, 206], joint: 'punhoEsquerdo', scale: 0.84 },
  cabeca: { at: [190, 104], joint: 'dorsal', scale: 0.84 },
  pernas: { at: [320, 584], joint: null, scale: 0.92 },
}
/** A pá gira presa no peito, na frente do robô inteiro. */
const FRONT: WeaponAnchor = { at: [300, 286], joint: 'tronco', scale: 0.94 }

export const anchorOf = (id: WeaponId, slot: WeaponSlot): WeaponAnchor => (WEAPON_ART[id].front ? FRONT : ANCHORS[slot])

/** Camada do robô logo depois da qual cada arma entra: a mão cobre o cabo, e a cabeça cobre a arma das costas. */
export const WEAPON_AFTER: Readonly<Record<WeaponSlot, JointId>> = { bracoDireito: 'ombroDireito', bracoEsquerdo: 'ombroEsquerdo', cabeca: 'dorsal', pernas: 'canelaProxima' }

/** Arma cresce um pouco a cada nível. */
export const levelScale = (level: number): number => 1 + 0.035 * (level - 1)

const cache = new Map<string, readonly Op[]>()

/** Traços de uma camada da arma, já com a pintura da edição. */
export function drawWeaponLayer(id: WeaponId, index: number, edition: EditionId | null = null): readonly Op[] {
  const key = `${id}:${index}:${edition ?? ''}`
  const known = cache.get(key)
  if (known) return known
  const skin: Skin = skinOf(WEAPONS[id].paint, edition)
  const pen = new Pen()
  WEAPON_ART[id].layers[index]?.draw(pen, paintOf(parseSkin(skin).edition ? skin : WEAPONS[id].paint))
  cache.set(key, pen.ops)
  return pen.ops
}
