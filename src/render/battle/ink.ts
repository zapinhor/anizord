import { CREAM, INK } from '../palette'
import type { Point } from '../geometry'

/** Traços de HQ usados pelos efeitos da luta: formas chapadas com contorno, sem brilho nem transparência. */

export function star(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, seed: number): void {
  const points = 12
  pen.beginPath()
  for (let index = 0; index < points * 2; index += 1) {
    const wave = 0.86 + 0.24 * Math.abs(Math.sin(seed * 9 + index * 2.4))
    const reach = radius * (index % 2 === 0 ? wave : 0.6)
    const angle = (index / points) * Math.PI + seed
    pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.86)
  }
  pen.closePath()
}

export function inked(pen: CanvasRenderingContext2D, color: string): void {
  pen.fillStyle = color
  pen.fill()
  pen.stroke()
}

export function dot(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  if (radius < 0.5) return
  pen.beginPath()
  pen.arc(x, y, radius, 0, Math.PI * 2)
  inked(pen, color)
}

/** Linha com contorno e miolo claro: feixes, raios e correntes. */
export function wire(pen: CanvasRenderingContext2D, line: readonly Point[], width: number, color: string, core: string | null = CREAM): void {
  if (width < 0.6) return
  pen.lineJoin = 'round'
  pen.lineCap = 'round'
  const passes: [string, number][] = [[INK, width * 1.8], [color, width]]
  if (core) passes.push([core, width * 0.36])
  for (const [stroke, thick] of passes) {
    pen.strokeStyle = stroke
    pen.lineWidth = thick
    pen.beginPath()
    for (const [x, y] of line) pen.lineTo(x, y)
    pen.stroke()
  }
  pen.strokeStyle = INK
}

/** Anel que abre: contorno, cor e contorno. */
export function ring(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, width: number, color: string, from = 0, to = Math.PI * 2, flat = 1): void {
  if (radius < 1 || width < 0.6) return
  for (const [stroke, thick] of [[INK, width * 1.9], [color, width]] as const) {
    pen.strokeStyle = stroke
    pen.lineWidth = thick
    pen.beginPath()
    pen.ellipse(x, y, radius, radius * flat, 0, from, to)
    pen.stroke()
  }
  pen.strokeStyle = INK
}

export function lettering(pen: CanvasRenderingContext2D, text: string, x: number, y: number, pixels: number, color: string, font: string, tilt = 0): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(tilt)
  pen.font = `700 ${Math.round(pixels)}px ${font}`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.lineWidth = Math.max(3, pixels * 0.2)
  pen.strokeStyle = INK
  pen.strokeText(text, 0, 0)
  pen.fillStyle = color
  pen.fillText(text, 0, 0)
  pen.restore()
}

export const pop = (progress: number) => (progress < 0.18 ? 0.5 + (progress / 0.18) * 0.65 : progress < 0.32 ? 1.15 - ((progress - 0.18) / 0.14) * 0.15 : 1)
