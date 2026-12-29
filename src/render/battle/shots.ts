import { WEAPONS, type WeaponId } from '@/data/weapons'
import type { Point } from '../geometry'
import { CREAM, ENERGY, INK, STEEL } from '../palette'
import { awayOf, RETURN_TICKS } from './arms'
import { POWER_COLORS } from './effects'
import { dot, inked, ring, star, wire } from './ink'
import { biteAt, clamp, ease, launchesOf } from './pose'
import { drawThrown, type Arm, type Placement } from './rig'
import { lastAt, usageAt, type Track, type Use } from './timeline'

/** Como o tiro de cada arma aparece. Armas de mão que só batem não estão aqui. */
type ShotKind = 'bala' | 'chumbo' | 'foguete' | 'granada' | 'mina' | 'parte' | 'bumerangue' | 'arpao' | 'feixe' | 'orbital' | 'raio' | 'chama' | 'gelo' | 'anel' | 'puxao' | 'pisada'

const SHOTS: Partial<Record<WeaponId, ShotKind>> = {
  metralhadora: 'bala',
  torreta: 'bala',
  drone: 'bala',
  escopeta: 'chumbo',
  misseis: 'foguete',
  morteiro: 'granada',
  mina: 'mina',
  punhoFoguete: 'parte',
  bumerangue: 'bumerangue',
  arpao: 'arpao',
  canhaoLaser: 'feixe',
  satelite: 'orbital',
  bobina: 'raio',
  chicote: 'raio',
  lancaChamas: 'chama',
  gelo: 'gelo',
  sino: 'anel',
  repulsor: 'anel',
  ima: 'puxao',
  mola: 'pisada',
}

export interface ShotScene {
  readonly pen: CanvasRenderingContext2D
  readonly track: Track
  readonly arm: Arm
  readonly tick: number
  /** Ponta da arma na tela. */
  readonly muzzle: Point
  /** Peito do rival. */
  readonly target: Point
  readonly place: Placement
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

/** Ponto no caminho em arco entre a arma e o rival, com a direção em graus. */
function along([x1, y1]: Point, [x2, y2]: Point, progress: number, height: number): { readonly at: Point; readonly angle: number } {
  const y = mix(y1, y2, progress) - Math.sin(Math.PI * progress) * height
  const slope = y2 - y1 - Math.cos(Math.PI * progress) * Math.PI * height
  return { at: [mix(x1, x2, progress), y], angle: Math.atan2(slope, x2 - x1) }
}

/** Projéteis no ar neste momento, de 0 (saiu) a 1 (chegou). */
function flights(use: Use, tick: number, least: number): readonly number[] {
  return launchesOf(use).flatMap((launch, index) => {
    const landed = use.landed[index] ?? use.hit
    const from = Math.min(launch, landed - least)
    return tick >= from && tick < landed ? [(tick - from) / Math.max(1, landed - from)] : []
  })
}

function flash({ pen, muzzle: [x, y], place }: ShotScene, use: Use, tick: number, color: string, big: number): void {
  const launch = lastAt(launchesOf(use), tick, (at) => at)
  if (launch === undefined || tick - launch > 3) return
  star(pen, x, y, place.size * big * (1 - (tick - launch) / 5), launch)
  inked(pen, color)
  star(pen, x, y, place.size * big * 0.5 * (1 - (tick - launch) / 5), launch + 1)
  pen.fillStyle = CREAM
  pen.fill()
}

function rocket(pen: CanvasRenderingContext2D, [x, y]: Point, angle: number, length: number, color: string, tick: number): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  const flame = length * (0.7 + 0.25 * Math.sin(tick * 3))
  pen.beginPath()
  for (const [px, py] of [[-0.45, -0.17], [-0.45 - flame / length, 0], [-0.45, 0.17]] as const) pen.lineTo(px * length, py * length)
  pen.closePath()
  inked(pen, '#FF9632')
  pen.beginPath()
  for (const [px, py] of [[-0.55, -0.34], [-0.35, -0.2], [0.2, -0.2], [0.55, 0], [0.2, 0.2], [-0.35, 0.2], [-0.55, 0.34]] as const) pen.lineTo(px * length, py * length)
  pen.closePath()
  inked(pen, color)
  pen.restore()
}

