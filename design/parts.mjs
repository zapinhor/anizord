// Robô de lado, olhando para a direita. Traço: [cor, path, espessura opcional]
// m principal, d sombra, l claro, a destaque, s aço, k tinta, w branco, g brilho, - só contorno
const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const E = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
const R = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`

export const TORSO = {
  ataque: { sym: [-22, 5, 8], s: [['m', 'M-50 -44H48L66 -26L36 -6L30 18L44 46H-44L-32 18L-38 -6L-50 -16Z'], ['l', 'M-50 -44H48L56 -36H-50Z'], ['a', 'M-33 24H32L38 36H-38Z']] },
  velocidade: { sym: [4, 34, 7], s: [['a', 'M-24 -34L-72 -30L-34 -4Z'], ['m', 'M-46 -24Q-16 -48 22 -44Q54 -34 48 2Q38 40 6 46H-22Q-14 16 -46 -24Z'], ['k', C(14, 0, 24)], ['s', 'M14 0L8 -20Q20 -22 24 -16ZM14 0L34 4Q30 16 22 18ZM14 0L-2 14Q-8 4 -4 -6Z', 2.5], ['a', C(14, 0, 6), 3]] },
  laser: { sym: [-28, 13, 8], s: [['s', C(-40, -30, 17)], ['k', C(-40, -30, 5), 1], ['m', R(-42, -38, 80, 84, 12)], ['d', 'M38 -24L58 -34V30L38 20Z'], ['g', 'M58 -34q8 32 0 64Z', 3], ['a', R(-42, 26, 80, 9), 3], ['k', 'M8 -24h20v4H8ZM8 -14h20v4H8ZM8 -4h20v4H8Z', 0.1]] },
  magia: { sym: [-20, 28, 8], s: [['m', C(0, 0, 45)], ['l', 'M-30 -28Q-14 -44 8 -42Q-14 -34 -24 -18Z', 0.1], ['a', 'M-62 16Q-64 4 -42 4Q-44 10 -40 14Q0 30 40 6Q42 0 40 -6Q64 -12 62 0Q58 18 12 28Q-56 38 -62 16Z'], ['g', C(52, -30, 7), 3]] },
  maldicao: { sym: [-28, 16, 9], s: [['m', 'M-28 -46H26L44 -20Q56 22 26 46H-24Q-54 24 -46 -14Z'], ['d', 'M-32 -36H34L40 -26H-38Z', 3], ['k', 'M22 -26L12 -10L22 0L10 18L20 22L14 38L30 18L22 14L32 -4L22 -12L30 -26Z', 1], ['s', 'M-30 34h12v14h-12ZM-8 36h12v14h-12ZM14 36h12v14h-12Z', 3]] },
  cura: { sym: [-28, 22, 9], s: [['s', 'M36 10L54 -2L58 -20L70 -18L68 6L42 30Z'], ['m', 'M-46 6Q-46 -44 0 -44Q46 -44 46 6Q46 46 22 46H-22Q-46 46 -46 6Z'], ['w', C(14, 4, 21)], ['g', 'M-5 6Q4 0 14 6T33 6A19 19 0 0 1 -5 6Z', 2], ['l', 'M-34 -14Q-28 -34 -8 -37Q-22 -26 -26 -10Z', 0.1]] },
  resistencia: { sym: [-32, 24, 8], s: [['d', R(-54, -46, 108, 92, 8)], ['m', R(-46, -38, 92, 76, 5)], ['l', R(-20, -28, 58, 56, 4), 3.5], ['s', C(9, 0, 18)], ['k', 'M9 -13V13M-4 0H22', 4], ['s', C(9, 0, 6), 3], ['k', 'M48 -26v14M48 12v14', 6]] },
  caos: { sym: [-30, 20, 9], s: [['w', 'M-62 -8h20v10h-20Z'], ['m', 'M-46 -18Q-46 -44 -20 -44H24Q50 -44 50 -18V38H-46Z'], ['k', R(-26, -36, 54, 7, 3), 1], ['a', 'M2 -14L38 -18L42 16L6 20Z', 3.5], ['-', 'M10 -8l24 -3M11 2l24 -3M12 12l24 -3', 3], ['s', 'M-52 38H56V48H-52Z']] },
}

// v = visor [x, y, largura, altura]
export const HEAD = {
  ataque: { v: [-4, -46, 46, 20], s: [['s', 'M-14 -8H14V4H-14Z'], ['m', 'M-24 -4L-28 -20L-50 -22V-62H34L58 -46V-22L30 -16L24 -4Z'], ['d', 'M-50 -62H-30V-21L-50 -22Z'], ['l', 'M-30 -62H34L42 -56H-30Z', 0.1]] },
  velocidade: { v: [-4, -44, 44, 19], s: [['s', 'M-10 -8H12V4H-10Z'], ['a', 'M-22 -50L-80 -82L-40 -40L-74 -44L-26 -20Z'], ['m', 'M-22 -4L-34 -34Q-20 -58 14 -56Q44 -50 54 -28L40 -8L20 -4Z'], ['l', 'M-16 -48Q0 -54 18 -50Q0 -48 -14 -42Z', 0.1]] },
  laser: { v: [-26, -48, 46, 24], s: [['s', 'M-10 -10H10V4H-10Z'], ['-', 'M-22 -60L-34 -84', 5], ['a', C(-35, -87, 6), 4], ['m', R(-38, -62, 66, 54, 8)], ['d', 'M28 -56L52 -68V0L28 -14Z'], ['g', 'M52 -68q10 34 0 68Z', 3]] },
  magia: { v: [-12, -52, 44, 21], s: [['m', C(0, -36, 33)], ['a', 'M-46 -26Q-46 -34 -32 -34Q-30 -26 -24 -22Q2 -12 26 -24Q32 -30 32 -36Q48 -38 46 -30Q42 -18 10 -12Q-42 -8 -46 -26Z'], ['s', 'M-6 -76H6V-66H-6Z', 4], ['g', C(0, -84, 9), 4]] },
  maldicao: { v: [-16, -46, 46, 19], s: [['m', 'M-24 -2L-38 -36L-18 -50L-34 -92L-2 -62L30 -54L42 -34L30 -2Z'], ['d', 'M-34 -92L-2 -62L-18 -50Z', 4], ['w', 'M-14 -16H30L26 -4L20 -14L14 -4L8 -14L2 -4L-4 -14L-10 -4Z', 3]] },
  cura: { v: [-10, -40, 46, 22], s: [['a', C(2, -64, 9), 4], ['m', 'M-38 -4Q-42 -56 2 -58Q46 -56 42 -4Z'], ['s', 'M-46 -10H50V2H-46Z'], ['l', 'M-26 -26Q-24 -46 -6 -50Q-16 -40 -18 -24Z', 0.1]] },
  resistencia: { v: [-10, -32, 52, 17], s: [['m', 'M-40 0V-44L-26 -60H34L46 -44V0Z'], ['d', 'M-48 -48H56V-34H-48Z'], ['k', 'M-30 -22v14M-22 -22v14', 4], ['s', 'M-20 -60h12v-12h-12ZM6 -60h12v-12h-12Z', 4]] },
  caos: { v: [-22, -52, 48, 32], s: [['s', 'M-8 -10H10V4H-8Z'], ['-', 'M-12 -60L-36 -90M8 -62L20 -80L12 -88L30 -100', 4.5], ['a', C(-38, -92, 6), 4], ['m', 'M-38 -6L-42 -60L44 -66L46 -8Z'], ['a', C(35, -46, 5), 3], ['s', C(36, -26, 5), 3]] },
}

export const ARM_R = {
  ataque: [['s', R(0, -8, 56, 16)], ['m', 'M50 -36H88L98 -26V26L88 36H50Z'], ['a', R(62, -36, 12, 72), 3.5], ['m', C(0, 0, 17)]],
  velocidade: [['s', 'M36 -12L122 -26L88 -4L36 0Z'], ['s', 'M36 2L108 20L72 16L36 10Z'], ['m', 'M0 -11L40 -16L46 12L0 11Z'], ['a', R(28, -15, 9, 28), 3], ['m', C(0, 0, 14)]],
  laser: [['s', R(40, -9, 58, 18)], ['a', R(52, -15, 9, 30), 3.5], ['a', R(68, -15, 9, 30), 3.5], ['g', R(96, -13, 12, 26, 3), 4], ['m', R(-4, -17, 50, 34, 6)], ['m', C(0, 0, 16)]],
  magia: [['s', 'M44 -8Q58 -34 84 -28Q66 -22 58 -4Z'], ['s', 'M44 8Q58 34 84 28Q66 22 58 4Z'], ['g', C(82, 0, 17)], ['w', C(76, -6, 4), 0.1], ['m', 'M0 -13L50 -10V10L0 13Z'], ['a', R(34, -13, 9, 26), 3], ['m', C(0, 0, 15)]],
  maldicao: [['-', 'M12 0H50', 13], ['s', 'M14 -4H48V4H14Z', 0.1], ['s', 'M44 -12Q104 -42 112 10Q112 44 74 44Q92 30 88 10Q82 -8 48 8Z'], ['m', 'M34 -15H54V15H34Z'], ['m', C(0, 0, 16)]],
  cura: [['s', 'M84 -3H118V3H84Z', 3.5], ['m', R(20, -19, 58, 38, 7)], ['w', R(32, -11, 38, 22, 4), 3], ['g', R(34, 0, 34, 9, 2), 0.1], ['a', R(76, -12, 12, 24, 3)], ['m', C(4, 0, 16)]],
  resistencia: [['s', R(10, -10, 34, 20)], ['m', R(38, -30, 60, 60, 12)], ['d', 'M78 -30h8q12 0 12 12v36q0 12 -12 12h-8Z'], ['-', 'M78 -10h20M78 10h20', 4], ['m', C(0, 0, 21)]],
  caos: [['-', 'M10 0L20 -13L30 13L40 -13L50 13L60 -13L66 0', 10], ['s-', 'M10 0L20 -13L30 13L40 -13L50 13L60 -13L66 0', 4], ['a', 'M64 -16Q66 -32 86 -32Q114 -30 114 -4Q114 24 88 24H68Q60 4 64 -16Z'], ['a', 'M70 -20Q58 -34 74 -42Q90 -42 90 -26Z'], ['w', R(60, -14, 12, 34, 3)], ['m', C(0, 0, 16)]],
}

// Escudo ou segunda arma, conforme a classe
export const ARM_L = {
  ataque: [['m', R(0, -10, 44, 20)], ['s', 'M42 -16H62L100 0L62 16H42Z'], ['a', R(38, -17, 10, 34), 3.5]],
  velocidade: [['m', 'M0 -9H42V9H0Z'], ['s', 'M40 -10L114 0L40 10Z'], ['a', R(34, -13, 9, 26), 3]],
  laser: [['m', R(0, -9, 50, 18)], ['s', 'M76 -44Q46 0 76 44Z'], ['-', 'M66 0H92', 5], ['g', C(94, 0, 7), 4]],
  magia: [['m', R(0, -9, 46, 18)], ['a', 'M66 -48A20 48 0 1 0 66.1 -48ZM66 -34A11 34 0 1 1 65.9 -34Z'], ['g', C(66, 0, 8), 3]],
  maldicao: [['m', R(0, -8, 48, 16)], ['-', 'M48 0H66V14', 5], ['s', 'M50 14H82L88 24H44Z', 4], ['g', 'M48 24H84L80 56H52Z', 4], ['k', 'M66 24V56', 4], ['s', 'M46 56H86V64H46Z', 4]],
  cura: [['m', R(0, -9, 46, 18)], ['m', 'M52 -46Q88 0 52 46Z'], ['s', 'M42 -50H54V50H42Z'], ['a', C(76, 0, 8), 4]],
  resistencia: [['s', R(0, -10, 46, 20)], ['m', R(42, -58, 30, 116, 7)], ['l', R(49, -46, 16, 40, 3), 3], ['l', R(49, 6, 16, 40, 3), 3]],
  caos: [['m', R(0, -8, 34, 16)], ['s', R(32, -5, 28, 10), 4], ['k', C(82, 0, 28)], ['s', C(82, 0, 19), 3], ['w', 'M70 -4Q74 -14 84 -10Q96 -10 94 0Q96 10 84 10Q70 12 70 -4Z', 2.5], ['a', C(83, 0, 5), 2]],
}

// pair = duas pernas iguais; whole = base única; near/far = pernas diferentes
export const LEGS = {
  ataque: { pair: [['s', 'M-12 -10H12L14 40H-14Z'], ['m', 'M-17 20H18L22 52H-20Z'], ['d', 'M-22 88V62L-16 50H20L46 72V88Z'], ['a', 'M30 60L46 72V80H22Z', 3.5]] },
  velocidade: { pair: [['s', 'M-26 34L-12 26L12 72L0 76Z'], ['m', 'M-12 -12L16 -6L-6 44L-28 34Z'], ['s', 'M-20 80H40L52 74L44 88H-14Z', 4], ['m', 'M-14 66H26L36 80H-16Z']] },
  laser: { whole: [['s', 'M-6 20L-52 82H-40L6 24Z'], ['s', 'M6 20L52 82H40L-6 24Z'], ['s', 'M-6 10H6V82H-6Z'], ['m', 'M-30 -10H30L22 28H-22Z'], ['a', R(-26, 6, 52, 8), 3], ['d', 'M-62 80H-34V88H-62ZM34 80H62V88H34ZM-14 80H14V88H-14Z']] },
  magia: { whole: [['g', E(0, 82, 40, 6), 3], ['m', 'M-20 -12H20Q26 40 58 62Q0 76 -58 62Q-26 40 -20 -12Z'], ['a', 'M-46 53Q0 66 46 53L58 62Q0 76 -58 62Z', 4], ['l', 'M-12 -2H-4Q-6 34 -26 50Q-14 30 -12 -2Z', 0.1]] },
  maldicao: { whole: [['s', 'M-14 0L-56 22L-66 88L-46 30L-10 16Z'], ['s', 'M14 0L56 22L66 88L46 30L10 16Z'], ['s', 'M-10 8L-30 36L-28 88L-18 42L2 18Z'], ['s', 'M10 8L30 36L28 88L18 42L-2 18Z'], ['m', 'M-26 -12H26L20 20L0 30L-20 20Z']] },
  cura: { whole: [['m', C(0, 54, 34)], ['a', 'M-33 46Q0 60 33 46L34 60Q0 74 -34 60Z', 3.5], ['s', 'M-24 -12H24L32 52H20L14 14H-14L-20 52H-32Z']] },
  resistencia: { pair: [['s', 'M-14 -12H14V30H-14Z'], ['m', R(-22, 10, 44, 54, 6)], ['l', R(-13, 20, 26, 16, 3), 3], ['d', 'M-30 88V70Q-30 60 -20 60H24Q38 60 38 74V88Z']] },
  caos: { near: [['s', 'M-7 -10H7V54H-7Z'], ['k', C(0, 58, 30)], ['m', C(0, 58, 19)], ['s', 'M0 58L-3 40H3ZM0 58L16 66L13 71ZM0 58L-16 66L-13 71Z', 2], ['a', C(0, 58, 6), 3]], far: [['s', 'M-7 -10H7V50H-7Z'], ['a', 'M-14 40H16V62Q42 62 42 80V88H-16Z'], ['w', 'M-16 80H42V88H-16Z', 3.5]] },
}

// Símbolos abstratos, raio 1
export const SYMBOLS = [
  'M-1 .8L0 -1L1 .8Z', 'M-1 -.35H1V.35H-1Z', 'M0 -1L1 0L0 1L-1 0Z', 'M-1 .5A1 1 0 0 1 1 .5Z',
  'M-1 -1H-.3V1H-1ZM.3 -1H1V1H.3Z', 'M-1 -.9L.2 0L-1 .9V.2L-.6 0L-1 -.2ZM0 -.9L1.1 0L0 .9V.2L.4 0L0 -.2Z',
  'M-.9 0a.35 .35 0 1 0 .7 0a.35 .35 0 1 0 -.7 0ZM.2 -.5a.35 .35 0 1 0 .7 0a.35 .35 0 1 0 -.7 0ZM.2 .5a.35 .35 0 1 0 .7 0a.35 .35 0 1 0 -.7 0Z',
  'M-1 -1H1V-.4H-.4V1H-1Z', 'M-1 .2L-.35 -.8L.2 .1L.6 -.6L1 .2V.9H-1Z', 'M-1 -1H1L.4 0L1 1H-1L-.4 0Z',
]

export const PALETTES = [
  ['#F2542D', '#FFD23F'], ['#2D7FF9', '#FF9F43'], ['#F7B801', '#D7263D'], ['#8E5BE8', '#7CF29A'],
  ['#19B5A5', '#FF5D73'], ['#E8478B', '#5CE1E6'], ['#7DBB2F', '#F2542D'], ['#3D4FD1', '#FFD23F'],
  ['#FF8A3D', '#2D6CDF'], ['#C43BC0', '#FFD23F'], ['#B7C4D1', '#F2542D'], ['#A65E2E', '#5CE1E6'],
]
export const look = (id) => ({ pal: PALETTES[(id * 7 + (id >> 4)) % PALETTES.length], sym: SYMBOLS[(id * 3 + (id >> 3)) % SYMBOLS.length] })

const mix = (hex, to, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
const INK = '#14172A'
function shapes(list, [main, accent], dim = 0) {
  const map = { m: main, d: mix(main, INK, 0.32), l: mix(main, '#FFFFFF', 0.42), a: accent, s: '#AEB9C6', k: INK, w: '#FFFFFF', g: '#B9FF66' }
  return list.map(([c, d, w = 5]) => {
    if (c === '-' || c === 's-') return `<path d="${d}" fill="none" stroke="${c === '-' ? INK : '#AEB9C6'}" stroke-width="${w}"></path>`
    const f = dim ? mix(map[c], INK, dim) : map[c]
    return `<path d="${d}" fill="${f}"${w > 0.5 ? ` stroke="${INK}" stroke-width="${w}"` : ''}></path>`
  }).join('')
}
const at = (x, y, rot, inner, s = 1) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${s !== 1 ? ` scale(${s})` : ''}">${inner}</g>`

