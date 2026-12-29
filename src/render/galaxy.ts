import { createRng, type Rng } from '@/game/rng'
import type { PilotPack } from '@/data/packs'
import { CREAM, INK } from './palette'

export type UniverseId = PilotPack['id']

/** Como cada universo é por dentro. A galáxia é desenhada de cima; quem inclina e gira é a tela. */
interface Galaxy {
  readonly seed: number
  /** Do disco escuro até a luz dos braços. */
  readonly tones: readonly [deep: string, disc: string, arm: string, light: string]
  /** Nuvens onde nascem estrelas. */
  readonly spark: string
  readonly arms: number
  /** Voltas que cada braço dá até a borda. */
  readonly twist: number
  readonly width: number
  /** Quanto os braços saem da linha. */
  readonly wild: number
  /** ponto: núcleo aceso. barra: braços saem de uma barra. anel: um aro em volta. buraco: centro escuro. */
  readonly core: 'ponto' | 'barra' | 'anel' | 'buraco'
  readonly tilt: number
}

export const GALAXIES: Readonly<Record<UniverseId, Galaxy>> = {
  geral: { seed: 31, tones: ['#251C5E', '#3F3AA8', '#6F7BF2', '#C9D4FF'], spark: '#53FFDF', arms: 2, twist: 1.15, width: 21, wild: 3, core: 'ponto', tilt: -32 },
  ataque: { seed: 7, tones: ['#5A1428', '#A5261F', '#FF5924', '#FFC01C'], spark: '#FFF0CD', arms: 2, twist: 0.7, width: 27, wild: 5, core: 'barra', tilt: -24 },
  resistencia: { seed: 12, tones: ['#1B2A6B', '#2348B8', '#4E94F5', '#BFE0FF'], spark: '#FFE672', arms: 5, twist: 0.35, width: 12, wild: 2, core: 'anel', tilt: -18 },
  velocidade: { seed: 44, tones: ['#6B3A12', '#B8700E', '#FFC01C', '#FFF0B0'], spark: '#FF5924', arms: 4, twist: 1.5, width: 10, wild: 1, core: 'ponto', tilt: -40 },
  laser: { seed: 23, tones: ['#5C1236', '#A5173A', '#FF5F6E', '#FFC4B8'], spark: '#53FFDF', arms: 3, twist: 0.85, width: 16, wild: 2, core: 'barra', tilt: -28 },
  magia: { seed: 58, tones: ['#2F1862', '#5B32AE', '#9A66F5', '#E3CCFF'], spark: '#FF93D2', arms: 4, twist: 0.95, width: 17, wild: 4, core: 'ponto', tilt: -22 },
  maldicao: { seed: 66, tones: ['#1E2E1A', '#3F5A22', '#86B133', '#DDF07A'], spark: '#BB8CFF', arms: 3, twist: 1.25, width: 18, wild: 6, core: 'buraco', tilt: -35 },
  cura: { seed: 73, tones: ['#0F4A42', '#138059', '#3FD693', '#C9FFDC'], spark: '#FFF0CD', arms: 2, twist: 0.9, width: 30, wild: 3, core: 'anel', tilt: -26 },
  caos: { seed: 89, tones: ['#5A1457', '#B3248C', '#FF6FC4', '#FFD0EC'], spark: '#FFE672', arms: 5, twist: 0.75, width: 15, wild: 13, core: 'ponto', tilt: -14 },
}

const HALF = 200
const EDGE = 186
const START = 26
const STEPS = 34
const TURN = Math.PI * 2
const round = (value: number) => Math.round(value * 10) / 10
const at = (radius: number, angle: number): string => `${round(HALF + Math.cos(angle) * radius)} ${round(HALF + Math.sin(angle) * radius)}`

/** Mancha redonda de borda irregular. */
function blob(rng: Rng, radius: number, rough: number, squash = 1): string {
  const points = Array.from({ length: 28 }, (_, index) => {
    const angle = (index / 28) * TURN
    const reach = radius * (1 + rng.range(-rough, rough))
    return `${round(HALF + Math.cos(angle) * reach)} ${round(HALF + Math.sin(angle) * reach * squash)}`
  })
  return `M${points.join('L')}Z`
}

/** Ponto do braço: raio e ângulo a uma parte do caminho, do centro (0) à borda (1). */
const armAt = (galaxy: Galaxy, arm: number, share: number, drift: number) => ({
  radius: START + (EDGE - START) * share ** 0.92,
  angle: (arm / galaxy.arms) * TURN + galaxy.twist * TURN * share ** 0.72 + drift,
})

/** Fita que nasce no centro, engorda no meio e acaba em ponta. */
function ribbon(galaxy: Galaxy, arm: number, drift: number, width: number, wobble: readonly number[]): string {
  const sides: [string[], string[]] = [[], []]
  for (let step = 0; step <= STEPS; step += 1) {
    const share = step / STEPS
    const { radius, angle } = armAt(galaxy, arm, share, drift)
    const half = (width * Math.sin(Math.PI * Math.min(1, 0.16 + share * 0.84)) ** 0.8) / 2
    const off = wobble[step] ?? 0
    sides[0].push(at(radius + half + off, angle))
    sides[1].push(at(Math.max(8, radius - half + off * 0.6), angle))
  }
  return `M${[...sides[0], ...sides[1].reverse()].join('L')}Z`
}