/** Labareda ou sopro gelado saindo da arma enquanto ela morde. */
function jet({ pen, track, arm, tick, muzzle, target, place }: ShotScene, colors: readonly [string, string, string]): void {
  const bite = biteAt(track, arm.slot, tick)
  if (bite < 0.05) return
  const [x, y] = muzzle
  const length = (Math.abs(target[0] - x) + place.size * 0.12) * bite
  const lift = target[1] - y
  colors.forEach((color, layer) => {
    const size = 1 - layer * 0.28
    const steps = 6
    const side = (sign: 1 | -1) =>
      Array.from({ length: steps + 1 }, (_, index): Point => {
        const far = index / steps
        const wave = 0.75 + 0.35 * Math.sin(tick * 1.4 - index * 1.7 + sign)
        return [x + place.facing * length * size * far, y + lift * 0.45 * far + sign * place.size * 0.085 * size * Math.sin(Math.PI * Math.min(0.92, 0.16 + far * 0.8)) * wave]
      })
    pen.beginPath()
    for (const [px, py] of [...side(-1), ...side(1).reverse()]) pen.lineTo(px, py)
    pen.closePath()
    pen.fillStyle = color
    pen.fill()
    if (layer === 0) pen.stroke()
  })
}

function thrown(scene: ShotScene, use: Use, kind: 'parte' | 'bumerangue' | 'arpao'): void {
  const { pen, arm, tick, muzzle, target, place, track } = scene
  const { from, to } = awayOf(use)
  if (tick < from || tick >= to) return
  const landed = use.landed.at(-1) ?? use.hit
  const out = clamp((tick - from) / Math.max(1, use.hit - from))
  const back = ease((tick - landed) / RETURN_TICKS)
  const progress = tick < landed ? out : 1 - back
  const height = kind === 'bumerangue' ? place.size * (tick < use.hit ? 0.16 : -0.12) : 0
  const { at } = along(muzzle, target, progress, height)
  if (kind === 'arpao') {
    const links = Array.from({ length: 9 }, (_, index): Point => {
      const far = index / 8
      return [mix(muzzle[0], at[0], far), mix(muzzle[1], at[1], far) + Math.sin(far * Math.PI) * place.size * 0.03 * (tick < landed ? 1 : 0)]
    })
    wire(pen, links, place.size * 0.012, STEEL, null)
  }
  if (kind === 'parte' && tick < landed) {
    pen.lineWidth = Math.max(2, place.size * 0.011)
    rocket(pen, [at[0] - place.facing * place.size * 0.07, at[1]], place.facing === 1 ? 0 : Math.PI, place.size * 0.09, STEEL, tick)
  }
  if (track.breaks[arm.slot] === undefined) drawThrown(pen, arm, at, kind === 'bumerangue' ? tick * 42 : 0, place)
}

function zigzag([x1, y1]: Point, [x2, y2]: Point, wild: number, tick: number): readonly Point[] {
  const steps = 7
  return Array.from({ length: steps + 1 }, (_, index) => {
    const far = index / steps
    const off = index === 0 || index === steps ? 0 : Math.sin(index * 5.3 + Math.floor(tick) * 2.1) * wild
    return [mix(x1, x2, far) + off * 0.4, mix(y1, y2, far) + off] as Point
  })
}

