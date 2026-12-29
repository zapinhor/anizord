import type { EditionId } from '@/data/editions'
import { INK } from './palette'

/** Moldura: a do nível, a de uma especial ou a do coringa. */
export type FrameId = 1 | 2 | 3 | 4 | 5 | EditionId | 'coringa'

interface Metal {
  readonly shade: string
  readonly base: string
  readonly light: string
}

/** Prata, verde, azul, violeta e dourado, do nível I ao V. As especiais têm cor própria. */
export const FRAME_COLORS: Readonly<Record<FrameId, Metal>> = {
  1: { shade: '#8088A0', base: '#B9C1D3', light: '#F2F5FB' },
  2: { shade: '#1C7A47', base: '#3FC46C', light: '#B5F5B2' },
  3: { shade: '#1D4BB3', base: '#3C8BFF', light: '#ACD6FF' },
  4: { shade: '#5526B0', base: '#9A5CFF', light: '#DCC0FF' },
  5: { shade: '#B26E06', base: '#FFC01C', light: '#FFF0A0' },
  aurora: { shade: '#5A35B0', base: '#4FE3B0', light: '#FFB0EC' },
  blindada: { shade: '#4A5870', base: '#A9BDD6', light: '#F4FAFF' },
  magma: { shade: '#2B1218', base: '#5A2B2E', light: '#FF7A1F' },
  eclipse: { shade: '#0B0616', base: '#2A1550', light: '#C45CFF' },
  coringa: { shade: '#0B6F68', base: '#19C2AE', light: '#B4FFE9' },
}

/** A carta mede 200 x 300. A sobra é para os enfeites que passam da borda. */
const SPILL = 12
const RING = 'M17 3H183Q197 3 197 17V283Q197 297 183 297H17Q3 297 3 283V17Q3 3 17 3ZM22 15Q15 15 15 22V278Q15 285 22 285H178Q185 285 185 278V22Q185 15 178 15Z'

const fill = (path: string, color: string, width = 3) => `<path d="${path}" fill="${color}" stroke="${INK}" stroke-width="${width}"/>`
const line = (path: string, color: string, width: number) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}"/>`
const dot = (x: number, y: number, radius: number, color: string) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}" stroke="${INK}" stroke-width="2"/>`
const star = (x: number, y: number, size: number, color: string) => {
  const inner = size * 0.28
  return fill(`M${x} ${y - size}L${x + inner} ${y - inner} ${x + size} ${y} ${x + inner} ${y + inner} ${x} ${y + size} ${x - inner} ${y + inner} ${x - size} ${y} ${x - inner} ${y - inner}Z`, color, 2.5)
}
const twoSides = (body: string) => `${body}<g transform="translate(200 0) scale(-1 1)">${body}</g>`
const fourCorners = (body: string) => `${twoSides(body)}<g transform="translate(0 300) scale(1 -1)">${twoSides(body)}</g>`

/** Anel liso com luz em cima e à esquerda e sombra embaixo e à direita. */
const ring = ({ base, light, shade }: Metal) =>
  `<path d="${RING}" fill="${base}" fill-rule="evenodd"/>` +
  line('M8.5 270V20Q8.5 8.5 20 8.5H176', light, 3) +
  line('M191.5 30V280Q191.5 291.5 180 291.5H24', shade, 3)
const outline = `<path d="${RING}" fill="none" stroke="${INK}" stroke-width="4"/>`

const RIVETS = (color: string) => fourCorners(dot(9, 26, 2.6, color) + dot(26, 9, 2.6, color))
const CORNER = 'M-1 46L15 34V22Q15 15 22 15H34L46-1H16Q-1-1-1 16Z'
const CORNER_BIG = 'M-4 62L15 48V22Q15 15 22 15H48L62-4H14Q-4-4-4 14Z'
const CLAMP = 'M-3 128L15 138V162L-3 172Z'
const GEM = 'M100-9L114 8 100 25 86 8Z'
const CROWN = 'M66 11L58-10 80 1 100-12 120 1 142-10 134 11 100 22Z'

const LEVEL_ART: Readonly<Record<1 | 2 | 3 | 4 | 5, (metal: Metal) => string>> = {
  1: ({ light }) => RIVETS(light),
  2: ({ light }) => fourCorners(fill(CORNER, light)),
  3: ({ light, shade }) => fourCorners(fill(CORNER, light) + dot(14, 14, 4, shade)) + twoSides(fill(CLAMP, light)),
  4: ({ light, base, shade }) =>
    fourCorners(fill(CORNER_BIG, light) + fill('M6 34L12 30V18Q12 12 18 12H30L34 6H16Q6 6 6 16Z', base, 2)) +
    twoSides(fill('M-9 150L4 122 15 134V166L4 178Z', light) + dot(6, 150, 3.4, shade)) +
    fill(GEM, light) + fill('M100-2L108 8 100 18 92 8Z', shade, 2),
  5: ({ light, base, shade }) =>
    fourCorners(fill(CORNER_BIG, light) + fill('M6 38L12 33V18Q12 12 18 12H33L38 6H16Q6 6 6 16Z', base, 2) + dot(17, 17, 5, '#FF5924')) +
    twoSides(fill('M-11 136L15 122V178L-11 164L-3 150Z', light) + fill('M3 150L15 138V162Z', '#FF5924', 2)) +
    fill(CROWN, light) + dot(100, 6, 6, '#FF5924') + dot(76, 7, 3, shade) + dot(124, 7, 3, shade) +
    fill('M70 291L100 279 130 291 100 311Z', light) + fill('M88 292L100 287 112 292 100 301Z', '#FF5924', 2),
}

