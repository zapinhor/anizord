import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'

/** Obra pesada: broca no lugar do punho, garra de escavadeira e escapamentos. */
export const perfurador: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '226,142 276,128 288,136 298,176 286,188 226,204', { hatch: 3, dots: 0 })
    pen.plate(near, '146,114 158,96 196,85 216,97 238,180 170,206', { hatch: 5 })
    pen.plate(PLATE, '160,118 196,106 208,114 210,138 174,152 164,142', { w: 7, hatch: 0, dots: 0 })
    pen.stroke(INK, 168, 126, 192, 119, 6).stroke(INK, 172, 138, 196, 131, 6)
    pen.plate(PLATE, '156,184 214,166 226,178 236,222 180,240 162,230', { hatch: 3, dots: 0 })
    pen.slit(200, 243, 232, 235, 7, ENERGY.base)
    pen.plate(near, '62,150 74,130 118,117 138,131 164,236 98,262 86,250', { hatch: 6 })
    pen.plate(PLATE, '76,154 116,142 130,150 132,176 90,192 80,178', { w: 7, hatch: 0, dots: 0 })
    pen.stroke(INK, 84, 160, 112, 152, 6).stroke(INK, 88, 174, 114, 166, 6)
    pen.plate(METAL, '102,260 162,246 172,266 170,284 112,300 102,284', { hatch: 2 })
    pen.slit(121, 299, 160, 289, 8)
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(METAL, '388,184 410,166 500,222 470,264 402,238', { hatch: 0 })
    pen.plate(far, '404,186 420,160 468,160 496,188 500,226 458,236 416,224', { hatch: 6 })
    pen.decal(438, 176)
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(far, '510,226 560,236 576,264 536,332 492,334 468,298', { hatch: 5 })
    pen.stroke(INK, 500, 247, 548, 272, 17).stroke(IVORY.base, 500, 247, 548, 272, 10)
    pen.plate(METAL, '484,292 504,288 518,300 510,322 486,322', { w: 7, hatch: 0, dots: 0 })
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '450,408 492,402 516,422 504,460 480,456 458,436', { hatch: 3 })
  },
  canelaDistante: (pen) => {
    farShinFrame(pen)
    farFoot(pen)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '234,328 298,336 326,366 284,406 216,384', { hatch: 5 })
    pen.slit(244, 356, 282, 356, 4, IVORY.base).slit(244, 370, 282, 371, 4, IVORY.base)
    pen.plate(near, '200,418 250,412 272,430 254,464 214,474', { hatch: 3 }).rivet(236, 431)
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '138,454 170,468 154,506 116,524 106,512', { hatch: 3 }).rivet(142, 488)
    pen.slit(150, 526, 176, 519, 7, ENERGY.deep)
    nearFoot(pen, paint)
    pen.joint(184, 441, 31)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '244,196 304,194 368,222 434,196 458,212 442,246 412,300 366,336 298,322 274,306 268,272 246,262', { hatch: 7, dots: 0.5, sh: 0.19 })
    pen.plate(IVORY, '246,240 302,240 348,256 352,284 330,290 300,278 248,266', { hatch: 0, dots: 0.6 })
    pen.slit(326, 304, 368, 304, 4, IVORY.base).slit(326, 317, 368, 317, 4, IVORY.base)
    pen.rivet(293, 296).core(376, 260, 36)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(near, '268,60 286,70 322,116 302,136', { hatch: 0 })
    pen.plate(IVORY, '306,142 330,132 352,148 362,190 338,204 306,188', { hatch: 4 })
    pen.ink('350,142 420,138 422,160 404,192 388,206 364,194 356,176')
    pen.plate(IVORY, '370,172 400,168 396,192 386,202 372,192', { w: 6, hatch: 0 }).stroke(INK, 380, 184, 380, 192, 4).stroke(INK, 391, 180, 391, 188, 4)
    pen.visor('350,142 366,148 384,141 418,139 410,164 384,165 364,173 356,164')
    pen.stroke('#FFFFFF', 364, 152, 400, 148, 5)
    pen.plate(near, '302,120 328,92 374,92 406,106 430,132 384,130 366,140 350,132 330,138 308,130', { hatch: 5, sh: 0.22 })
    pen.flat(CREAM, '336,96 352,96 380,116 392,128 376,132 368,116')
    pen.plate(near, '248,80 280,96 316,146 294,154', { hatch: 4 }).stroke(IVORY.light, 276, 104, 298, 134, 4)
    pen.core(308, 160, 23)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(near, '87,180 139,130 231,142 278,178 286,230 266,274 200,280 84,248', { hatch: 6, sh: 0.36 })
    pen.plate(IVORY, '139,128 231,141 250,162 168,178 104,208 87,178', { hatch: 0, dots: 0.5, sh: 0.12 })
    pen.plate(near, '95,212 160,188 228,190 250,216 242,250 204,278 95,260', { hatch: 6, sh: 0.32 })
    pen.decal(236, 174).rivet(225, 208).rivet(105, 237).nick(106, 226).core(169, 228, 45)
  },
  punhoDireito: (pen, { near }) => {
    pen.plate(IVORY, '392,366 446,386 392,404', { hatch: 0, dots: 0, sh: 0.4 })
    pen.plate(PLATE, '362,354 398,362 396,410 358,420', { hatch: 0, dots: 0, hi: 0.3, sh: 0.4 })
    pen.plate(IVORY, '328,342 368,350 364,422 322,434', { hatch: 0, dots: 0, hi: 0.3, sh: 0.35 })
    pen.plate(PLATE, '292,332 334,338 328,438 290,444', { hatch: 2, dots: 0, hi: 0.3, sh: 0.35 })
    pen.plate(IVORY, '236,322 274,324 304,346 298,424 252,448 232,430', { hatch: 4 })
    pen.plate(METAL, '110,378 236,424 250,448 168,432 112,404', { hatch: 0, sh: 0.5 })
    pen.plate(near, '118,346 166,318 236,322 266,354 254,406 238,430 170,426 108,386', { hatch: 7 })
    pen.ink('148,346 232,350 222,386 156,382', 6)
    pen.stroke(ENERGY.light, 167, 368, 174, 354, 9).stroke(ENERGY.light, 188, 368, 195, 354, 9).stroke(ENERGY.deep, 209, 368, 216, 354, 9)
    pen.stroke(STEEL, 158, 378, 212, 381, 5).stroke(IVORY.light, 168, 325, 224, 328, 4)
    pen.rivet(134, 378).nick(120, 368)
  },
}