const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more}/>`
const ink = (width: number) => ` stroke="${INK}" stroke-width="${width}"`

function armsSvg(galaxy: Galaxy, rng: Rng): string {
  const [deep, , arm, light] = galaxy.tones
  const layers: [string[], string[], string[]] = [[], [], []]
  for (let index = 0; index < galaxy.arms; index += 1) {
    const drift = rng.range(-0.02, 0.02) * galaxy.wild
    const wobble = Array.from({ length: STEPS + 1 }, () => rng.range(-1, 1) * galaxy.wild)
    // Faixa de poeira escura entre um braço e outro.
    layers[0].push(path(ribbon(galaxy, index, drift + Math.PI / galaxy.arms, galaxy.width * 0.7, wobble), deep, ' opacity="0.8"'))
    layers[1].push(path(ribbon(galaxy, index, drift, galaxy.width * 1.5, wobble), arm, ink(5)))
    layers[2].push(path(ribbon(galaxy, index, drift - 0.07, galaxy.width * 0.5, wobble), light))
    for (let count = 0; count < 15; count += 1) {
      const share = rng.range(0.22, 0.97)
      const { radius, angle } = armAt(galaxy, index, share, drift)
      const spot = at(radius + rng.range(-0.7, 0.7) * galaxy.width, angle + rng.range(-0.03, 0.03)).split(' ')
      const size = round(rng.range(2.2, 6.4) * (1 - share * 0.3))
      layers[2].push(`<circle cx="${spot[0]}" cy="${spot[1]}" r="${size}" fill="${rng.chance(0.62) ? galaxy.spark : CREAM}"${ink(2.5)}/>`)
    }
  }
  return layers.flat().join('')
}

function coreSvg({ core, tones: [, disc, arm, light] }: Galaxy, rng: Rng): string {
  if (core === 'barra') return path(blob(rng, 66, 0.05, 0.36), arm, ink(5)) + path(blob(rng, 52, 0.05, 0.26), light)
  if (core === 'anel') {
    return `<circle cx="200" cy="200" r="86" fill="none"${ink(26)}/><circle cx="200" cy="200" r="86" fill="none" stroke="${arm}" stroke-width="16"/><circle cx="200" cy="200" r="83" fill="none" stroke="${light}" stroke-width="5" stroke-dasharray="70 22 34 14"/>${path(blob(rng, 40, 0.06), light)}`
  }
  if (core === 'buraco') return path(blob(rng, 56, 0.06), light, ink(5)) + path(blob(rng, 40, 0.07), disc) + path(blob(rng, 33, 0.05), INK)
  return path(blob(rng, 50, 0.07), arm) + path(blob(rng, 38, 0.07), light)
}

/** Disco da galáxia visto de cima, em 400 por 400. */
export function galaxySvg(id: UniverseId): string {
  const galaxy = GALAXIES[id]
  const rng = createRng(galaxy.seed)
  const [deep, disc] = galaxy.tones
  const dots = `<pattern id="d" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4.5" cy="4.5" r="2.1" fill="${disc}"/></pattern>`
  const body = [
    path(blob(rng, 190, 0.035), deep, ink(6)),
    path(blob(rng, 184, 0.03), 'url(#d)'),
    path(blob(rng, 138, 0.06), disc),
    armsSvg(galaxy, rng),
    coreSvg(galaxy, rng),
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-4 -4 408 408" stroke-linejoin="round"><defs>${dots}</defs>${body.join('')}</svg>`
}

const STARS = 46

/** Céu do universo: estrelas soltas e uma galáxia vizinha pequena. Quadrado de 200. */
export function skySvg(id: UniverseId): string {
  const { seed, tones: [deep, disc, arm, light], spark } = GALAXIES[id]
  const rng = createRng(seed + 1000)
  const stars = Array.from({ length: STARS }, () => {
    const [x, y] = [round(rng.range(4, 196)), round(rng.range(4, 196))]
    const size = rng.range(0.6, 1.9)
    if (rng.chance(0.16)) {
      const long = round(size * 3)
      return `<path d="M${x} ${round(y - long)}l${round(size * 0.7)} ${round(long - size * 0.7)} ${round(long - size * 0.7)} ${round(size * 0.7)} ${round(size * 0.7 - long)} ${round(size * 0.7)} ${round(-size * 0.7)} ${round(long - size * 0.7)} ${round(-size * 0.7)} ${round(size * 0.7 - long)} ${round(size * 0.7 - long)} ${round(-size * 0.7)} ${round(long - size * 0.7)} ${round(-size * 0.7)}z" fill="${rng.chance(0.5) ? spark : CREAM}"/>`
    }
    return `<circle cx="${x}" cy="${y}" r="${round(size)}" fill="${rng.chance(0.3) ? light : CREAM}" opacity="${rng.chance(0.4) ? 0.55 : 1}"/>`
  })
  const cloud = `<path d="M0 0h200v70L150 96 96 88 40 120 0 112z" fill="${deep}" opacity="0.55"/><path d="M200 200H60l40-26 52-6 48-34z" fill="${deep}" opacity="0.8"/>`
  const near = `<g transform="translate(34 164) rotate(28)"><ellipse rx="17" ry="7" fill="${disc}" stroke="${INK}" stroke-width="2.5"/><ellipse rx="10" ry="3.6" fill="${arm}"/><circle r="3.2" fill="${CREAM}"/></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><path d="M0 0h200v200H0z" fill="#120C22"/>${cloud}${stars.join('')}${near}</svg>`
}