const clipped = (id: string, body: string) => `<clipPath id="${id}"><path d="${RING}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${body}</g>`

function auroraFrame({ base, light, shade }: Metal): string {
  const colors = [base, '#5BC8FF', shade, light, '#FFE672']
  const bands = Array.from({ length: 15 }, (_, index) => `<path d="M-140 ${index * 34 - 40}L340 ${index * 34 - 200}V${index * 34 - 166}L-140 ${index * 34 - 6}Z" fill="${colors[index % colors.length]}"/>`)
  return (
    clipped('a', bands.join('') + line('M8.5 270V20Q8.5 8.5 20 8.5H176', '#FFFFFF', 3)) + outline +
    fourCorners(star(11, 11, 17, '#FFFFFF')) + twoSides(star(7, 150, 11, light)) +
    fill('M62 12Q76-12 100-4Q124-12 138 12Q120 4 100 14Q80 4 62 12Z', '#FFFFFF')
  )
}

function ironFrame(metal: Metal): string {
  const { base, light, shade } = metal
  const bolts = [70, 98, 126, 174, 202, 230].map((y) => dot(9, y, 2.8, light)).join('')
  return (
    ring(metal) + outline + twoSides(bolts) +
    fourCorners(fill('M-7 66L8 66 22 52V22H52L66 8V-7H12L-7 12Z', base, 3.5) + line('M-2 58V14L14-2H58', light, 3) + dot(12, 12, 5.5, light) + line('M8.5 15.5L15.5 8.5', INK, 2) + dot(8, 46, 3.4, shade) + dot(46, 8, 3.4, shade)) +
    twoSides(fill('M-8 134H15L20 142V158L15 166H-8Z', base, 3.5) + line('M-3 142V158M3 142V158M9 142V158', INK, 2.5)) +
    fill('M74-8H126L134 4 122 20H78L66 4Z', base, 3.5) + line('M80 6H120', shade, 5) + line('M84-3H116', light, 2.5)
  )
}

function magmaFrame(metal: Metal): string {
  const { light } = metal
  const cracks = 'M3 60L10 72 5 88 13 104 6 126 14 140 7 162 13 184 5 204 12 226 6 246M197 40L190 58 195 78 188 100 194 124 187 146 195 168 188 190 194 214 187 236 195 256M50 3L62 11 84 5 104 12 128 6 150 11M46 297L70 289 96 295 122 288 150 295'
  return (
    ring({ ...metal, light: '#8A4A46' }) + clipped('m', line(cracks, INK, 8) + line(cracks, light, 5) + line(cracks, '#FFE06A', 1.8)) + outline +
    fourCorners(fill('M-6 58Q8 48 5 36Q16 40 17 30Q26 34 26 22Q38 24 34 14Q46 14 44 4Q54 6 58-6H10Q-6-6-6 10Z', light) + fill('M-1 38Q8 32 8 22Q18 22 20 12Q30 12 34-1H12Q-1-1-1 12Z', '#FFC01C', 2)) +
    fill('M70 14Q66-2 80 2Q80-10 90-4Q94-14 100-12Q106-14 110-4Q120-10 120 2Q134-2 130 14Q100 24 70 14Z', light) + fill('M84 12Q84 4 92 5Q95-4 100-3Q105-4 108 5Q116 4 116 12Q100 17 84 12Z', '#FFE06A', 2)
  )
}

function eclipseFrame(metal: Metal): string {
  const { light, shade } = metal
  const rays = Array.from({ length: 12 }, (_, index) => `<g transform="rotate(${index * 30} 100 8)">${fill(`M96-7L100-${index % 2 ? 17 : 13} 104-7Z`, index % 2 ? light : '#FF93D2', 2)}</g>`).join('')
  return (
    ring(metal) + outline + line('M12 40V260M188 40V260M40 12H160M40 288H160', '#FF93D2', 1.8) +
    fourCorners(fill('M-9 54L1 40 -3 26 8 22 4 4 22 8 26-3 40 1 54-9H8Q-9-9-9 8Z', light) + `<circle cx="13" cy="13" r="10" fill="${shade}" stroke="${INK}" stroke-width="2.5"/>` + line('M6 14A8 8 0 0 1 17 6', '#FFD9F4', 2.5)) +
    twoSides(fill('M15 132L-3 140 6 146 -11 150 6 154 -3 160 15 168Z', light)) +
    rays + `<circle cx="100" cy="8" r="14" fill="${shade}" stroke="#FFD9F4" stroke-width="3"/>`
  )
}

function jokerFrame(metal: Metal): string {
  const gems = [60, 90, 120, 180, 210, 240].map((y, index) => fill(`M9 ${y - 7}L14 ${y} 9 ${y + 7} 4 ${y}Z`, index % 2 ? '#FFC01C' : '#FF93D2', 1.8)).join('')
  return ring(metal) + outline + twoSides(gems) + fourCorners(fill(CORNER, '#FF93D2') + dot(14, 14, 5, '#FFC01C'))
}

/** Moldura vazada para pôr por cima da arte. */
export function frameSvg(id: FrameId): string {
  const metal = FRAME_COLORS[id]
  const body =
    id === 'aurora' ? auroraFrame(metal)
    : id === 'blindada' ? ironFrame(metal)
    : id === 'magma' ? magmaFrame(metal)
    : id === 'eclipse' ? eclipseFrame(metal)
    : id === 'coringa' ? jokerFrame(metal)
    : ring(metal) + outline + LEVEL_ART[id](metal)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-SPILL} ${-SPILL} ${200 + SPILL * 2} ${300 + SPILL * 2}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
}
