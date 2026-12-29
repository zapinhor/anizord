import { skinOf } from '@/data/editions'
import { SLOT_IDS } from '@/data/slots'
import { WEAPON_SLOTS, type WeaponId, type WeaponSlot } from '@/data/weapons'
import type { RobotParts } from '@/game/parts'
import type { RobotWeapons } from '@/game/weapons'
import { FRAME, JOINTS, LAYERS, type JointId } from '../frame'
import type { Point } from '../geometry'
import { CREAM, INK } from '../palette'
import type { Op } from '../pen'
import { boundsOf, drawJoint, type SetBySlot } from '../svg'
import { anchorOf, drawWeaponLayer, levelScale, WEAPON_AFTER, WEAPON_ART, type WeaponMove } from '../weapons'
import { layerPose } from './arms'
import type { Pose } from './pose'
import type { Track } from './timeline'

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
  readonly image: HTMLCanvasElement
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

interface ArmLayer extends Sprite {
  readonly move: WeaponMove
  readonly pivot: Point
}

/** Arma presa no robô. A origem dela cai em `at`, na junta `joint`. */
export interface Arm {
  readonly slot: WeaponSlot
  readonly id: WeaponId
  readonly joint: JointId | null
  readonly at: Point
  readonly scale: number
  readonly rest: number
  readonly muzzle: Point
  readonly layers: readonly ArmLayer[]
}

export type RigPiece = { readonly joint: JointId; readonly sprite: Sprite } | { readonly arm: Arm }
export type Rig = readonly RigPiece[]

export const setsOf = (parts: RobotParts): SetBySlot => Object.fromEntries(SLOT_IDS.map((slot) => [slot, skinOf(parts[slot].set, parts[slot].edition)])) as SetBySlot

function paint(ops: readonly Op[], scale: number): Sprite {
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
  return { image, left, top, width: image.width / scale, height: image.height / scale }
}

/** Pinta cada pedaço do robô e das armas uma vez, no tamanho da tela. Na luta só se carimba a imagem. */
export function buildRig(sets: SetBySlot, weapons: RobotWeapons, pixels: number): Rig {
  const zoom = pixels / FRAME
  const arms = WEAPON_SLOTS.flatMap((slot): Arm[] => {
    const weapon = weapons[slot]
    if (!weapon) return []
    const { at, joint, scale: base } = anchorOf(weapon.id, slot)
    const { layers, rest = 0, muzzle } = WEAPON_ART[weapon.id]
    const scale = base * levelScale(weapon.level)
    return [{ slot, id: weapon.id, joint, at, scale, rest, muzzle, layers: layers.map(({ move, pivot = [0, 0] }, index) => ({ ...paint(drawWeaponLayer(weapon.id, index, weapon.edition ?? null), zoom * scale), move, pivot })) }]
  })
  const body = LAYERS.flatMap(({ slot, joint }): RigPiece[] => [
    { joint, sprite: paint(drawJoint(sets[slot], joint), zoom) },
    ...arms.filter((arm) => !WEAPON_ART[arm.id].front && WEAPON_AFTER[arm.slot] === joint).map((arm) => ({ arm })),
  ])
  return [...body, ...arms.filter(({ id }) => WEAPON_ART[id].front).map((arm) => ({ arm }))]
}

export const armsOf = (rig: Rig): readonly Arm[] => rig.flatMap((piece) => ('arm' in piece ? [piece.arm] : []))

export interface Placement {
  /** Centro do corpo e linha do chão, em pixels da tela. */
  readonly x: number
  readonly ground: number
  readonly size: number
  /** 1 olha para a direita, -1 para a esquerda. */
  readonly facing: 1 | -1
}

const RADIANS = Math.PI / 180

const spin = ([x, y]: Point, degrees: number, [cx, cy]: Point = [0, 0]): Point => {
  const [cos, sin] = [Math.cos(degrees * RADIANS), Math.sin(degrees * RADIANS)]
  return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]
}

/** Lugar na tela de um ponto da arma, seguindo a pose do robô. */
export function pointOn({ joint, at, scale, rest }: Arm, [x, y]: Point, pose: Pose, place: Placement): Point {
  const [turnedX, turnedY] = spin([x * scale, y * scale], rest)
  let point: Point = [at[0] + turnedX, at[1] + turnedY]
  for (const link of joint ? [...CHAIN[joint]].reverse() : []) point = spin(point, pose.joints[link] ?? 0, JOINTS[link])
  const [bodyX, bodyY] = spin([point[0] - FEET.x, point[1] - FEET.y], pose.lean)
  const zoom = place.size / FRAME
  return [place.x + place.facing * zoom * (pose.forward + bodyX), place.ground + zoom * (bodyY - pose.up)]
}

function turnAround(pen: CanvasRenderingContext2D, [x, y]: Point, degrees: number): void {
  if (!degrees) return
  pen.translate(x, y)
  pen.rotate(degrees * RADIANS)
  pen.translate(-x, -y)
}

const TRAIL = 105

