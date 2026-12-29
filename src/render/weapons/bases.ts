import { disc } from '../geometry'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'
import type { Pen } from '../pen'
import { gear, moved, type WeaponArt } from './types'

const coil = (pen: Pen, x: number, color: string) => {
  const path = `M${x - 34} 4L${x + 34} 14L${x - 34} 26L${x + 34} 38L${x - 34} 50L${x + 34} 60`
  pen.line(INK, path, 17).line(color, path, 9)
  pen.plate(PLATE, moved('-46,-8 46,-8 46,6 -46,6', x, 0), { hatch: 0, dots: 0, w: 6 })
}

/** Armas da base, junto dos pés. */
export const BASES = {
  turbina: {
    muzzle: [-220, -88],
    layers: [
      { move: 'chama', pivot: [-214, -92], draw: (pen) => pen.path('#FF5924', 'M-210 -122Q-270 -118 -318 -90Q-270 -66 -210 -62Z', 7).path('#FFE672', 'M-210 -108Q-248 -104 -276 -91Q-248 -80 -210 -76Z') },
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(METAL, '-228,-128 -196,-120 -196,-62 -228,-54', { hatch: 3 })
        pen.plate(near, '-202,-132 -110,-126 -72,-104 -72,-78 -110,-58 -202,-52', { hatch: 7 }).slit(-170, -92, -112, -92, 9).plate(PLATE, '-168,-132 -128,-162 -112,-128', { hatch: 0 })
      } },
    ],
  },
  rampa: {
    muzzle: [270, -30],
    layers: [
      { move: 'fixa', draw: (pen) => pen.plate(METAL, '130,-52 206,-52 206,0 130,0', { hatch: 4 }).joint(160, -26, 22) },
      { move: 'bate', pivot: [160, -26], draw: (pen, { near }) => {
        pen.plate(near, '150,-78 188,-88 356,-8 356,2 176,2', { hatch: 8 }).stroke(CREAM, 204, -58, 312, -10, 7).plate(IVORY, '318,-26 372,0 312,3', { hatch: 0, dots: 0 })
      } },
    ],
  },
  serraDeChao: {
    muzzle: [240, -30],
    layers: [
      { move: 'gira', pivot: [252, -36], draw: (pen) => pen.plate(IVORY, gear(252, -36, 54, 12), { hatch: 4 }).stroke(STEEL, 226, -58, 278, -14, 6).joint(252, -36, 17) },
      { move: 'gira', pivot: [176, -30], draw: (pen) => pen.plate(IVORY, gear(176, -30, 44, 11), { hatch: 3 }).joint(176, -30, 15) },
      { move: 'fixa', draw: (pen, { near }) => pen.plate(near, '112,-72 188,-86 270,-78 290,-56 252,-52 196,-50 128,-38 112,-46', { hatch: 5 }).rivet(150, -62) },
    ],
  },
  plataforma: {
    muzzle: [300, -10],
    layers: [
      { move: 'varre', draw: (pen, { near }) => {
        pen.plate(PLATE, '-300,-18 300,-18 300,0 -300,0', { hatch: 5 })
        pen.plate(near, '196,-36 334,-24 360,-6 334,8 196,8', { hatch: 5 }).plate(near, '-196,-36 -334,-24 -360,-6 -334,8 -196,8', { hatch: 5 })
      } },
      { move: 'fixa', draw: (pen) => {
        pen.plate(METAL, '-150,-24 150,-24 184,-2 184,10 -184,10 -184,-2', { hatch: 6 })
        for (const x of [-120, -40, 40, 120]) pen.path(INK, disc(x, -6, 9)).path(ENERGY.light, disc(x, -6, 5))
      } },
    ],
  },
  mina: {
    muzzle: [230, -14],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(near, '110,-84 184,-90 206,-68 206,-14 110,-14', { hatch: 6 }).ink('182,-40 212,-40 212,-10 182,-10', 6)
      pen.plate(METAL, '196,-18 262,-18 270,0 188,0', { hatch: 3 }).path(INK, disc(229, -22, 13)).path('#FF5924', disc(229, -22, 7))
      for (const x of [128, 150]) pen.path(INK, disc(x, -58, 11)).path(CREAM, disc(x, -58, 5))
    } }],
  },
  ancora: {
    muzzle: [-190, -40],
    layers: [{ move: 'fixa', draw: (pen, { near }) => {
      for (const [x, y] of [[-96, -116], [-124, -124], [-152, -130]] as const) pen.path(INK, disc(x, y, 17, 12)).path(STEEL, disc(x, y, 10, 6))
      pen.path(INK, disc(-184, -136, 22)).path(STEEL, disc(-184, -136, 14)).path(INK, disc(-184, -136, 7))
      pen.plate(PLATE, '-196,-120 -172,-120 -168,-6 -200,-6', { hatch: 3 }).plate(PLATE, '-226,-104 -142,-104 -142,-88 -226,-88', { hatch: 0 })
      pen.plate(near, '-264,-58 -242,-66 -226,-28 -184,-16 -142,-28 -126,-66 -104,-58 -118,-6 -184,18 -250,-6', { hatch: 7 })
    } }],
  },
  mola: {
    muzzle: [0, 0],
    layers: [{ move: 'mola', draw: (pen, { near }) => {
      coil(pen, 144, near.base)
      coil(pen, -128, near.light)
    } }],
  },
  gelo: {
    muzzle: [282, -52],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.path(INK, disc(142, -34, 40, 36)).path(near.base, disc(142, -34, 33, 29)).path(near.light, disc(134, -46, 17, 9))
      pen.plate(METAL, '166,-72 226,-68 226,-34 166,-26', { hatch: 3 }).plate(IVORY, '222,-78 272,-84 280,-74 280,-28 272,-20 222,-26', { hatch: 4 })
      pen.stroke('#FFFFFF', 128, -34, 156, -34, 6).stroke('#FFFFFF', 142, -48, 142, -20, 6).slit(236, -52, 262, -52, 8)
    } }],
  },
  ima: {
    muzzle: [270, -70],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(METAL, '112,-84 156,-84 156,-36 112,-30', { hatch: 3 })
      pen.plate(near, '264,-136 188,-136 146,-104 146,-34 188,-4 264,-4 264,-42 204,-42 188,-56 188,-84 204,-98 264,-98', { hatch: 8 })
      pen.plate(IVORY, '240,-138 278,-138 278,-96 240,-96', { hatch: 2 }).plate(IVORY, '240,-44 278,-44 278,-2 240,-2', { hatch: 2 })
    } }],
  },
  repulsor: {
    muzzle: [240, -60],
    layers: [
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(METAL, '108,-86 156,-92 156,-24 108,-18', { hatch: 3 })
        pen.plate(near, '148,-116 196,-130 220,-104 220,-16 196,6 148,-6', { hatch: 7 })
      } },
      { move: 'coice', draw: (pen, { near }) => {
        pen.plate(IVORY, '204,-134 238,-128 250,-60 238,8 204,14 216,-60', { hatch: 3 })
        for (const y of [-104, -60, -16]) pen.path(INK, disc(228, y, 13)).path(near.light, disc(228, y, 7))
      } },
    ],
  },
  marchaRe: {
    muzzle: [-160, -60],
    layers: [
      { move: 'gira', pivot: [-168, -44], draw: (pen) => pen.plate(METAL, gear(-168, -44, 58, 10, 0.18), { hatch: 4 }).path(INK, disc(-168, -44, 34)).path(IVORY.base, disc(-168, -44, 27)).joint(-168, -44, 16) },
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(near, '-130,-118 -76,-112 -72,-52 -128,-44 -160,-74', { hatch: 6 })
        pen.plate(IVORY, '-86,-98 -86,-66 -124,-82', { hatch: 0, dots: 0, w: 6 })
      } },
    ],
  },
} as const satisfies Readonly<Record<string, WeaponArt>>