export const FACES = {
  neutro: (g) => `<path d="M-13 -5V5M8 -5V5" ${g}></path>`,
  bravo: (g) => `<path d="M-19 -6L-7 1V5H-17M16 -6L4 1V5H14" ${g}></path>`,
  feliz: (g) => `<path d="M-18 4L-12 -4L-6 4M4 4L10 -4L16 4" ${g}></path>`,
  dor: (g) => `<path d="M-18 -5L-8 0L-18 5M15 -5L5 0L15 5" ${g}></path>`,
  tonto: (g) => `<path d="M-19 0q3 -7 6 0t6 0M4 0q3 -7 6 0t6 0" ${g}></path>`,
  fora: (g) => `<path d="M-17 -5L-7 5M-7 -5L-17 5M5 -5L15 5M15 -5L5 5" ${g}></path>`,
}
export function visor([x, y, w, h], face, color = '#B9FF66') {
  const s = Math.min(w / 46, h / 19)
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${INK}" stroke="${INK}" stroke-width="4"></rect>` +
    at(x + w / 2 + 1, y + h / 2, 0, FACES[face](`fill="none" stroke="${color}" stroke-width="4"`), Math.max(0.85, s))
}
export const headSvg = (c, id, face = 'neutro') => shapes(HEAD[c].s, look(id).pal) + visor(HEAD[c].v, face)
export function torsoSvg(c, id) {
  const { pal, sym } = look(id); const [x, y, r] = TORSO[c].sym
  return shapes(TORSO[c].s, pal) + at(x, y, 0, `<path d="${sym}" fill="${INK}"></path>`, r)
}
export const armRSvg = (c, id) => shapes(ARM_R[c], look(id).pal) + at(c === 'cura' ? 4 : 0, 0, 0, `<path d="${look(id).sym}" fill="${INK}"></path>`, 7)
export const armLSvg = (c, id, dim = 0.18) => shapes(ARM_L[c], look(id).pal, dim)
export function legsSvg(c, id, swing = 0) {
  const L = LEGS[c]; const p = look(id).pal
  if (L.whole) return shapes(L.whole, p)
  return at(20, 0, -swing, shapes(L.pair ?? L.far, p, 0.25)) + at(-18, 0, swing, shapes(L.pair ?? L.near, p))
}
/** b = {cabeca:[classe,id], tronco, direito, esquerdo, pernas} ; chão em y=0 */
export function robotSvg(b, { face = 'neutro', armR = 18, armL = 6, swing = 0, lean = 0 } = {}) {
  const [hc, hi] = b.cabeca, [tc, ti] = b.tronco, [rc, ri] = b.direito, [lc, li] = b.esquerdo, [pc, pi] = b.pernas
  return `<g stroke-linejoin="round" stroke-linecap="round">` + at(0, -88, 0, legsSvg(pc, pi, swing)) +
    at(0, -88, lean, at(18, -62, armL, armLSvg(lc, li)) + at(0, -46, 0, torsoSvg(tc, ti)) + at(4, -90, 0, headSvg(hc, hi, face)) + at(-20, -58, armR, armRSvg(rc, ri))) + `</g>`
}
export const group = (s) => `<g stroke-linejoin="round" stroke-linecap="round">${s}</g>`
