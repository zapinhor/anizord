import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { disc } from '../geometry'
import { ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE, STEEL } from '../palette'
import type { Pen } from '../pen'

/** Sino de lado inteiro: boca para baixo, badalo aceso. */
function bell(pen: Pen, family: Parameters<Pen['plate']>[0], x: number, y: number, size: number): void {
  const at = (pairs: readonly (readonly [number, number])[]) => pairs.map(([dx, dy]) => `${x + dx * size},${y + dy * size}`).join(' ')
  pen.path(ENERGY.base, disc(x, y + 52 * size, 9 * size), 6)
  pen.plate(family, at([[-20, -48], [20, -48], [32, -28], [36, 12], [50, 40], [-50, 40], [-36, 12], [-32, -28]]), { hatch: 5 })
  pen.stroke(INK, x - 48 * size, y + 38 * size, x + 48 * size, y + 38 * size, 17 * size).stroke(IVORY.base, x - 46 * size, y + 37 * size, x + 46 * size, y + 37 * size, 7 * size)
  pen.stroke(IVORY.light, x - 18 * size, y - 34 * size, x - 24 * size, y + 6 * size, 4)
}

/** Torre de igreja: telhado pontudo, sinos, janelas em arco e relógio. */
export const campanario: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '180,150 292,136 294,190 190,216', { hatch: 0, dots: 0 })
    pen.plate(IVORY, '44,110 246,70 250,92 48,134', { hatch: 3, dots: 0.4 })
    pen.stroke(INK, 200, 92, 200, 116, 11).stroke(INK, 98, 114, 98, 142, 11)
    bell(pen, near, 202, 152, 0.94)
    bell(pen, near, 98, 196, 1.12)
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(far, '392,218 412,178 446,146 486,178 508,218 450,234', { hatch: 5 })
    pen.plate(IVORY_FAR, '386,214 512,212 506,232 394,236', { w: 7, hatch: 0, dots: 0 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '506,226 562,234 578,264 538,336 490,334 466,298', { hatch: 5 })
    pen.path(INK, disc(528, 288, 48)).path(far.light, disc(528, 288, 42)).path(INK, disc(528, 288, 34)).path(IVORY.base, disc(528, 288, 30))
    for (const [x, y] of [[528, 263], [553, 288], [528, 313], [503, 288]] as const) pen.path(INK, disc(x, y, 3.4))
    pen.stroke(INK, 528, 288, 528, 270, 6).stroke(INK, 528, 288, 543, 296, 6).path(ENERGY.base, disc(528, 288, 6), 4)
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '446,412 474,390 512,412 510,456 478,464 456,442', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '398,500 498,494 502,526 392,530', { w: 7, hatch: 3, dots: 0 })
    farFoot(pen)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '236,326 298,334 328,366 286,408 206,390', { hatch: 5 })
    pen.plate(IVORY, '236,326 298,334 312,350 228,346', { w: 7, hatch: 0, dots: 0 })
    pen.plate(near, '200,418 236,400 274,430 254,464 214,476', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '130,454 212,474 190,546 98,532', { hatch: 6 })
    pen.line(INK, 'M140 522L148 494Q160 474 172 500L166 527Z', 8).path(ENERGY.deep, 'M142 520L149 495Q160 477 170 501L164 524Z')
    pen.plate(IVORY, '126,450 218,472 212,488 120,466', { w: 6, hatch: 0, dots: 0 })
    nearFoot(pen, paint)
    pen.joint(184, 441, 29)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '240,196 306,190 368,206 438,192 462,212 446,254 424,316 280,318 254,268', { hatch: 7, dots: 0.45, sh: 0.18 })
    pen.plate(IVORY, '238,190 306,184 368,200 440,186 464,206 456,226 370,224 306,208 244,214', { w: 7, hatch: 0, dots: 0.4 })
    pen.line(INK, 'M332 306V262Q356 226 382 262V306Z', 12).path(ENERGY.base, 'M332 306V262Q356 226 382 262V306Z').path(ENERGY.light, 'M340 306V264Q356 240 366 262V306Z')
    pen.stroke(INK, 357, 244, 357, 306, 6).stroke(INK, 332, 278, 382, 278, 6)
    pen.plate(IVORY, '268,302 432,300 422,324 282,326', { w: 7, hatch: 3, dots: 0 }).rivet(284, 258).rivet(410, 254)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(IVORY, '304,136 410,132 412,184 390,208 326,208 300,184', { hatch: 5 })
    pen.visor('342,146 414,142 410,170 350,174').stroke('#FFFFFF', 358, 154, 396, 151, 5)
    pen.line(INK, 'M354 198L354 188M368 199L368 188M382 198L382 188', 5)
    pen.plate(near, '276,142 318,104 356,16 398,100 440,136 356,144', { hatch: 6, sh: 0.22 })
    pen.plate(IVORY, '312,110 332,68 382,66 402,104 356,114', { w: 6, hatch: 0, dots: 0.4 })
    pen.path(ENERGY.light, disc(356, 16, 9), 6).core(316, 168, 18)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(near, '110,158 136,124 214,124 244,160 254,220 292,262 70,266 100,220', { hatch: 7, sh: 0.3 })
    pen.plate(IVORY, '66,248 296,244 288,276 78,280', { hatch: 5, dots: 0.4 })
    pen.core(178, 196, 38).stroke(IVORY.light, 140, 136, 128, 164, 5)
  },
  punhoDireito: (pen, { near }) => {
    pen.plate(METAL, '250,352 320,356 320,402 250,406', { hatch: 2, dots: 0 }).stroke(STEEL, 262, 364, 312, 366, 5)
    pen.path(ENERGY.base, disc(424, 380, 13), 7)
    pen.plate(near, '306,342 326,330 370,336 398,316 398,444 370,424 326,430 306,418', { hatch: 6 })
    pen.plate(IVORY, '388,308 412,308 414,452 390,452', { w: 7, hatch: 3, dots: 0 })
    pen.plate(near, '116,346 166,318 232,322 266,354 254,406 236,430 170,426 106,386', { hatch: 7 })
    pen.plate(IVORY, '226,320 262,326 286,352 276,420 240,442 224,430 246,402 252,354', { w: 7, hatch: 3 })
    pen.ink('144,346 218,350 210,386 152,382', 6)
    pen.stroke(ENERGY.light, 163, 370, 163, 358, 9).stroke(ENERGY.light, 181, 371, 181, 359, 9).stroke(ENERGY.deep, 199, 372, 199, 360, 9)
  },
}
