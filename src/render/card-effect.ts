import type { EditionId } from '@/data/editions'
import { INK } from './palette'

/** Janela da arte dentro da moldura. */
const [W, H] = [170, 270]

const line = (path: string, color: string, width: number, extra = '') => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`
const flat = (path: string, color: string, opacity = 1) => `<path d="${path}" fill="${color}" opacity="${opacity}"/>`
const spark = (x: number, y: number, size: number, color: string) => {
  const inner = size * 0.24
  return flat(`M${x} ${y - size}L${x + inner} ${y - inner} ${x + size} ${y} ${x + inner} ${y + inner} ${x} ${y + size} ${x - inner} ${y + inner} ${x - size} ${y} ${x - inner} ${y - inner}Z`, color)
}

/** Cortinas de luz que descem do alto e estrelas de quatro pontas. */
function aurora(): string {
  const curtain = (x: number, width: number, drop: number) =>
    `M${x}-5Q${x + 24} ${drop * 0.25} ${x + 4} ${drop * 0.5}T${x + 14} ${drop}L${x + 14 + width * 0.5} ${drop * 0.86}Q${x + width - 8} ${drop * 0.6} ${x + width + 10} ${drop * 0.36}T${x + width}-5Z`
  return (
    flat(curtain(-12, 40, 190), '#4FE3B0', 0.5) + flat(curtain(26, 26, 130), '#5BC8FF', 0.45) + flat(curtain(92, 30, 150), '#B07BFF', 0.45) + flat(curtain(124, 44, 215), '#FF93D2', 0.5) +
    spark(24, 74, 9, '#FFFFFF') + spark(146, 104, 11, '#FFFFFF') + spark(128, 58, 5, '#FFF6C9') + spark(42, 150, 6, '#FFF6C9') + spark(158, 176, 6, '#FFFFFF') + spark(12, 196, 8, '#FFFFFF')
  )
}

/** Chapas parafusadas nos cantos e dois reflexos diagonais. */
function iron(): string {
  const seams = 'M0 66L30 54 44 0M170 128L140 140 128 200 170 214M0 168L24 178 30 214'
  const bolts = [[10, 50], [32, 12], [160, 142], [142, 194], [8, 184], [160, 200]] as const
  return (
    flat('M-5-5H46L30 56-5 70Z', '#C9D8EA', 0.55) + flat('M175 126L140 140 128 202 175 216Z', '#8EA2BD', 0.55) + flat('M-5 166L24 178 30 218H-5Z', '#8EA2BD', 0.55) +
    line(seams, INK, 5) + line(seams, '#F4FAFF', 1.6, 'transform="translate(-2 -2)"') +
    flat('M62 275L132-5H150L80 275Z', '#FFFFFF', 0.3) + flat('M88 275L158-5H164L94 275Z', '#FFFFFF', 0.3) +
    bolts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#F4FAFF" stroke="${INK}" stroke-width="2"/>${line(`M${x - 2.4} ${y + 2.4}L${x + 2.4} ${y - 2.4}`, INK, 1.8)}`).join('')
  )
}

/** Rachaduras acesas que entram pelas bordas, e brasas. */
function magma(): string {
  const cracks = 'M-4 40L18 52 14 74 34 88 28 108M18 52L36 44M-4 150L16 146 26 166 20 190 38 206M26 166L44 162M174 84L152 92 156 112 136 124M152 92L140 78M174 170L156 174 150 196 130 204M156 174L144 158M96-4L90 14 104 26 98 40M90 14L76 22'
  const embers = [[52, 60, 5], [120, 48, 4], [62, 126, 3.5], [112, 150, 4], [46, 186, 4], [146, 140, 3.5], [78, 30, 3], [108, 196, 5]] as const
  return (
    line(cracks, INK, 9) + line(cracks, '#FF5924', 5.5) + line(cracks, '#FFE06A', 2) +
    embers.map(([x, y, size]) => `<path d="M${x} ${y - size}L${x + size * 0.7} ${y} ${x} ${y + size} ${x - size * 0.7} ${y}Z" fill="#FFC01C" stroke="${INK}" stroke-width="1.5"/>`).join('')
  )
}

/** Sol encoberto no canto, com coroa de raios, e estilhaços de sombra subindo. */
function eclipse(): string {
  const [x, y] = [148, 30]
  const rays = Array.from({ length: 18 }, (_, index) => {
    const long = index % 3 === 0 ? 104 : index % 3 === 1 ? 74 : 86
    return `<g transform="rotate(${index * 20} ${x} ${y})">${flat(`M${x - 6} ${y - 44}L${x} ${y - long} ${x + 6} ${y - 44}Z`, index % 2 ? '#C45CFF' : '#FF93D2', 0.9)}</g>`
  }).join('')
  const shards = 'M-4 274L6 196 22 232 30 178 46 236 58 214 66 274ZM174 274L164 200 150 236 140 190 126 240 114 222 104 274Z'
  return rays + `<circle cx="${x}" cy="${y}" r="45" fill="#FFD9F4"/><circle cx="${x + 2}" cy="${y - 2}" r="41" fill="#0B0616"/>` + flat(shards, '#0B0616', 0.9) + line('M6 196L22 232 30 178 46 236 58 214M164 200L150 236 140 190 126 240 114 222', '#C45CFF', 2)
}

const EFFECTS: Readonly<Record<EditionId, () => string>> = { aurora, blindada: iron, magma, eclipse }

/** Efeito que vai sobre a arte da carta especial. */
export function effectSvg(edition: EditionId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">${EFFECTS[edition]()}</svg>`
}
