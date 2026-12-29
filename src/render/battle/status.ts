import type { Status } from '@/game/battle/events'
import type { Point } from '../geometry'
import { CREAM, ENERGY, INK } from '../palette'
import { dot, inked, ring, star } from './ink'
import type { Placement } from './rig'
import type { Track } from './timeline'

type Mark = (pen: CanvasRenderingContext2D, head: Point, place: Placement, tick: number, grown: number) => void

/** Sinal de cada estado em volta do robô, para dar para entender a luta sem ler. */
const MARKS: Partial<Record<Status, Mark>> = {
  atordoado: (pen, [x, y], { size }, tick, grown) => {
    for (let index = 0; index < 3; index += 1) {
      const angle = tick * 0.22 + (index * Math.PI * 2) / 3
      star(pen, x + Math.cos(angle) * size * 0.13, y - size * 0.1 + Math.sin(angle) * size * 0.035, size * 0.034 * grown, index)
      inked(pen, '#FFC01C')
    }
  },
  protegido: (pen, _, { x, ground, size, facing }, tick, grown) => {
    const middle = facing === 1 ? 0 : Math.PI
    for (const [offset, width] of [[0, 0.02], [0.03, 0.009]] as const) ring(pen, x - facing * size * 0.08, ground - size * 0.34, size * (0.47 + offset) * (0.8 + 0.2 * grown), size * width * grown * (0.9 + 0.1 * Math.sin(tick * 0.5)), ENERGY.light, middle - 1.15, middle + 1.15)
  },
  enfraquecido: (pen, [x, y], { size }, tick, grown) => {
    for (const side of [-1, 1]) {
      const drop = ((tick * 0.05 + (side > 0 ? 0.5 : 0)) % 1) * size * 0.1
      const arm = size * 0.03 * grown
      pen.beginPath()
      for (const [px, py] of [[-0.5, -1.4], [0.5, -1.4], [0.5, 0], [1.2, 0], [0, 1.4], [-1.2, 0], [-0.5, 0]] as const) pen.lineTo(x + side * size * 0.17 + px * arm, y - size * 0.06 + drop + py * arm)
      pen.closePath()
      inked(pen, '#BB8CFF')
    }
  },
  gelado: (pen, _, { x, ground, size }, __, grown) => {
    for (const [offset, height] of [[-0.24, 0.12], [-0.13, 0.2], [0.02, 0.13], [0.14, 0.22], [0.25, 0.11]] as const) {
      pen.beginPath()
      pen.moveTo(x + (offset - 0.055) * size, ground + size * 0.02)
      pen.lineTo(x + offset * size, ground - height * size * grown)
      pen.lineTo(x + (offset + 0.055) * size, ground + size * 0.02)
      pen.closePath()
      inked(pen, ENERGY.core)
    }
  },
  cego: (pen, [x, y], { size }, tick, grown) => {
    for (let index = 0; index < 5; index += 1) {
      const angle = index * 1.26 + tick * 0.03
      dot(pen, x + Math.cos(angle) * size * 0.1, y + size * 0.03 + Math.sin(angle * 1.3) * size * 0.055, size * (0.062 + 0.014 * Math.sin(index * 2 + tick * 0.16)) * grown, index % 2 ? CREAM : '#E0C7A5')
    }
  },
}

/** Sinais dos estados ativos. Entram e saem crescendo, sem piscar. */
export function drawStatus(pen: CanvasRenderingContext2D, track: Track, tick: number, head: Point, place: Placement): void {
  pen.strokeStyle = INK
  pen.lineJoin = 'round'
  pen.lineWidth = Math.max(2, place.size * 0.01)
  const shown = new Map<Status, number>()
  for (const { from, to, status } of track.status) {
    if (tick < from || tick >= to) continue
    shown.set(status, Math.max(shown.get(status) ?? 0, Math.min(1, (tick - from) / 4 + 0.2, (to - tick) / 4)))
  }
  for (const [status, grown] of shown) MARKS[status]?.(pen, head, place, tick, grown)
}
