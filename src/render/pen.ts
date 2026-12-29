import { contains, crossings, cut, disc, extent, pathOf, points, segment, type Point, type Polygon } from './geometry'
import { CREAM, ENERGY, INK, IVORY, JOINT, STEEL, type Family } from './palette'

/** Um traço pronto: cor, caminho SVG e, quando é linha, a grossura. */
export type Op = readonly [color: string, path: string, width?: number]

export interface PlateOptions {
  /** Grossura do contorno. */
  readonly w?: number
  /** Fatia iluminada em cima (0 a 1). */
  readonly hi?: number
  /** Fatia em sombra, embaixo à direita (0 a 1). */
  readonly sh?: number
  /** Fatia com retícula, embaixo à esquerda (0 a 1). */
  readonly dots?: number
  /** Quantidade de riscos de hachura na borda inferior. */
  readonly hatch?: number
}

const LIGHT: Point = [-0.29, -0.96]
const SHADE: Point = [0.82, 0.57]
const HALFTONE: Point = [-0.5, 0.87]
const STROKE: Point = [0.68, -0.73]
const ACROSS: Point = [0.73, 0.68]
const GRID = { x: 7.4, y: 6.8 } as const
const HATCH_LENGTHS = [0.42, 0.62, 0.5, 0.74, 0.46, 0.66] as const

/** Desenha no estilo de HQ impressa: tinta grossa, cortes secos de cor, retícula e hachura. */
export class Pen {
  readonly ops: Op[] = []

  /** Placa chanfrada com luz, sombra, retícula e hachura já aplicadas. */
  plate(family: Family, shape: string, { w = 8, hi = 0.2, sh = 0.28, dots = 0.42, hatch = 5 }: PlateOptions = {}): this {
    const polygon = points(shape)
    this.fill(family.base, polygon)
    this.slice(family.light, polygon, LIGHT, hi)
    this.slice(family.shade, polygon, SHADE, sh)
    if (dots > 0) this.halftone(polygon, dots, sh)
    if (hatch > 0) this.hatching(polygon, hatch, sh)
    return this.line(INK, pathOf(polygon), w)
  }

  /** Massa preta: vãos, encaixes e sombras profundas. */
  ink(shape: string, w = 8): this {
    const path = pathOf(points(shape))
    this.ops.push([INK, path])
    return this.line(INK, path, w)
  }

  /** Forma chapada, sem contorno. */
  flat(color: string, shape: string): this {
    return this.fill(color, points(shape))
  }

  path(color: string, path: string, outline = 0): this {
    this.ops.push([color, path])
    return outline ? this.line(INK, path, outline) : this
  }

  line(color: string, path: string, width: number): this {
    this.ops.push([color, path, width])
    return this
  }

  stroke(color: string, x1: number, y1: number, x2: number, y2: number, width = 5): this {
    return this.line(color, segment([x1, y1], [x2, y2]), width)
  }

  /** Eixo escuro com aro de metal. */
  joint(x: number, y: number, r: number): this {
    this.path(INK, disc(x, y, r)).path(STEEL, disc(x, y, r * 0.8)).path(JOINT, disc(x + r * 0.05, y + r * 0.06, r * 0.72))
    this.path(INK, disc(x, y, r * 0.6)).path(JOINT, disc(x, y, r * 0.42))
    return this.stroke(IVORY.base, x - r * 0.18, y, x + r * 0.18, y, Math.max(3, r * 0.12))
  }

  /** Núcleo de energia dentro de um eixo. */
  core(x: number, y: number, r: number): this {
    this.path(INK, disc(x, y, r)).path(STEEL, disc(x, y, r * 0.8)).path(INK, disc(x + r * 0.04, y + r * 0.05, r * 0.64))
    this.path(ENERGY.base, disc(x, y, r * 0.44)).path(ENERGY.core, disc(x, y + r * 0.04, r * 0.24))
    return this.stroke('#FFFFFF', x - r * 0.2, y - r * 0.24, x + r * 0.14, y - r * 0.24, Math.max(2.5, r * 0.11))
  }

