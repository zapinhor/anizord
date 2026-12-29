import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { disc } from '../geometry'
import { ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE, STEEL } from '../palette'
import type { Pen } from '../pen'

function cross(pen: Pen, color: string, x: number, y: number, size: number): void {
  const path = `M${x - size} ${y}H${x + size}M${x} ${y - size}V${y + size}`
  pen.line(INK, path, size * 0.8 + 11).line(color, path, size * 0.8)
}

/** Ambulância de combate: casco marfim, cruz verde, sirene, seringa e cilindros. */
export const socorro: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '186,146 292,134 294,190 196,214', { hatch: 0, dots: 0 })
    for (const [x, y] of [[152, 78], [66, 106]] as const) {
      pen.plate(METAL, `${x + 24},${y - 22} ${x + 58},${y - 22} ${x + 58},${y + 6} ${x + 24},${y + 6}`, { w: 7, hatch: 0, dots: 0 })
      pen.plate(near, `${x + 18},${y} ${x + 64},${y} ${x + 82},${y + 22} ${x + 82},${y + 150} ${x + 62},${y + 172} ${x + 18},${y + 172} ${x},${y + 150} ${x},${y + 22}`, { hatch: 6 })
      pen.plate(IVORY, `${x},${y + 46} ${x + 82},${y + 46} ${x + 82},${y + 74} ${x},${y + 74}`, { w: 6, hatch: 0, dots: 0.4 })
      pen.stroke(IVORY.light, x + 16, y + 20, x + 16, y + 34, 5)
    }
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(IVORY_FAR, '398,206 408,170 446,150 486,164 506,200 494,232 442,242 408,230', { hatch: 5 })
    pen.plate(far, '398,206 408,170 446,150 486,164 506,200 450,204', { w: 7, hatch: 0, dots: 0.4 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(IVORY_FAR, '506,226 562,234 578,264 538,336 490,334 466,298', { hatch: 5 })
    pen.path(INK, disc(534, 290, 58)).path(IVORY_FAR.light, disc(534, 290, 51)).path(INK, disc(534, 290, 42)).path(far.base, disc(534, 290, 37)).path(far.light, disc(529, 284, 27))
    cross(pen, IVORY.light, 534, 290, 17)
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '450,402 494,398 518,420 508,460 474,462 454,440', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(IVORY_FAR, '400,472 496,466 500,520 392,526', { hatch: 4 })
    pen.plate(far, '398,498 499,492 500,512 395,518', { w: 6, hatch: 0, dots: 0 })
    farFoot(pen)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(IVORY, '228,328 298,332 328,364 288,408 206,392 208,356', { hatch: 5 })
    cross(pen, near.base, 262, 364, 13)
    pen.plate(near, '200,418 250,410 274,430 254,466 214,476', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(IVORY, '126,454 210,474 194,546 98,534 100,500', { hatch: 6 })
    pen.plate(paint.near, '106,500 208,510 202,532 98,524', { w: 6, hatch: 3, dots: 0 })
    nearFoot(pen, paint)
    pen.joint(184, 441, 32)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(IVORY, '240,196 306,190 366,206 438,192 462,212 446,254 412,304 364,338 290,324 256,274', { hatch: 7, dots: 0.45, sh: 0.18 })
    pen.plate(near, '240,196 306,190 366,206 438,192 462,212 458,226 368,232 306,216 244,218', { w: 7, hatch: 0, dots: 0.4 })
    pen.path(INK, disc(366, 270, 42)).path(STEEL, disc(366, 270, 35)).path(INK, disc(366, 270, 29))
    pen.line(ENERGY.light, 'M350 270H382M366 254V286', 13)
    pen.slit(276, 262, 314, 266, 5, near.base).slit(282, 284, 314, 287, 5, near.base).rivet(300, 310)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(IVORY, '292,140 304,104 340,80 382,80 414,106 424,148 414,190 384,210 332,208 300,184', { hatch: 6, sh: 0.22 })
    pen.plate(near, '294,132 304,104 340,80 382,80 414,106 420,130 360,122', { w: 7, hatch: 3, dots: 0.4 })
    pen.visor('328,140 432,134 426,168 336,174').stroke('#FFFFFF', 346, 150, 398, 147, 6)
    pen.line(INK, 'M352 192H396M356 201H390', 5)
    pen.plate(METAL, '326,66 396,64 398,80 324,82', { w: 7, hatch: 0, dots: 0 }).visor('334,62 340,40 382,38 390,62', 7).stroke('#FFFFFF', 348, 48, 364, 47, 5)
    pen.core(310, 160, 22)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(IVORY, '78,206 100,154 152,122 218,128 268,162 288,216 272,262 206,284 106,272 80,240', { hatch: 7, sh: 0.3 })
    pen.plate(near, '80,196 100,154 152,122 218,128 268,162 282,196 180,166', { w: 7, hatch: 0, dots: 0.45 })
    cross(pen, near.base, 178, 224, 24)
    pen.rivet(104, 228).rivet(254, 224)
  },
  punhoDireito: (pen, { near }) => {
    pen.stroke(INK, 396, 380, 474, 382, 13).stroke(IVORY.light, 396, 379, 470, 381, 5)
    pen.plate(METAL, '374,354 402,362 402,402 374,410', { w: 7, hatch: 2, dots: 0 })
    pen.visor('276,344 380,348 380,416 276,422').stroke('#FFFFFF', 296, 358, 362, 360, 7)
    pen.line(INK, 'M306 420V404M328 419V398M350 418V404', 5)
    pen.plate(IVORY, '232,322 270,324 292,346 288,424 254,446 230,430', { hatch: 4 })
    pen.plate(IVORY, '110,346 162,316 238,320 268,352 256,408 238,432 168,428 102,388', { hatch: 7 })
    pen.plate(near, '104,362 264,366 257,398 114,394', { w: 7, hatch: 4, dots: 0.4 })
    pen.slit(150, 340, 214, 343, 7).rivet(134, 378)
  },
}
