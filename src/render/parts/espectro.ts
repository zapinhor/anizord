import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { disc } from '../geometry'
import { ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE, STEEL } from '../palette'

/** Assombração de ferro-velho: capuz, costelas, placas rasgadas, garras e lanterna. */
export const espectro: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(near, '252,150 296,176 252,300 236,372 214,330 186,404 166,344 124,392 116,330 66,356 88,280 58,262 110,204 176,148', { hatch: 7, sh: 0.34 })
    pen.line(INK, 'M214 330L226 250M166 344L184 240M116 330L142 236', 6)
    pen.plate(IVORY, '110,204 58,120 150,160 176,148 168,196', { hatch: 3, dots: 0.4 })
    pen.plate(IVORY, '186,156 176,72 238,140 252,150 226,180', { hatch: 3, dots: 0.4 })
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(IVORY_FAR, '448,176 510,104 498,186', { hatch: 0, dots: 0 })
    pen.plate(far, '396,190 424,160 476,160 512,190 498,216 484,250 464,222 440,250 424,222 402,236', { hatch: 5 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '508,224 566,236 586,274 556,276 548,318 524,300 498,338 466,298', { hatch: 5 })
    pen.line(INK, 'M546 268V286', 9).ink('520,284 572,284 580,300 512,300', 6)
    pen.visor('520,302 572,302 570,352 522,352', 7).stroke(INK, 546, 302, 546, 352, 6)
    pen.plate(METAL, '512,350 580,350 572,370 520,370', { w: 7, hatch: 0, dots: 0 })
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '444,404 498,396 524,424 500,430 508,470 480,450 460,468 452,436', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '456,456 500,452 496,490 482,480 472,508 460,488', { w: 7, hatch: 2, dots: 0 })
    farFoot(pen)
    pen.plate(IVORY_FAR, '520,540 562,566 516,564', { w: 6, hatch: 0, dots: 0 }).joint(434, 441, 26)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '236,326 300,336 330,364 304,384 300,420 270,398 246,430 232,398 196,410 212,372', { hatch: 5 })
    pen.plate(near, '200,424 250,414 276,436 250,442 240,474 214,466', { hatch: 2 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '136,452 184,468 172,506 154,492 142,532 126,506 98,522 110,488', { hatch: 4 })
    nearFoot(pen, paint, { toe: METAL })
    for (const x of [214, 238, 262]) pen.plate(IVORY, `${x},${558 - (x - 214) / 8} ${x + 20},${556 - (x - 214) / 10} ${x + 30},584 ${x + 12},572`, { w: 6, hatch: 0, dots: 0 })
    pen.joint(184, 441, 29)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.ink('256,204 366,220 446,204 446,250 402,308 362,336 296,322 262,280', 6)
    pen.path(ENERGY.deep, disc(368, 262, 34)).path(ENERGY.light, disc(368, 262, 24)).path(ENERGY.core, disc(368, 260, 13))
    for (const [y, right] of [[226, 444], [256, 428], [286, 408]] as const) {
      pen.plate(IVORY, `258,${y - 6} 330,${y + 4} 342,${y + 14} 332,${y + 22} 268,${y + 14}`, { w: 6, hatch: 0, dots: 0.4 })
      pen.plate(IVORY, `${right},${y - 8} 396,${y + 2} 392,${y + 14} ${right - 8},${y + 8}`, { w: 6, hatch: 0, dots: 0 })
    }
    pen.plate(near, '238,190 306,182 366,204 440,184 472,206 452,238 432,214 410,240 392,216 368,240 340,214 318,238 296,212 268,236 248,226', { hatch: 5, sh: 0.18 })
    pen.plate(near, '292,312 352,322 398,310 386,338 368,332 354,362 336,334 314,350', { w: 7, hatch: 3, dots: 0 })
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.ink('316,136 412,124 416,176 394,210 340,208 312,180')
    pen.plate(IVORY, '340,172 408,162 402,190 390,210 350,210 340,194', { w: 6, hatch: 0, dots: 0 })
    pen.line(INK, 'M354 184V210M368 182V210M382 180V210M342 196L400 190', 5)
    pen.visor('336,146 364,152 360,168 340,164', 6).visor('378,150 414,138 408,160 382,164', 6)
    pen.plate(near, '282,206 270,140 226,70 300,96 346,72 396,82 440,124 418,136 384,118 344,122 322,146 318,184 330,214', { hatch: 7, sh: 0.22 })
    pen.stroke(INK, 292, 122, 298, 184, 6).stroke(IVORY.light, 320, 98, 366, 90, 4)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(IVORY, '98,170 48,92 152,140', { hatch: 0, dots: 0.4 }).plate(IVORY, '176,142 190,66 238,150', { hatch: 0, dots: 0.4 })
    pen.plate(near, '74,206 122,142 226,136 282,176 294,228 266,230 262,284 226,254 196,298 168,256 130,290 114,252 76,266', { hatch: 7, sh: 0.3 })
    pen.core(180, 204, 36).stroke(INK, 236, 186, 254, 214, 5).nick(102, 208)
  },
  punhoDireito: (pen, { near }) => {
    pen.line(INK, 'M296 380L346 380Q436 378 428 318Q420 278 384 296', 34).line(STEEL, 'M296 380L346 380Q436 378 428 318Q420 278 384 296', 19).line(IVORY.light, 'M310 373L350 373Q414 368 416 322', 5)
    pen.plate(PLATE, '280,346 316,350 318,410 280,414', { w: 7, hatch: 2, dots: 0 })
    pen.plate(METAL, '226,328 286,334 296,420 244,436', { hatch: 4 })
    pen.plate(near, '104,344 164,316 238,322 270,352 246,374 262,412 224,404 214,446 182,414 150,436 142,402 92,404', { hatch: 7 })
    pen.slit(154, 356, 216, 360, 7).slit(158, 378, 204, 381, 7, ENERGY.deep).rivet(128, 370)
  },
}
