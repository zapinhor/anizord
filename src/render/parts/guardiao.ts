import { farElbow, farFist, farFoot, farShinFrame, farThigh, hip, nearElbow, nearFist, nearFoot, nearShinFrame, nearThighFrame, neck, shoulderVoid, spine, type SetArt } from '../frame'
import { CREAM, ENERGY, INK, IVORY, IVORY_FAR, METAL, PLATE } from '../palette'

/** Porta de cofre: placas largas, elmo fechado e escudo no antebraço distante. */
export const guardiao: SetArt = {
  dorsal: (pen, { near }) => {
    pen.plate(PLATE, '190,120 296,140 290,196 200,230', { hatch: 0, dots: 0 })
    pen.plate(near, '64,112 96,84 214,92 236,118 226,262 176,292 86,274 60,232', { hatch: 6 })
    pen.plate(IVORY, '82,120 104,104 202,110 216,126 212,152 78,148', { w: 7, hatch: 3, dots: 0.4 })
    pen.rivet(80, 232).rivet(82, 170)
  },
  ombroEsquerdo: (pen, { far }) => {
    farElbow(pen)
    pen.plate(METAL, '388,184 410,166 500,222 470,264 402,238', { hatch: 0 })
    pen.plate(far, '400,176 424,148 476,150 508,182 506,226 456,238 408,222', { hatch: 6 })
    pen.plate(IVORY_FAR, '400,176 424,148 476,150 508,182 466,176 430,178', { w: 7, hatch: 0, dots: 0 })
  },
  punhoEsquerdo: (pen, { far }) => {
    farFist(pen)
    pen.plate(IVORY_FAR, '470,232 540,214 600,238 602,312 546,376 482,338 462,290', { hatch: 6 })
    pen.plate(far, '484,244 540,230 586,248 588,306 545,354 494,326 478,288', { w: 7, hatch: 6 })
    pen.stroke(INK, 538, 236, 543, 346, 7).core(538, 284, 27)
  },
  coxaDistante: (pen, { far }) => {
    farThigh(pen)
    pen.plate(far, '444,400 498,392 522,418 512,466 474,462 450,440', { hatch: 3 })
  },
  canelaDistante: (pen, { far }) => {
    farShinFrame(pen)
    pen.plate(far, '452,456 498,452 504,520 458,526', { hatch: 3 })
    farFoot(pen)
    pen.joint(434, 441, 27)
  },
  coxaProxima: (pen, { near }) => {
    nearThighFrame(pen)
    pen.plate(near, '228,322 300,330 332,366 292,412 204,392 206,358', { hatch: 5 })
    pen.plate(IVORY, '228,322 300,330 318,352 218,344', { w: 7, hatch: 0, dots: 0 })
    pen.plate(near, '200,412 256,408 278,430 256,470 214,478', { hatch: 3 })
  },
  canelaProxima: (pen, paint) => {
    nearShinFrame(pen)
    pen.plate(paint.near, '128,448 188,466 206,482 178,548 100,536 98,508', { hatch: 6 })
    pen.plate(IVORY, '120,462 170,476 158,504 106,494', { w: 6, hatch: 0, dots: 0 })
    pen.slit(128, 518, 162, 524, 7, ENERGY.deep)
    nearFoot(pen, paint)
    pen.joint(184, 441, 33)
  },
  quadril: hip,
  tronco: (pen, { near }) => {
    spine(pen)
    pen.plate(near, '240,192 306,186 364,200 436,190 464,212 454,254 412,306 362,342 290,326 262,300 246,262', { hatch: 7, dots: 0.45, sh: 0.18 })
    pen.plate(IVORY, '254,204 330,200 336,232 262,240', { w: 7, hatch: 0, dots: 0.5 })
    pen.stroke(INK, 262, 268, 344, 268, 6).stroke(INK, 276, 296, 342, 296, 6).rivet(280, 281).rivet(302, 311)
    pen.core(376, 262, 42).stroke(INK, 376, 224, 376, 236, 7).stroke(INK, 376, 288, 376, 300, 7).stroke(INK, 338, 262, 350, 262, 7).stroke(INK, 402, 262, 414, 262, 7)
  },
  cabeca: (pen, { near }) => {
    neck(pen)
    pen.plate(near, '290,132 412,128 418,176 398,212 344,212 302,190', { hatch: 6 })
    pen.plate(near, '288,140 294,104 330,82 380,80 414,104 424,136 360,144', { hatch: 5, sh: 0.2 })
    pen.plate(IVORY, '316,92 300,58 330,42 392,52 412,82 380,78 340,82', { hatch: 4, dots: 0.4 })
    pen.visor('342,142 424,132 418,160 352,166')
    pen.stroke('#FFFFFF', 360, 150, 402, 145, 5)
    pen.plate(IVORY, '356,170 408,164 398,204 362,204', { w: 6, hatch: 0, dots: 0 })
    pen.stroke(INK, 370, 178, 371, 198, 5).stroke(INK, 383, 176, 383, 198, 5).stroke(INK, 395, 175, 393, 196, 5)
    pen.core(314, 162, 20)
  },
  ombroDireito: (pen, { near }) => {
    nearElbow(pen)
    shoulderVoid(pen)
    pen.plate(IVORY, '70,176 122,114 236,122 290,172 296,206 60,214', { hatch: 0, dots: 0.4 })
    pen.plate(near, '74,206 130,152 230,154 288,200 292,244 262,284 100,276 66,248', { hatch: 7, sh: 0.3 })
    pen.flat(CREAM, '150,176 172,166 194,176 194,210 172,236 150,210').line(INK, 'M150 176L172 166L194 176L194 210L172 236L150 210Z', 7)
    pen.stroke(INK, 172, 176, 172, 226, 5).stroke(INK, 156, 194, 188, 194, 5)
    pen.rivet(98, 232).rivet(262, 218).rivet(240, 178).nick(92, 212)
  },
  punhoDireito: (pen, { near }) => {
    nearFist(pen)
    pen.plate(IVORY, '232,308 290,316 312,342 308,434 256,460 226,436', { hatch: 4 })
    pen.plate(METAL, '104,380 236,430 250,452 160,438 104,406', { hatch: 0, sh: 0.5 })
    pen.plate(near, '100,340 146,306 240,308 276,346 262,414 240,440 156,434 96,390', { hatch: 7 })
    pen.ink('140,346 236,350 230,388 144,382', 6)
    pen.stroke(ENERGY.light, 156, 358, 156, 372, 9).stroke(ENERGY.light, 178, 359, 178, 373, 9).stroke(ENERGY.deep, 200, 360, 200, 374, 9)
    pen.rivet(122, 356).rivet(126, 390).stroke(IVORY.light, 152, 316, 226, 318, 4)
  },
}
