import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE } from '../palette'

/** Farol de costa: cúpula com lâmpada, listras, canhão de luz e refletor. */
export const farol: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '190,140 290,134 294,192 200,214', { hatch: 0, dots: 0 })
    for (const [x, y] of [[148, 74], [66, 104]] as const) {
      pen.plate(near, `${x},${y + 34} ${x + 82},${y + 34} ${x + 86},${y + 176} ${x - 4},${y + 176}`, { hatch: 5 })
      pen.plate(IVORY, `${x},${y + 66} ${x + 83},${y + 66} ${x + 84},${y + 104} ${x - 2},${y + 104}`, { w: 7, hatch: 2, dots: 0.4 })
      pen.visor(`${x + 12},${y + 10} ${x + 70},${y + 10} ${x + 70},${y + 36} ${x + 12},${y + 36}`, 7)
      pen.plate(METAL, `${x + 2},${y + 10} ${x + 22},${y - 10} ${x + 60},${y - 10} ${x + 80},${y + 10}`, { w: 7, hatch: 0, dots: 0 })
    }
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(far, '398,196 420,160 470,156 502,186 500,226 456,240 412,228', { hatch: 5 })
    pen.plate(IVORY_FAR, '401,190 414,170 498,182 502,204 452,204', { w: 6, hatch: 0, dots: 0 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '496,232 548,232 552,336 492,336 468,298', { hatch: 5 })
    pen.plate(IVORY_FAR, '484,262 550,258 552,288 472,296', { w: 6, hatch: 0, dots: 0 })
    pen.plate(PLATE, '552,220 588,230 602,284 586,336 550,348 540,284', { hatch: 5, dots: 0 })
    pen.visor('576,240 594,250 604,284 592,320 574,330 566,284', 7)
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '448,406 496,402 514,424 504,462 474,460 456,440', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '404,484 496,478 498,500 398,508', { w: 7, hatch: 2, dots: 0 })
    farFoot(pen)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '232,328 300,336 326,366 284,408 208,392', { hatch: 5 })
    pen.plate(IVORY, '222,350 314,352 304,382 212,376', { w: 7, hatch: 3, dots: 0.4 })
    pen.plate(near, '200,418 250,412 272,430 254,464 214,474', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '136,460 214,474 206,498 122,488', { w: 7, hatch: 2, dots: 0 })
    pen.plate(paint.near, '114,508 200,518 192,544 106,534', { w: 7, hatch: 2, dots: 0 })
    nearFoot(pen, paint, { toe: PLATE })
    pen.joint(184, 441, 31)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '242,194 306,190 366,208 436,192 460,212 442,250 412,300 366,336 292,322 256,272', { hatch: 7, dots: 0.4, sh: 0.19 })
    pen.plate(IVORY, '244,216 452,218 440,250 252,248', { w: 7, hatch: 3, dots: 0.5 })
    pen.plate(IVORY, '264,280 424,280 404,308 282,310', { w: 7, hatch: 3, dots: 0.5 })
    pen.core(372, 256, 44)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(METAL, '296,180 416,176 408,206 312,208', { hatch: 3, dots: 0 })
    pen.visor('308,122 404,120 408,178 306,180')
    pen.ink('312,132 330,132 330,172 312,172', 4)
    pen.stroke('#FFFFFF', 346, 136, 388, 134, 6).stroke(INK, 366, 122, 366, 144, 6)
    pen.plate(near, '290,124 306,86 338,60 376,58 408,84 426,122', { hatch: 6, sh: 0.24 })
    pen.plate(IVORY, '336,62 378,60 392,120 326,122', { w: 6, hatch: 0, dots: 0.4 })
    pen.stroke(INK, 356, 58, 356, 34, 9).path(ENERGY.light, 'M347 32a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z', 6)
    pen.plate(near, '282,176 432,172 424,190 292,194', { w: 7, hatch: 0, dots: 0 })
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(near, '80,196 108,146 162,122 222,132 272,170 286,222 264,268 206,284 112,270 84,236', { hatch: 6, sh: 0.32 })
    pen.plate(IVORY, '96,166 124,138 254,154 278,186 176,178 86,200', { w: 7, hatch: 0, dots: 0.4 })
    pen.core(178, 224, 46)
  },
  punhoDireito: (pen, { near }) => {
    pen.plate(METAL, '276,330 330,320 330,440 278,434', { hatch: 3, dots: 0 })
    pen.plate(IVORY, '320,310 392,292 398,458 322,448', { hatch: 5, dots: 0.4 })
    pen.plate(near, '340,306 366,299 370,454 342,451', { w: 6, hatch: 2, dots: 0 })
    pen.visor('392,300 412,316 420,376 414,434 396,450 386,376', 7).stroke('#FFFFFF', 404, 328, 409, 362, 5)
    pen.plate(near, '112,342 162,314 276,318 292,350 288,412 270,436 166,430 106,390', { hatch: 7 })
    pen.plate(IVORY, '178,316 220,317 222,434 176,431', { w: 7, hatch: 3, dots: 0.4 })
    pen.slit(238, 360, 266, 361, 7).slit(238, 384, 266, 385, 7, ENERGY.deep).rivet(136, 372)
  },
}