  /** Visor ou lente: a parte mais clara do robô. */
  visor(shape: string, w = 8): this {
    const polygon = points(shape)
    this.fill(ENERGY.light, polygon)
    this.slice(ENERGY.deep, polygon, [0.1, 1], 0.32)
    return this.line(INK, pathOf(polygon), w)
  }

  /** Fresta acesa. */
  slit(x1: number, y1: number, x2: number, y2: number, width = 7, color: string = ENERGY.light): this {
    return this.stroke(INK, x1, y1, x2, y2, width + 6).stroke(color, x1, y1, x2, y2, width)
  }

  rivet(x: number, y: number): this {
    return this.path(INK, disc(x, y, 5)).path(IVORY.base, disc(x - 1.2, y - 1.4, 2.4))
  }

  /** Duas faixas pintadas, como marca de fábrica. */
  decal(x: number, y: number, size = 20): this {
    const bar = (dx: number) => `${x + dx + size * 0.45},${y} ${x + dx + size * 0.95},${y} ${x + dx + size * 0.5},${y + size} ${x + dx},${y + size}`
    return this.flat(CREAM, bar(0)).flat(CREAM, bar(size * 0.85))
  }

  /** Lasca de luz na quina da placa. */
  nick(x: number, y: number): this {
    return this.flat(CREAM, `${x},${y} ${x + 16},${y - 8} ${x + 7},${y + 1} ${x + 8},${y + 4} ${x},${y + 4}`)
  }

  private fill(color: string, polygon: Polygon): this {
    const path = pathOf(polygon)
    if (path) this.ops.push([color, path])
    return this
  }

  private slice(color: string, polygon: Polygon, direction: Point, share: number): void {
    if (share <= 0) return
    const [min, max] = extent(polygon, direction)
    this.fill(color, cut(polygon, direction, max - (max - min) * share))
  }

  /** Pontos regulares que engordam para baixo. Param antes da sombra. */
  private halftone(polygon: Polygon, share: number, shade: number): void {
    const [min, max] = extent(polygon, HALFTONE)
    const [shadeMin, shadeMax] = extent(polygon, SHADE)
    const [left, right] = extent(polygon, [1, 0])
    const [top, bottom] = extent(polygon, [0, 1])
    const start = max - (max - min) * share
    const shadeStart = shadeMax - (shadeMax - shadeMin) * shade
    const sizes = [2.1, 2.8, 3.5].map((width) => ({ width, path: '' }))
    for (let row = Math.ceil(top / GRID.y); row * GRID.y < bottom; row += 1) {
      const shift = row % 2 === 0 ? 0 : GRID.x / 2
      for (let column = Math.floor(left / GRID.x); column * GRID.x + shift < right; column += 1) {
        const point: Point = [column * GRID.x + shift, row * GRID.y]
        const depth = (point[0] * HALFTONE[0] + point[1] * HALFTONE[1] - start) / (max - start)
        if (depth <= 0 || point[0] * SHADE[0] + point[1] * SHADE[1] > shadeStart || !contains(polygon, point)) continue
        const size = sizes[Math.min(2, Math.floor(depth * 3))]
        if (size) size.path += `${segment(point, [point[0] + 0.1, point[1]])}`
      }
    }
    for (const { width, path } of sizes) if (path) this.line(INK, path, width)
  }

  /** Riscos paralelos que sobem da borda inferior, em volta do corte da sombra. */
  private hatching(polygon: Polygon, count: number, shade: number): void {
    const [min, max] = extent(polygon, ACROSS)
    const start = max - (max - min) * Math.min(0.9, shade * 1.25)
    let path = ''
    for (let index = 0; index < count; index += 1) {
      const level = start + index * 6.6
      if (level > max - 5) break
      const [enter, leave] = crossings(polygon, [ACROSS[0] * level, ACROSS[1] * level], STROKE)
      if (enter === undefined || leave === undefined) continue
      const length = (leave - enter) * (HATCH_LENGTHS[index % HATCH_LENGTHS.length] ?? 0.5)
      const at = (distance: number): Point => [ACROSS[0] * level + STROKE[0] * distance, ACROSS[1] * level + STROKE[1] * distance]
      path += segment(at(enter), at(enter + Math.min(length, 46)))
    }
    if (path) this.line(INK, path, 2.3)
  }
}
