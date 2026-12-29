export type Point = readonly [x: number, y: number]
export type Polygon = readonly Point[]

/** Lê "x,y x,y x,y". */
export function points(text: string): Polygon {
  return text
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number)
      if (x === undefined || y === undefined || Number.isNaN(x) || Number.isNaN(y)) throw new Error(`Ponto inválido: "${pair}"`)
      return [x, y] as const
    })
}

const round = (value: number) => Math.round(value * 10) / 10

export const pathOf = (polygon: Polygon) =>
  polygon.length < 3 ? '' : `M${polygon.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`

export const segment = (from: Point, to: Point) => `M${round(from[0])} ${round(from[1])}L${round(to[0])} ${round(to[1])}`

export const disc = (x: number, y: number, rx: number, ry = rx) =>
  `M${round(x - rx)} ${round(y)}a${round(rx)} ${round(ry)} 0 1 0 ${round(2 * rx)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-2 * rx)} 0Z`

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]

export function extent(polygon: Polygon, direction: Point): readonly [min: number, max: number] {
  const values = polygon.map((point) => dot(point, direction))
  return [Math.min(...values), Math.max(...values)]
}

/** Parte do polígono em que a projeção em `direction` passa de `limit`. */
export function cut(polygon: Polygon, direction: Point, limit: number): Polygon {
  const result: Point[] = []
  polygon.forEach((current, index) => {
    const next = polygon[(index + 1) % polygon.length] ?? current
    const a = dot(current, direction) - limit
    const b = dot(next, direction) - limit
    if (a >= 0) result.push(current)
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b)
      result.push([current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t])
    }
  })
  return result
}

export function contains(polygon: Polygon, [x, y]: Point): boolean {
  let inside = false
  polygon.forEach(([ax, ay], index) => {
    const [bx, by] = polygon[(index + 1) % polygon.length] ?? [ax, ay]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  })
  return inside
}

/** Onde a reta que passa por `origin` entra e sai do polígono, em distância ao longo de `direction`. */
export function crossings(polygon: Polygon, origin: Point, direction: Point): number[] {
  const normal: Point = [-direction[1], direction[0]]
  const level = dot(origin, normal)
  const found: number[] = []
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length] ?? a
    const da = dot(a, normal) - level
    const db = dot(b, normal) - level
    if (da >= 0 === db >= 0) return
    const t = da / (da - db)
    found.push(dot([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], direction) - dot(origin, direction))
  })
  return found.sort((a, b) => a - b)
}