/** Rastro em lua crescente atrás da ponta da arma, chapado e com contorno. */
function drawTrail(pen: CanvasRenderingContext2D, [px, py]: Point, [mx, my]: Point, amount: number): void {
  const radius = Math.hypot(mx - px, my - py)
  const tip = Math.atan2(my - py, mx - px)
  const tail = tip - TRAIL * RADIANS * amount
  pen.beginPath()
  pen.arc(px, py, radius, tail, tip)
  for (let step = 0; step <= 10; step += 1) {
    const angle = tip + ((tail - tip) * step) / 10
    const inner = radius * (0.62 + 0.38 * (step / 10))
    pen.lineTo(px + Math.cos(angle) * inner, py + Math.sin(angle) * inner)
  }
  pen.closePath()
  pen.fillStyle = CREAM
  pen.fill()
  pen.lineWidth = 6
  pen.strokeStyle = INK
  pen.stroke()
}

const stamp = (pen: CanvasRenderingContext2D, { image, left, top, width, height }: Sprite) => pen.drawImage(image, left, top, width, height)

/** Camada solta da arma, para desenhar o que foi atirado. */
export function drawThrown(pen: CanvasRenderingContext2D, arm: Arm, [x, y]: Point, degrees: number, { size, facing }: Placement): void {
  const layer = arm.layers.find(({ move }) => move === 'sai')
  if (!layer) return
  const zoom = (size / FRAME) * arm.scale
  pen.save()
  pen.translate(x, y)
  pen.scale(facing * zoom, zoom)
  pen.rotate(degrees * RADIANS)
  pen.translate(-(layer.left + layer.width / 2), -(layer.top + layer.height / 2))
  stamp(pen, layer)
  pen.restore()
}

function drawArm(pen: CanvasRenderingContext2D, arm: Arm, track: Track, tick: number, pose: Pose): void {
  pen.translate(arm.at[0], arm.at[1])
  pen.scale(arm.scale, arm.scale)
  pen.rotate(arm.rest * RADIANS)
  for (const layer of arm.layers) {
    const { turn, x, y, wide, tall, hidden, trail } = layerPose(layer.move, arm.slot, track, tick, pose)
    if (hidden) continue
    pen.save()
    pen.translate(x, y)
    turnAround(pen, layer.pivot, turn)
    if (trail > 0) drawTrail(pen, layer.pivot, arm.muzzle, trail)
    if (wide !== 1 || tall !== 1) {
      // Quase de lado a peça some: segura uma espessura mínima.
      const width = Math.abs(wide) < 0.08 ? 0.08 : wide
      pen.translate(layer.pivot[0], layer.pivot[1])
      pen.scale(width, tall)
      pen.translate(-layer.pivot[0], -layer.pivot[1])
    }
    stamp(pen, layer)
    pen.restore()
  }
}

/** Pedaço voando depois da explosão: sai para longe, quica no chão e para. */
function scatter(index: number, age: number, height: number): { readonly x: number; readonly y: number; readonly turn: number } {
  const wild = Math.sin(index * 12.9898) * 43758.5453
  const chance = wild - Math.floor(wild)
  const time = Math.min(age, 46)
  const rise = 15 + chance * 17
  let [y, speed, land] = [0, rise, 0]
  const floor = 24 + chance * 26 - height
  for (let left = time; left > 0; left -= 1) {
    const share = Math.min(1, left)
    y += speed * share
    speed -= 1.7 * share
    if (y < floor) {
      y = floor
      speed = land < 2 ? -speed * 0.34 : 0
      land += 1
    }
  }
  const slide = time * (1 - time / 110)
  return { x: (5 - ((index * 5) % 11) * 2) * slide, y: -y, turn: (index % 2 ? 1 : -1) * (6 + chance * 12) * slide }
}

export interface RigMoment {
  readonly track: Track
  readonly tick: number
  /** Passos desde a explosão. Negativo ou zero: inteiro. */
  readonly burst: number
}

export function drawRig(pen: CanvasRenderingContext2D, rig: Rig, pose: Pose, { x, ground, size, facing }: Placement, { track, tick, burst }: RigMoment): void {
  const scale = size / FRAME
  pen.save()
  pen.translate(x + facing * pose.forward * scale, ground - pose.up * scale)
  pen.scale(facing * scale, scale)
  pen.rotate(pose.lean * RADIANS)
  pen.translate(-FEET.x, -FEET.y)
  rig.forEach((piece, index) => {
    const arm = 'arm' in piece ? piece.arm : null
    const broken = arm && track.breaks[arm.slot]
    if (broken !== null && broken !== undefined && tick >= broken) return
    const joint = 'arm' in piece ? piece.arm.joint : piece.joint
    pen.save()
    if (burst > 0) {
      const middle: Point = 'arm' in piece ? piece.arm.at : [piece.sprite.left + piece.sprite.width / 2, piece.sprite.top + piece.sprite.height / 2]
      const away = scatter(index, burst, FEET.y - middle[1])
      pen.translate(away.x, away.y)
      turnAround(pen, middle, away.turn)
    }
    for (const link of joint ? CHAIN[joint] : []) turnAround(pen, JOINTS[link], pose.joints[link] ?? 0)
    if ('arm' in piece) drawArm(pen, piece.arm, track, tick, pose)
    else stamp(pen, piece.sprite)
    pen.restore()
  })
  pen.restore()
}