/** Desenha o que a arma tem no ar: projéteis, feixes, labaredas e ondas. */
export function drawShots(scene: ShotScene): void {
  const { pen, track, arm, tick, muzzle, target, place } = scene
  const kind = SHOTS[arm.id]
  if (!kind) return
  const { size, ground, facing } = place
  const color = POWER_COLORS[WEAPONS[arm.id].power]
  pen.strokeStyle = INK
  pen.lineJoin = 'round'
  pen.lineWidth = Math.max(2, size * 0.011)
  if (kind === 'chama') return jet(scene, ['#FF5924', '#FFC01C', CREAM])
  if (kind === 'gelo') return jet(scene, ['#6DB2FF', ENERGY.core, '#FFFFFF'])
  const use = usageAt(track, arm.slot, tick)
  if (!use || (use.stopped !== null && tick >= use.stopped)) return
  const age = tick - use.launch

  switch (kind) {
    case 'bala':
      for (const progress of flights(use, tick, 4)) {
        const { at } = along(muzzle, target, progress, 0)
        wire(pen, [[at[0] - facing * size * 0.075, at[1]], at], size * 0.016, '#FFC01C')
      }
      flash(scene, use, tick, '#FFC01C', 0.06)
      return
    case 'chumbo':
      if (age >= 0 && age < 5) {
        const far = Math.min(1, (age + 1) / 3)
        for (let index = -2; index <= 2; index += 1) {
          const end: Point = [mix(muzzle[0], target[0], far), mix(muzzle[1], target[1] + index * size * 0.085, far)]
          wire(pen, [[mix(muzzle[0], end[0], 0.45), mix(muzzle[1], end[1], 0.45)], end], size * 0.013 * (1 - age / 6), '#FF9632')
        }
      }
      flash(scene, use, tick, '#FF9632', 0.13)
      return
    case 'foguete':
      for (const progress of flights(use, tick, 11)) {
        const height = size * 0.26
        for (const lag of [0.3, 0.2, 0.1]) {
          if (progress < lag) continue
          const puff = along(muzzle, target, progress - lag, height).at
          dot(pen, puff[0], puff[1], size * 0.026 * (1.3 - lag * 2), CREAM)
        }
        const { at, angle } = along(muzzle, target, progress, height)
        rocket(pen, at, angle, size * 0.12, color, tick)
      }
      return
    case 'granada':
      for (const progress of flights(use, tick, 15)) {
        const { at } = along(muzzle, target, progress, size * 0.5)
        dot(pen, at[0], at[1], size * 0.05, STEEL)
        dot(pen, at[0] - size * 0.014, at[1] - size * 0.014, size * 0.017, tick % 4 < 2 ? '#FF5924' : CREAM)
      }
      flash(scene, use, tick, CREAM, 0.1)
      return
    case 'mina':
      for (const progress of flights(use, tick, 8)) {
        const { at } = along(muzzle, [target[0], ground - size * 0.03], progress, size * 0.06)
        dot(pen, at[0], at[1], size * 0.038, '#443750')
        dot(pen, at[0], at[1] - size * 0.026, size * 0.014, tick % 4 < 2 ? '#FF5924' : CREAM)
      }
      return
    case 'parte':
    case 'bumerangue':
    case 'arpao':
      return thrown(scene, use, kind)
    case 'feixe':
      if (tick < use.launch) {
        star(pen, muzzle[0], muzzle[1], size * 0.09 * ease((tick - use.from) / Math.max(1, use.launch - use.from)), tick * 0.4)
        inked(pen, ENERGY.light)
      } else if (age < 9) {
        wire(pen, [muzzle, [target[0] + facing * size * 0.1, target[1]]], size * 0.1 * (age < 5 ? 1 : 1 - (age - 5) / 4) * (0.9 + 0.1 * Math.sin(tick * 4)), ENERGY.light)
        star(pen, target[0], target[1], size * 0.13 * (1 - age / 10), tick)
        inked(pen, ENERGY.core)
      }
      return
    case 'orbital': {
      const x = target[0]
      if (tick < use.launch) {
        const ready = clamp((tick - use.from) / Math.max(1, use.launch - use.from))
        ring(pen, x, ground, size * (0.36 - 0.16 * ready), size * 0.016, '#FF5924', 0, Math.PI * 2, 0.22)
        wire(pen, [[x, -10], [x, ground]], size * 0.006, '#FF5924', null)
      } else if (age < 14) {
        const thick = size * 0.24 * (age < 9 ? 1 : 1 - (age - 9) / 5)
        wire(pen, [[x, -size], [x, ground - thick * 0.3]], thick, ENERGY.light)
        star(pen, x, ground - size * 0.03, size * 0.22 * (1 - age / 16), tick)
        inked(pen, ENERGY.core)
      }
      return
    }
    case 'raio':
      if (tick >= use.hit - 1 && tick < use.hit + 6) {
        wire(pen, zigzag(muzzle, target, size * 0.07, tick), size * 0.024 * (1 - (tick - use.hit) / 8), ENERGY.light)
      }
      return
    case 'anel':
    case 'puxao':
      for (const late of [0, 3, 6]) {
        const progress = (age - late) / 11
        if (progress < 0 || progress >= 1) continue
        const reach = Math.abs(target[0] - muzzle[0]) + size * 0.1
        const far = kind === 'puxao' ? 1 - progress : progress
        // Só a metade virada para o rival.
        const middle = facing === 1 ? 0 : Math.PI
        ring(pen, muzzle[0], muzzle[1], size * 0.06 + reach * far, size * 0.024 * (1 - progress * 0.6), kind === 'puxao' ? '#FF7468' : color, middle - 0.75, middle + 0.75)
      }
      return
    case 'pisada':
      if (tick >= use.hit && tick < use.hit + 11) ring(pen, (place.x + target[0]) / 2, ground, size * (0.1 + 0.05 * (tick - use.hit)), size * 0.022 * (1 - (tick - use.hit) / 12), CREAM, Math.PI, Math.PI * 2, 0.24)
  }
}

