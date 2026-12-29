import { skinOf } from '@/data/editions'
import { SLOT_IDS } from '@/data/slots'
import type { RobotParts } from '@/game/parts'
import { FRAME, JOINTS, LAYERS, type JointId } from '../frame'
import { boundsOf, drawJoint, type SetBySlot } from '../svg'
import type { Pose } from './pose'

/** Linha do chão e centro do corpo dentro do quadro de 640. */
export const FEET = { x: 320, y: 584 } as const

/** Juntas que carregam cada pedaço, da raiz até ele. */
const CHAIN: Readonly<Record<JointId, readonly JointId[]>> = {
  quadril: [],
  coxaProxima: ['coxaProxima'],
  canelaProxima: ['coxaProxima', 'canelaProxima'],
  coxaDistante: ['coxaDistante'],
  canelaDistante: ['coxaDistante', 'canelaDistante'],
  tronco: ['tronco'],
  dorsal: ['tronco', 'dorsal'],
  cabeca: ['tronco', 'cabeca'],
  ombroDireito: ['tronco', 'ombroDireito'],
  punhoDireito: ['tronco', 'ombroDireito', 'punhoDireito'],
  ombroEsquerdo: ['tronco', 'ombroEsquerdo'],
  punhoEsquerdo: ['tronco', 'ombroEsquerdo', 'punhoEsquerdo'],
}

interface Sprite {
  readonly joint: JointId
  readonly image: HTMLCanvasElement
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export type Rig = readonly Sprite[]

export const setsOf = (parts: RobotParts): SetBySlot => Object.fromEntries(SLOT_IDS.map((slot) => [slot, skinOf(parts[slot].set, parts[slot].edition)])) as SetBySlot

/** Pinta cada pedaço do robô uma vez, no tamanho da tela. Na luta só se carimba a imagem. */
export function buildRig(sets: SetBySlot, pixels: number): Rig {
  const scale = pixels / FRAME
  return LAYERS.map(({ slot, joint }) => {
    const ops = drawJoint(sets[slot], joint)
    const [left, top, right, bottom] = boundsOf(ops).map((value, index) => (index < 2 ? Math.floor(value) - 2 : Math.ceil(value) + 2)) as [number, number, number, number]
    const image = document.createElement('canvas')
    image.width = Math.max(1, Math.ceil((right - left) * scale))
    image.height = Math.max(1, Math.ceil((bottom - top) * scale))
    const pen = image.getContext('2d')
    if (pen) {
      pen.scale(scale, scale)
      pen.translate(-left, -top)
      pen.lineJoin = 'round'
      pen.lineCap = 'round'
      for (const [color, path, width] of ops) {
        const shape = new Path2D(path)
        if (width === undefined) {
          pen.fillStyle = color
          pen.fill(shape)
        } else {
          pen.strokeStyle = color
          pen.lineWidth = width
          pen.stroke(shape)
        }
      }
    }
    return { joint, image, left, top, width: image.width / scale, height: image.height / scale }
  })
}

export interface Placement {
  /** Centro do corpo e linha do chão, em pixels da tela. */
  readonly x: number
  readonly ground: number
  readonly size: number
  /** 1 olha para a direita, -1 para a esquerda. */
  readonly facing: 1 | -1
}

const RADIANS = Math.PI / 180

export function drawRig(pen: CanvasRenderingContext2D, rig: Rig, pose: Pose, { x, ground, size, facing }: Placement): void {
  const scale = size / FRAME
  pen.save()
  pen.translate(x + facing * pose.forward * scale, ground - pose.up * scale)
  pen.scale(facing * scale, scale)
  pen.rotate(pose.lean * RADIANS)
  pen.translate(-FEET.x, -FEET.y)
  for (const { joint, image, left, top, width, height } of rig) {
    pen.save()
    for (const link of CHAIN[joint]) {
      const angle = pose.joints[link]
      if (!angle) continue
      const [pivotX, pivotY] = JOINTS[link]
      pen.translate(pivotX, pivotY)
      pen.rotate(angle * RADIANS)
      pen.translate(-pivotX, -pivotY)
    }
    pen.drawImage(image, left, top, width, height)
    pen.restore()
  }
  pen.restore()
}
