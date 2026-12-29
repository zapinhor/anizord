import type { SlotId } from '@/data/slots'
import { INK, IVORY, IVORY_FAR, METAL, PLATE, STEEL, type Paint } from './palette'
import type { Pen } from './pen'

/**
 * Molde comum a todos os sets: quadro de 640 x 640, pose de guarda em três
 * quartos, voltada para a direita. Todas as camadas se sobrepõem em (0, 0).
 */
export const FRAME = 640

/** Pedaços que se mexem em separado na luta, com o eixo de giro de cada um. */
export const JOINTS = {
  dorsal: [228, 223],
  ombroEsquerdo: [425, 222],
  punhoEsquerdo: [480, 328],
  coxaDistante: [352, 366],
  canelaDistante: [434, 441],
  quadril: [320, 352],
  coxaProxima: [280, 366],
  canelaProxima: [184, 441],
  tronco: [320, 352],
  cabeca: [339, 206],
  ombroDireito: [169, 227],
  punhoDireito: [112, 352],
} as const satisfies Record<string, readonly [number, number]>

export type JointId = keyof typeof JOINTS

/** Ordem de desenho, de trás para a frente. A mochila dorsal faz parte do tronco. */
export const LAYERS: readonly { readonly slot: SlotId; readonly joint: JointId }[] = [
  { slot: 'tronco', joint: 'dorsal' },
  { slot: 'bracoEsquerdo', joint: 'ombroEsquerdo' },
  { slot: 'bracoEsquerdo', joint: 'punhoEsquerdo' },
  { slot: 'pernas', joint: 'coxaDistante' },
  { slot: 'pernas', joint: 'canelaDistante' },
  { slot: 'pernas', joint: 'coxaProxima' },
  { slot: 'pernas', joint: 'canelaProxima' },
  { slot: 'pernas', joint: 'quadril' },
  { slot: 'tronco', joint: 'tronco' },
  { slot: 'cabeca', joint: 'cabeca' },
  { slot: 'bracoDireito', joint: 'ombroDireito' },
  { slot: 'bracoDireito', joint: 'punhoDireito' },
]

export type Draw = (pen: Pen, paint: Paint) => void
export type SetArt = Readonly<Record<JointId, Draw>>

const SMALL = { w: 7, dots: 0.35, hatch: 2 } as const

export function neck(pen: Pen): void {
  pen.plate(PLATE, '312,186 380,192 380,214 370,224 320,224 312,214', { hi: 0, sh: 0.5, hatch: 2 })
}

/** Cintura, costas e gola, iguais em todo tronco. */
export function spine(pen: Pen): void {
  pen.plate(METAL, '246,286 396,292 396,356 378,372 264,372 246,354', { hi: 0, sh: 0.4, hatch: 6 })
  pen.stroke(STEEL, 302, 340, 366, 341, 5)
  pen.plate(METAL, '210,204 276,176 350,190 404,184 458,208 462,236 448,272 404,316 300,322 224,288', { hi: 0.12, sh: 0.4, hatch: 0 })
}

/** Braço de cima e cotovelo do lado próximo. */
export function nearElbow(pen: Pen): void {
  pen.plate(METAL, '112,272 214,272 212,308 150,334 96,312', { hi: 0, sh: 0.5, hatch: 0 })
  pen.joint(112, 352, 41)
}

export function shoulderVoid(pen: Pen): void {
  pen.ink('106,250 268,250 262,290 210,310 112,284')
}

export function nearFist(pen: Pen): void {
  pen.ink('290,350 350,340 378,372 366,434 296,428')
  pen.plate(METAL, '298,384 328,384 326,418 296,414', SMALL)
  pen.plate(PLATE, '306,342 348,337 356,358 340,378 306,380', { ...SMALL, hi: 0.15 })
  pen.plate(METAL, '356,350 384,354 379,378 346,378', { ...SMALL, dots: 0 })
  pen.plate(METAL, '336,386 377,384 370,407 332,406', { ...SMALL, dots: 0 })
  pen.plate(METAL, '333,413 369,413 365,435 330,431', { ...SMALL, dots: 0 })
}

