import { CREAM, INK } from '../palette'
import { inked } from './ink'
import { clamp, ease } from './pose'
import type { Placement } from './rig'

const ribbon = '#E0294A'

/** O piloto da cabeça é ejetado, sobe e desce balançando de paraquedas. */
export function drawParachute(pen: CanvasRenderingContext2D, photo: HTMLImageElement, age: number, { x, ground, size, facing }: Placement): void {
  const up = clamp(age / 16)
  const down = clamp((age - 18) / 70)
  const open = ease((age - 13) / 7)
  const swing = Math.sin(age * 0.13) * 0.2 * open
  const radius = size * 0.085
  pen.save()
  pen.translate(x - facing * size * 0.1 * up + Math.sin(age * 0.07) * size * 0.05, ground - size * (0.5 + 0.42 * (1 - (1 - up) ** 2) - 0.5 * down))
  pen.rotate(swing)
  pen.strokeStyle = INK
  pen.lineJoin = 'round'
  pen.lineWidth = Math.max(2, size * 0.009)
  if (open > 0.05) {
    const wide = size * 0.19 * open
    const top = -size * 0.3 * open
    pen.beginPath()
    for (const share of [-1, -0.35, 0.35, 1]) {
      pen.moveTo(share * wide, top)
      pen.lineTo(0, -radius * 0.8)
    }
    pen.stroke()
    pen.beginPath()
    pen.ellipse(0, top, wide, wide * 0.72, 0, Math.PI, Math.PI * 2)
    for (let index = 0; index < 4; index += 1) pen.quadraticCurveTo(wide * (0.75 - index * 0.5), top - wide * 0.2, wide * (0.5 - index * 0.5), top)
    pen.closePath()
    inked(pen, '#1FB873')
    pen.beginPath()
    pen.ellipse(0, top, wide * 0.42, wide * 0.72, 0, Math.PI, Math.PI * 2)
    pen.quadraticCurveTo(0, top - wide * 0.2, -wide * 0.42, top)
    inked(pen, CREAM)
  }
  pen.beginPath()
  pen.arc(0, 0, radius, 0, Math.PI * 2)
  inked(pen, CREAM)
  if (photo.complete && photo.naturalWidth > 0) {
    pen.save()
    pen.clip()
    const side = Math.min(photo.naturalWidth, photo.naturalHeight)
    pen.drawImage(photo, (photo.naturalWidth - side) / 2, 0, side, side, -radius, -radius, radius * 2, radius * 2)
    pen.restore()
    pen.stroke()
  }
  pen.restore()
}

/** Medalha que cai na frente do vencedor e balança até parar. */
export function drawMedal(pen: CanvasRenderingContext2D, age: number, { x, ground, size }: Placement): void {
  const fall = clamp((age - 24) / 9)
  if (fall <= 0) return
  const settle = Math.max(0, age - 33)
  const unit = size * 0.0021
  pen.save()
  pen.translate(x, mixDown(fall, ground - size * 0.86) + Math.sin(settle * 0.9) * size * 0.03 * Math.exp(-settle / 7))
  pen.rotate(Math.sin(settle * 0.45) * 0.16 * Math.exp(-settle / 14))
  pen.scale(unit, unit)
  pen.strokeStyle = INK
  pen.lineJoin = 'round'
  pen.lineWidth = 7
  const shape = (points: readonly (readonly [number, number])[], color: string) => {
    pen.beginPath()
    for (const [px, py] of points) pen.lineTo(px, py)
    pen.closePath()
    inked(pen, color)
  }
  shape([[-52, -70], [52, -70], [52, 26], [0, 62], [-52, 26]], ribbon)
  shape([[-16, -70], [16, -70], [16, 51], [0, 62], [-16, 51]], CREAM)
  shape(Array.from({ length: 16 }, (_, index) => {
    const reach = index % 2 ? 47 : 58
    const angle = (index / 16) * Math.PI * 2 - Math.PI / 2
    return [Math.cos(angle) * reach, 96 + Math.sin(angle) * reach] as const
  }), '#FFC01C')
  shape([[0, 66], [27, 96], [0, 126], [-27, 96]], '#FFE672')
  pen.restore()
}

const mixDown = (fall: number, floor: number) => -80 + (floor + 80) * fall * fall
