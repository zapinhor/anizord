import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { disc } from '../geometry'
import { CREAM, ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE, STEEL } from '../palette'
import type { Pen } from '../pen'

function jingle(pen: Pen, x: number, y: number, r = 12): void {
  pen.path(IVORY.base, disc(x, y, r), 7).stroke(INK, x - r * 0.4, y + r * 0.3, x + r * 0.4, y + r * 0.3, 4).path(CREAM, disc(x - r * 0.3, y - r * 0.4, r * 0.25))
}

function diamond(pen: Pen, color: string, x: number, y: number, size: number): void {
  pen.ink(`${x},${y - size * 1.4} ${x + size},${y} ${x},${y + size * 1.4} ${x - size},${y}`, 6)
  pen.flat(color, `${x},${y - size * 1.2} ${x + size * 0.85},${y} ${x},${y + size * 1.2} ${x - size * 0.85},${y}`)
}

/** Parque de diversões: gorro de guizos, luva de boxe na mola, dado e sapatos de bico. */
export const curinga: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '190,150 292,136 294,190 200,214', { hatch: 0, dots: 0 })
    pen.line(INK, 'M176 128L136 104L186 88L142 66', 13).line(STEEL, 'M176 128L136 104L186 88L142 66', 5)
    jingle(pen, 146, 52, 20)
    pen.plate(near, '70,144 214,122 236,146 236,266 212,290 88,282 66,254', { hatch: 7 })
    pen.plate(IVORY, '66,142 98,112 220,96 236,130 216,144 74,164', { hatch: 3, dots: 0.4 })
    diamond(pen, IVORY.base, 100, 218, 20)
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(IVORY_FAR, '392,196 422,154 478,150 512,188 500,228 448,242 406,228', { hatch: 5 })
    pen.plate(far, '422,154 478,150 470,238 428,238', { w: 7, hatch: 4, dots: 0 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '508,224 562,234 578,264 538,336 490,334 466,298', { hatch: 4 })
    pen.plate(IVORY_FAR, '484,262 528,240 590,256 594,318 548,350 486,328', { hatch: 5, dots: 0 })
    pen.flat(IVORY.light, '490,264 530,246 582,258 540,276').line(INK, 'M484 262L542 280L590 256M542 280L548 350', 6)
    for (const [x, y] of [[502, 284], [514, 302], [526, 320], [562, 286], [576, 312]] as const) pen.path(INK, disc(x, y, 5.5))
    pen.path(INK, disc(536, 260, 5, 3.4))
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '446,408 480,386 516,412 512,456 476,464 454,440', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '402,484 496,478 498,498 398,506', { w: 6, hatch: 0, dots: 0 })
    farFoot(pen)
    pen.plate(far, '486,532 544,540 584,506 580,548 548,572 474,564', { hatch: 4, dots: 0 })
    jingle(pen, 584, 500, 9)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '232,326 300,334 330,366 286,408 204,392 208,358', { hatch: 5 })
    diamond(pen, IVORY.base, 266, 366, 17)
    pen.plate(IVORY, '200,418 250,412 272,430 254,464 214,474', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '136,456 216,474 208,496 122,484', { w: 7, hatch: 2, dots: 0 })
    pen.plate(paint.near, '114,506 202,516 194,542 106,532', { w: 7, hatch: 2, dots: 0 })
    nearFoot(pen, paint, { toe: IVORY })
    pen.plate(paint.near, '150,568 216,548 262,550 306,512 304,560 270,586 150,586', { hatch: 6 })
    jingle(pen, 306, 506, 11)
    pen.joint(184, 441, 31)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '242,194 306,190 366,206 366,338 292,324 256,274', { hatch: 5, dots: 0.45, sh: 0.18 })
    pen.plate(IVORY, '366,206 436,192 460,212 444,254 412,302 366,338', { hatch: 6, dots: 0.4, sh: 0.3 })
    pen.plate(IVORY, '236,190 306,180 366,202 440,182 470,204 452,228 424,214 404,238 384,216 364,240 342,214 318,232 298,210 272,230 254,212', { w: 7, hatch: 0, dots: 0.4 })
    diamond(pen, IVORY.base, 300, 278, 16)
    pen.core(372, 272, 32).slit(394, 306, 396, 306, 7, ENERGY.base)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(IVORY, '304,128 414,124 418,172 392,208 338,208 304,180', { hatch: 5 })
    pen.visor('334,142 370,140 366,166 338,168', 7).visor('384,140 420,136 414,162 388,166', 7)
    pen.line(INK, 'M334 184Q368 206 406 178', 7).line(INK, 'M350 186V200M368 190V203M386 187V199', 4)
    pen.plate(near, '294,128 282,84 226,92 238,46 306,46 356,96 352,130', { hatch: 5 })
    pen.plate(IVORY, '348,130 352,96 392,42 456,52 470,98 424,92 420,126', { hatch: 5, dots: 0.4 })
    pen.plate(near, '288,120 424,114 426,134 290,142', { w: 7, hatch: 3, dots: 0 })
    jingle(pen, 226, 100, 13)
    jingle(pen, 472, 106, 13)
    pen.core(312, 166, 18)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(near, '78,204 100,152 154,122 220,128 270,164 288,216 270,264 204,284 106,272 80,240', { hatch: 7, sh: 0.3 })
    pen.plate(IVORY, '154,122 220,128 226,202 262,268 204,284 176,212', { w: 7, hatch: 5, dots: 0.4 })
    pen.core(176, 212, 40).rivet(104, 226).stroke(IVORY.light, 118, 156, 100, 188, 5)
  },
  punhoDireito: (pen, { near }) => {
    pen.line(INK, 'M262 400L282 352L296 410L316 352L330 408', 17).line(STEEL, 'M262 400L282 352L296 410L316 352L330 408', 8)
    pen.plate(near, '340,336 378,316 432,322 462,352 464,402 434,434 366,436 336,414', { hatch: 7 })
    pen.plate(near, '352,336 376,300 414,304 420,334 396,356 366,356', { hatch: 2, dots: 0 })
    pen.plate(IVORY, '320,336 348,334 350,424 320,426', { w: 7, hatch: 3, dots: 0 }).stroke(IVORY.light, 434, 340, 446, 358, 6)
    pen.plate(IVORY, '116,346 166,318 236,322 266,354 254,406 238,430 170,426 106,386', { hatch: 7 })
    pen.plate(near, '166,318 206,320 194,428 158,420', { w: 7, hatch: 3, dots: 0 })
    pen.slit(218, 358, 240, 360, 7).slit(216, 380, 236, 382, 7, ENERGY.deep).rivet(136, 374).plate(METAL, '246,346 270,350 262,408 244,412', { w: 6, hatch: 0, dots: 0 })
  },
}