/** Braço de cima e cotovelo do lado distante. */
export function farElbow(pen: Pen): void {
  pen.stroke(INK, 412, 232, 480, 326, 50).stroke(STEEL, 418, 242, 470, 318, 17).stroke(IVORY.base, 432, 250, 470, 306, 6)
}

export function farFist(pen: Pen): void {
  pen.path(INK, 'M448 328a32 32 0 1 0 64 0a32 32 0 1 0 -64 0Z')
  pen.plate(METAL, '550,196 580,212 572,244 536,232', SMALL)
  pen.plate(METAL, '548,154 568,164 562,200 538,184', { ...SMALL, dots: 0 })
  pen.plate(METAL, '566,168 588,178 580,212 556,202', { ...SMALL, dots: 0 })
  pen.plate(METAL, '586,182 606,196 592,232 574,214', { ...SMALL, dots: 0 })
  pen.plate(PLATE, '530,171 550,176 548,210 524,222 513,198', { ...SMALL, sh: 0.35 })
}

export function farThigh(pen: Pen): void {
  pen.ink('352,346 404,346 506,412 462,462 402,444 346,404')
  pen.plate(METAL, '404,358 450,386 434,414 402,408 384,384', { hatch: 3, dots: 0.5 })
  pen.plate(METAL, '358,392 392,404 420,420 408,436 354,404', { w: 6, hatch: 0, dots: 0.6 })
}

export function farShinFrame(pen: Pen): void {
  pen.plate(METAL, '408,462 460,456 454,514 394,526', { hi: 0.1, hatch: 0, dots: 0.6 })
  pen.plate(IVORY_FAR, '462,460 490,456 491,526 456,520', { hi: 0.12, hatch: 3 })
  pen.stroke(INK, 420, 497, 446, 497, 11).stroke('#00C2C6', 420, 497, 446, 497, 6)
}

export function nearThighFrame(pen: Pen): void {
  pen.ink('250,346 330,366 316,402 262,460 200,470 176,430')
  pen.plate(IVORY, '208,388 286,406 322,384 262,440 186,424', { hatch: 5, dots: 0.55 })
}

/** Panturrilha e canela próximas, por baixo da blindagem do set. */
export function nearShinFrame(pen: Pen): void {
  pen.ink('176,462 236,474 214,536 196,550 116,546 106,520')
  pen.plate(IVORY, '168,470 214,476 194,540 128,548 112,526 152,508', { hatch: 5, dots: 0.4 })
  pen.stroke(INK, 182, 482, 171, 506, 5)
}

export interface FootOptions {
  /** Cor da ponta do pé. */
  readonly toe?: Parameters<Pen['plate']>[0]
}

export function nearFoot(pen: Pen, paint: Paint, { toe = paint.near }: FootOptions = {}): void {
  pen.ink('124,540 210,540 226,560 150,578 124,574')
  pen.plate(METAL, '112,540 146,552 146,574 112,570', SMALL)
  pen.plate(IVORY, '202,540 226,546 206,562 176,566', SMALL)
  pen.plate(toe, '150,574 206,566 238,544 256,548 274,564 270,576 152,578', { hi: 0, sh: 0.6, hatch: 6 })
  pen.ink('121,574 272,574 270,580 262,587 130,587 121,580', 7).stroke(STEEL, 132, 579, 184, 578, 4)
}

export function farFoot(pen: Pen): void {
  pen.plate(PLATE, '398,522 452,512 462,524 442,556 404,556', { ...SMALL, hi: 0.2 })
  pen.ink('452,524 498,528 526,534 544,554 538,562 446,560')
  pen.plate(PLATE, '462,522 494,526 506,536 484,548 450,552', { ...SMALL, hi: 0.15 })
  pen.plate(METAL, '384,532 410,528 412,560 384,558', SMALL)
  pen.ink('390,562 541,560 541,568 534,575 400,575 390,568', 7).stroke(STEEL, 400, 568, 452, 567, 4)
}

/** Bacia próxima, com janela de metal. */
export function hip(pen: Pen, { near }: Paint): void {
  pen.plate(near, '318,350 386,342 402,362 388,396 342,400 324,380', { hatch: 4 })
  pen.plate(PLATE, '342,354 376,352 380,366 372,378 344,378', { w: 7, dots: 0, hatch: 0, sh: 0.45 })
}
