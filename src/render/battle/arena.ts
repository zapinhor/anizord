import { CREAM, INK } from '../palette'

const SAND = '#E9CFA6'
const FAR = '#E3BE8A'
const NEAR = '#C98F5C'
const GROUND = '#D8A56D'
const GROUND_SHADE = '#B87D4E'

type Shape = readonly (readonly [number, number])[]

/** Ferro-velho em silhueta: medidas em alturas de tela, a partir do chão. */
const FAR_SHAPES: readonly Shape[] = [
  [[-1.5, 0], [-1.45, 0.3], [-1.3, 0.3], [-1.28, 0.42], [-1.1, 0.42], [-1.05, 0.2], [-0.9, 0.2], [-0.88, 0]],
  [[-0.7, 0], [-0.66, 0.5], [-0.3, 0.62], [-0.29, 0.58], [-0.6, 0.47], [-0.58, 0]],
  [[0.05, 0], [0.1, 0.26], [0.26, 0.34], [0.44, 0.3], [0.5, 0.14], [0.6, 0]],
  [[0.75, 0], [0.75, 0.36], [0.7, 0.36], [0.7, 0.54], [0.95, 0.54], [0.95, 0.36], [0.9, 0.36], [0.9, 0]],
  [[1.1, 0], [1.16, 0.22], [1.3, 0.22], [1.34, 0.32], [1.52, 0.32], [1.56, 0]],
]
const NEAR_SHAPES: readonly Shape[] = [
  [[-1.4, 0], [-1.36, 0.13], [-1.22, 0.16], [-1.16, 0.08], [-1.02, 0.1], [-0.98, 0]],
  [[-0.45, 0], [-0.42, 0.09], [-0.26, 0.12], [-0.2, 0.05], [-0.14, 0]],
  [[0.42, 0], [0.44, 0.1], [0.58, 0.1], [0.6, 0.16], [0.72, 0.16], [0.74, 0]],
  [[1.05, 0], [1.08, 0.08], [1.2, 0.13], [1.34, 0.07], [1.38, 0]],
]

export interface ArenaSize {
  readonly width: number
  readonly height: number
  readonly ground: number
  readonly ratio: number
}

function layer({ width, height, ratio }: ArenaSize, draw: (pen: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const image = document.createElement('canvas')
  image.width = Math.ceil(width * ratio)
  image.height = Math.ceil(height * ratio)
  const pen = image.getContext('2d')
  if (pen) {
    pen.scale(ratio, ratio)
    pen.lineJoin = 'round'
    pen.lineCap = 'round'
    draw(pen)
  }
  return image
}

function shapes(pen: CanvasRenderingContext2D, list: readonly Shape[], { width, height, ground }: ArenaSize, color: string, line: number): void {
  for (const shape of list) {
    pen.beginPath()
    for (const [x, y] of shape) pen.lineTo(width / 2 + x * height, ground - y * height)
    pen.closePath()
    pen.fillStyle = color
    pen.fill()
    if (line > 0) {
      pen.lineWidth = line
      pen.strokeStyle = INK
      pen.stroke()
    }
  }
}

export interface Backdrop {
  readonly sky: HTMLCanvasElement
  readonly far: HTMLCanvasElement
  readonly near: HTMLCanvasElement
}

/** Pinta o cenário uma vez por tamanho de tela, em três camadas que se movem em velocidades diferentes. */
export function buildBackdrop(size: ArenaSize): Backdrop {
  const { width, height, ground } = size
  return {
    sky: layer(size, (pen) => {
      pen.fillStyle = CREAM
      pen.fillRect(0, 0, width, height)
      pen.fillStyle = SAND
      const gap = Math.max(9, height * 0.032)
      for (let row = 0; row * gap < ground; row += 1) {
        // Os pontos engordam perto do horizonte, como em impressão antiga.
        const radius = gap * 0.42 * (row * gap) / ground
        if (radius < 0.6) continue
        for (let column = 0; column * gap < width + gap; column += 1) {
          pen.beginPath()
          pen.arc(column * gap + (row % 2 ? gap / 2 : 0), row * gap, radius, 0, Math.PI * 2)
          pen.fill()
        }
      }
      pen.fillStyle = GROUND
      pen.fillRect(0, ground, width, height - ground)
      pen.fillStyle = GROUND_SHADE
      pen.fillRect(0, ground + (height - ground) * 0.62, width, height)
      pen.fillStyle = INK
      pen.fillRect(0, ground - 1.5, width, 3)
      pen.strokeStyle = INK
      pen.lineWidth = 2
      for (let index = 0; index < width / 46; index += 1) {
        const x = index * 46 + ((index * 29) % 31)
        const y = ground + 9 + ((index * 17) % Math.max(8, Math.round((height - ground) * 0.5)))
        pen.beginPath()
        pen.moveTo(x, y)
        pen.lineTo(x + 14 + ((index * 7) % 12), y)
        pen.stroke()
      }
    }),
    far: layer(size, (pen) => shapes(pen, FAR_SHAPES, size, FAR, 0)),
    near: layer(size, (pen) => shapes(pen, NEAR_SHAPES, size, NEAR, 2.5)),
  }
}

/** Prensa que fecha a arena. `edge` é a face que encosta no robô; `facing` aponta para dentro. */
export function drawPress(pen: CanvasRenderingContext2D, { width, height, ground }: ArenaSize, edge: number, facing: 1 | -1): void {
  if (edge < -4 || edge > width + 4) return
  const thick = height * 0.12
  const outer = facing === 1 ? -4 : width + 4
  pen.save()
  pen.strokeStyle = INK
  pen.lineWidth = 3
  pen.fillStyle = '#443750'
  pen.fillRect(Math.min(outer, edge), height * 0.08, Math.abs(edge - outer), ground - height * 0.08)
  const left = facing === 1 ? edge - thick : edge
  pen.beginPath()
  pen.rect(left, height * 0.05, thick, ground - height * 0.05)
  pen.fillStyle = '#FFC01C'
  pen.fill()
  pen.save()
  pen.clip()
  pen.fillStyle = INK
  for (let y = -thick; y < height + thick; y += thick * 1.1) {
    pen.beginPath()
    pen.moveTo(left, y)
    pen.lineTo(left + thick, y + thick * facing * -0.8 + thick * 0.4)
    pen.lineTo(left + thick, y + thick * facing * -0.8 + thick * 0.95)
    pen.lineTo(left, y + thick * 0.55)
    pen.fill()
  }
  pen.restore()
  pen.stroke()
  pen.restore()
}
