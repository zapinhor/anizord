import { parseSkin, type Skin } from '@/data/editions'
import type { SetId } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { FRAME, LAYERS, type JointId } from './frame'
import { paintOf } from './palette'
import { SET_ART } from './parts'
import { Pen, type Op } from './pen'

export type SetBySlot = Readonly<Record<SlotId, Skin>>

export const wholeSet = (set: SetId): SetBySlot =>
  Object.fromEntries(SLOT_IDS.map((slot) => [slot, set])) as Record<SlotId, SetId>

const cache = new Map<string, readonly Op[]>()

/** Traços de um pedaço da peça. O desenho não muda, então fica guardado. */
export function drawJoint(skin: Skin, joint: JointId): readonly Op[] {
  const key = `${skin}:${joint}`
  const known = cache.get(key)
  if (known) return known
  const pen = new Pen()
  SET_ART[parseSkin(skin).set][joint](pen, paintOf(skin))
  cache.set(key, pen.ops)
  return pen.ops
}

const opSvg = ([color, path, width]: Op) =>
  width === undefined ? `<path d="${path}" fill="${color}"/>` : `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}"/>`

export const jointSvg = (skin: Skin, joint: JointId) => drawJoint(skin, joint).map(opSvg).join('')

function svg(viewBox: readonly number[], body: string, attributes: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(' ')}" stroke-linejoin="round" stroke-linecap="round" ${attributes}>${body}</svg>`
}

/** Robô montado na pose de guarda. */
export function robotSvg(sets: SetBySlot, attributes = ''): string {
  return svg([0, 0, FRAME, FRAME], LAYERS.map(({ slot, joint }) => jointSvg(sets[slot], joint)).join(''), attributes)
}

/** Área ocupada pelo desenho, com a folga do contorno. Os traços usam M, L e Q absolutos e discos com arco relativo. */
export function boundsOf(ops: readonly Op[]): readonly [left: number, top: number, right: number, bottom: number] {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  const include = (x: number, y: number, margin: number) => {
    left = Math.min(left, x - margin)
    right = Math.max(right, x + margin)
    top = Math.min(top, y - margin)
    bottom = Math.max(bottom, y + margin)
  }
  for (const [, path, width = 0] of ops) {
    for (const [, numbers = ''] of path.matchAll(/[MLQ]([-\d.\s]+)/g)) {
      const values = numbers.trim().split(/\s+/).map(Number)
      for (let index = 0; index + 1 < values.length; index += 2) include(values[index] ?? 0, values[index + 1] ?? 0, width / 2)
    }
    const arc = /^M([-\d.]+) ([-\d.]+)a([\d.]+) ([\d.]+)/.exec(path)
    if (!arc) continue
    const [x, y, rx, ry] = arc.slice(1).map(Number) as [number, number, number, number]
    include(x + 2 * rx, y - ry, width / 2)
    include(x + 2 * rx, y + ry, width / 2)
  }
  return [left, top, right, bottom]
}

/** Peça sozinha para o inventário: recortada e centralizada num quadrado. */
export function partSvg(skin: Skin, slot: SlotId, attributes = ''): string {
  const joints = LAYERS.filter((layer) => layer.slot === slot).map(({ joint }) => joint)
  const [left, top, right, bottom] = boundsOf(joints.flatMap((joint) => drawJoint(skin, joint)))
  const side = Math.max(right - left, bottom - top) + 12
  const box = [(left + right - side) / 2, (top + bottom - side) / 2, side, side].map((value) => Math.round(value))
  return svg(box, joints.map((joint) => jointSvg(skin, joint)).join(''), attributes)
}
