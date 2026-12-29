import { parseSkin, type Skin } from '@/data/editions'
import type { SetId } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { FRAME, LAYERS, type JointId } from './frame'
import { disc as discPath } from './geometry'
import { paintOf } from './palette'
import { SET_ART } from './parts'
import { Pen, type Op } from './pen'
import type { EditionId } from '@/data/editions'
import { WEAPON_SLOTS, type WeaponId } from '@/data/weapons'
import type { RobotWeapons } from '@/game/weapons'
import { anchorOf, drawWeaponLayer, levelScale, WEAPON_AFTER, WEAPON_ART } from './weapons'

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

const COMMAND = /([MLQZa])([-\d.\s]*)/g

/** Passa o caminho pela escala, pelo giro e pelo deslocamento da arma. Discos só escalam e mudam de lugar. */
function placed([color, path, width]: Op, turn: number, scale: number, [dx, dy]: readonly [number, number]): Op {
  const [cos, sin] = [Math.cos(turn) * scale, Math.sin(turn) * scale]
  const round = (value: number) => Math.round(value * 10) / 10
  const move = (x: number, y: number) => `${round(x * cos - y * sin + dx)} ${round(x * sin + y * cos + dy)}`
  const disc = /^M([-\d.]+) ([-\d.]+)a([\d.]+) ([\d.]+)/.exec(path)
  let moved: string
  if (disc) {
    const [x, y, rx, ry] = disc.slice(1).map(Number) as [number, number, number, number]
    const [cx, cy] = move(x + rx, y).split(' ').map(Number) as [number, number]
    moved = discPath(cx, cy, rx * scale, ry * scale)
  } else {
    moved = path.replace(COMMAND, (_, command: string, numbers: string) => {
      const values = numbers.trim().split(/\s+/).filter(Boolean).map(Number)
      const pairs: string[] = []
      for (let index = 0; index + 1 < values.length; index += 2) pairs.push(move(values[index] ?? 0, values[index + 1] ?? 0))
      return command + pairs.join(' ')
    })
  }
  return width === undefined ? [color, moved] : [color, moved, round(width * scale)]
}

/** Arma parada, com a origem em `at`. */
function weaponOps(id: WeaponId, edition: EditionId | null, scale: number, at: readonly [number, number]): readonly Op[] {
  const { layers, rest = 0 } = WEAPON_ART[id]
  return layers.flatMap((_, index) => drawWeaponLayer(id, index, edition).map((op) => placed(op, (rest * Math.PI) / 180, scale, at)))
}

const bodySvg = (ops: readonly Op[]) => ops.map(opSvg).join('')

/** Robô montado na pose de guarda, com as armas. O quadro cresce para caber tudo. */
export function robotSvg(sets: SetBySlot, attributes = '', weapons: RobotWeapons = {}): string {
  const armed = WEAPON_SLOTS.flatMap((slot) => {
    const weapon = weapons[slot]
    if (!weapon) return []
    const { at, scale } = anchorOf(weapon.id, slot)
    return [{ after: WEAPON_ART[weapon.id].front ? null : WEAPON_AFTER[slot], ops: weaponOps(weapon.id, weapon.edition ?? null, scale * levelScale(weapon.level), at) }]
  })
  const body = LAYERS.map(({ slot, joint }) => jointSvg(sets[slot], joint) + armed.filter(({ after }) => after === joint).map(({ ops }) => bodySvg(ops)).join('')).join('')
  const front = armed.filter(({ after }) => after === null).map(({ ops }) => bodySvg(ops)).join('')
  const [left, top, right, bottom] = armed.reduce(
    (box, { ops }) => {
      const area = boundsOf(ops)
      return [Math.min(box[0], area[0]), Math.min(box[1], area[1]), Math.max(box[2], area[2]), Math.max(box[3], area[3])] as const
    },
    [0, 0, FRAME, FRAME] as readonly [number, number, number, number],
  )
  // Folga para a ponta da arma não encostar na beira.
  const side = Math.max(right - left + 24, bottom - top + 12)
  // O chão fica sempre na mesma altura do quadro, com ou sem armas.
  const box = [(left + right - side) / 2, bottom - side, side, side].map((value) => Math.round(value))
  return svg(armed.length > 0 ? box : [0, 0, FRAME, FRAME], body + front, attributes)
}

/** Arma sozinha para cartas e listas, num quadrado. */
export function weaponSvg(id: WeaponId, edition: EditionId | null = null, attributes = ''): string {
  const ops = weaponOps(id, edition, 1, [0, 0])
  const [left, top, right, bottom] = boundsOf(ops)
  const side = Math.max(right - left, bottom - top) + 16
  const box = [(left + right - side) / 2, (top + bottom - side) / 2, side, side].map((value) => Math.round(value))
  return svg(box, bodySvg(ops), attributes)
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
