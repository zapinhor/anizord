import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'

const BOLT = '18,-34 -14,4 2,4 -12,36 20,-8 4,-8 14,-34'
const boltAt = (x: number, y: number, size: number) =>
  BOLT.split(' ')
    .map((pair) => pair.split(',').map(Number))
    .map(([dx = 0, dy = 0]) => `${x + dx * size},${y + dy * size}`)
    .join(' ')

/** Moto de corrida: carenagem afilada, aletas para trás, lâminas e rodas. */
export const relampago: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '200,150 290,132 292,186 210,214', { hatch: 0, dots: 0 })
    pen.plate(near, '26,70 206,128 236,168 206,196 120,158', { hatch: 5 })
    pen.plate(near, '14,142 180,172 224,206 190,234 92,206', { hatch: 5 })
    pen.plate(near, '34,222 168,218 212,240 176,270 104,258', { hatch: 5 })
    pen.slit(150, 146, 194, 168, 6).slit(134, 190, 184, 206, 6, ENERGY.base)
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(far, '396,190 430,158 540,142 502,196 494,226 440,236 406,222', { hatch: 5 })
    pen.slit(430, 190, 476, 180, 6, ENERGY.base)
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '506,218 566,230 582,260 538,336 488,332 466,296', { hatch: 4 })
    pen.path(INK, 'M476 292a50 50 0 1 0 100 0a50 50 0 1 0 -100 0Z').path(METAL.base, 'M483 292a43 43 0 1 0 86 0a43 43 0 1 0 -86 0Z')
    for (let index = 0; index < 10; index += 1) {
      const angle = (index * Math.PI) / 5
      pen.stroke(INK, 526 + Math.cos(angle) * 35, 292 + Math.sin(angle) * 35, 526 + Math.cos(angle + 0.2) * 43, 292 + Math.sin(angle + 0.2) * 43, 5)
    }
    pen.core(526, 292, 33)
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '446,412 540,388 516,428 502,460 478,456 456,438', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '376,476 420,462 416,530 392,528', { hatch: 2 })
    farFoot(pen)
    pen.joint(392, 552, 24).joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '240,326 300,336 330,364 280,398 206,392', { hatch: 5 })
    pen.flat(CREAM, boltAt(262, 362, 0.62)).line(INK, `M${boltAt(262, 362, 0.62).replaceAll(' ', 'L')}Z`, 5)
    pen.plate(near, '202,416 292,404 270,436 252,462 214,472', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '64,466 148,452 172,468 152,512 110,530 104,502', { hatch: 5 })
    pen.slit(120, 484, 146, 474, 6, ENERGY.base)
    nearFoot(pen, paint)
    pen.joint(126, 558, 31).joint(184, 441, 30)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '238,190 306,196 366,226 446,186 480,196 442,256 404,304 364,334 300,312 262,272', { hatch: 7, dots: 0.45, sh: 0.2 })
    pen.plate(IVORY, '252,206 306,212 346,240 318,262 266,244', { w: 7, hatch: 0, dots: 0.5 })
    pen.core(386, 252, 28)
    pen.flat(CREAM, boltAt(324, 282, 0.86)).line(INK, `M${boltAt(324, 282, 0.86).replaceAll(' ', 'L')}Z`, 6)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(near, '196,62 324,100 336,138 282,132', { hatch: 5 })
    pen.plate(near, '204,120 306,132 326,164 290,172', { hatch: 4 })
    pen.plate(METAL, '316,150 420,150 412,186 382,208 338,200 310,178', { hatch: 0, sh: 0.4 })
    pen.plate(near, '296,136 326,100 376,92 420,116 452,150 392,146 352,156 318,170', { hatch: 6, sh: 0.2 })
    pen.visor('346,154 440,144 424,168 366,180 340,174')
    pen.stroke('#FFFFFF', 366, 162, 410, 155, 5)
    pen.plate(IVORY, '352,184 400,174 392,196 380,208 356,202', { w: 6, hatch: 2, dots: 0 })
    pen.flat(CREAM, '330,106 346,100 398,136 382,140')
    pen.core(312, 164, 18)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(near, '30,150 142,134 250,150 292,196 276,246 206,276 104,262 96,214', { hatch: 7, sh: 0.3 })
    pen.plate(IVORY, '30,150 142,134 250,150 262,166 178,168 98,196', { hatch: 0, dots: 0.4, sh: 0.15 })
    pen.plate(METAL, '124,196 214,184 248,206 226,246 156,252', { w: 7, hatch: 3 })
    pen.flat(ENERGY.light, boltAt(184, 219, 0.72)).line(INK, `M${boltAt(184, 219, 0.72).replaceAll(' ', 'L')}Z`, 5)
    pen.rivet(258, 222)
  },
  punhoDireito: (pen, { near }) => {
    pen.plate(IVORY, '286,330 434,352 466,380 296,378', { hatch: 5, dots: 0, hi: 0.3 })
    pen.plate(PLATE, '286,394 412,402 446,426 288,434', { hatch: 5, dots: 0, hi: 0.3 })
    pen.stroke(ENERGY.light, 314, 386, 420, 392, 5)
    pen.plate(METAL, '246,324 302,328 310,436 252,446', { hatch: 3 })
    pen.plate(near, '56,316 170,314 242,322 272,358 254,416 232,436 166,428 106,388', { hatch: 7 })
    pen.ink('148,344 234,350 222,386 160,382', 6)
    pen.stroke(ENERGY.light, 170, 368, 180, 354, 9).stroke(ENERGY.light, 191, 368, 201, 354, 9).stroke(ENERGY.deep, 212, 368, 222, 354, 9)
    pen.stroke(STEEL, 176, 408, 232, 414, 5)
  },
}
