import { disc } from '../geometry'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'
import type { Pen } from '../pen'
import { rod, type WeaponArt } from './types'

/** Haste que sai da mochila. */
const mast = (pen: Pen) => pen.plate(METAL, '-26,20 -18,-64 18,-64 26,20', { hatch: 4 }).joint(0, -66, 25)

/** Armas das costas. */
export const BACKS = {
  torreta: {
    muzzle: [214, -104],
    layers: [
      { move: 'fixa', draw: mast },
      { move: 'coice', draw: (pen, { near }) => {
        pen.plate(PLATE, rod(52, 206, 9, -118), { hatch: 0, dots: 0 }).plate(PLATE, rod(52, 206, 9, -92), { hatch: 0, dots: 0 }).plate(METAL, '188,-132 212,-132 212,-78 188,-78', { hatch: 0 })
        pen.plate(near, '-64,-126 -40,-146 46,-146 70,-124 70,-84 44,-66 -52,-66 -64,-82', { hatch: 7 }).visor('4,-126 50,-126 56,-106 4,-106', 7).rivet(-42, -86)
      } },
    ],
  },
  moinho: {
    front: true,
    muzzle: [300, 0],
    layers: [{ move: 'volta', draw: (pen, { near }) => {
      pen.plate(PLATE, '-120,-22 210,-15 210,15 -120,22', { hatch: 4 })
      pen.plate(METAL, '-176,-48 -112,-54 -100,-30 -100,30 -112,54 -176,48', { hatch: 5 })
      pen.plate(IVORY, '180,-24 306,-74 342,-30 334,46 276,58 190,24', { hatch: 7 }).plate(near, '150,-32 232,-38 252,-14 244,28 156,32', { hatch: 5 })
      pen.stroke(STEEL, 296, -58, 322, 36, 6).joint(0, 0, 40)
    } }],
  },
  fumaca: {
    muzzle: [20, -150],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(METAL, '-60,20 -54,-24 60,-24 64,20', { hatch: 3 })
      pen.plate(near, '-56,-20 -56,-104 -40,-118 -14,-118 0,-104 0,-20', { hatch: 6 }).plate(near, '8,-20 8,-124 24,-140 50,-140 64,-124 64,-20', { hatch: 6 })
      pen.plate(PLATE, '-46,-116 -42,-134 -14,-134 -10,-116', { hatch: 0 }).plate(PLATE, '18,-138 22,-156 52,-156 56,-138', { hatch: 0 })
      pen.slit(-42, -66, -14, -66, 8, CREAM).slit(22, -74, 50, -74, 8, CREAM)
    } }],
  },
  misseis: {
    muzzle: [96, -146],
    layers: [
      { move: 'fixa', draw: mast },
      { move: 'coice', draw: (pen, { near }) => {
        for (const [x, y] of [[62, -190], [84, -156], [106, -122]] as const) pen.plate(IVORY, `${x - 30},${y - 4} ${x + 6},${y - 26} ${x + 40},${y - 32} ${x + 26},${y} ${x - 14},${y + 26}`, { hatch: 0, dots: 0.4, w: 7 })
        pen.plate(near, '-88,-92 38,-188 104,-96 -20,-8', { hatch: 7 }).stroke(INK, -40, -84, 46, -148, 6).stroke(INK, -22, -58, 66, -122, 6)
      } },
    ],
  },
  morteiro: {
    muzzle: [84, -186],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(METAL, '-70,20 -58,-20 44,-20 58,20', { hatch: 4 })
      pen.plate(near, '-62,-26 26,-172 88,-136 8,14 -40,14', { hatch: 7 }).plate(PLATE, '8,-172 28,-204 122,-150 104,-118', { hatch: 4 })
      pen.path(INK, 'M34 -198L116 -150L108 -140L28 -188Z').joint(-16, -14, 26)
    } }],
  },
  gerador: {
    muzzle: [40, -110],
    layers: [
      { move: 'fixa', draw: (pen, { near }) => {
        mast(pen)
        pen.plate(near, '-58,-134 -22,-172 42,-172 78,-134 78,-88 42,-50 -22,-50 -58,-88', { hatch: 7 })
        pen.core(10, -111, 46)
      } },
      { move: 'gira', pivot: [10, -111], draw: (pen) => {
        for (const [x, y] of [[10, -191], [10, -31], [90, -111], [-70, -111]] as const) pen.path(INK, disc(x, y, 14)).path(ENERGY.light, disc(x, y, 8))
      } },
    ],
  },
  reparo: {
    muzzle: [100, -84],
    layers: [
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(near, '-68,20 -68,-66 -54,-80 38,-80 52,-66 52,20', { hatch: 6 })
        pen.plate(IVORY, '-22,-64 6,-64 6,-44 26,-44 26,-16 6,-16 6,4 -22,4 -22,-16 -42,-16 -42,-44 -22,-44', { hatch: 0, dots: 0, w: 7 })
      } },
      { move: 'coice', draw: (pen) => {
        pen.stroke(INK, 24, -84, 58, -150, 30).stroke(STEEL, 24, -84, 58, -150, 16).stroke(INK, 58, -150, 128, -130, 26).stroke(STEEL, 58, -150, 128, -130, 13)
        pen.joint(58, -150, 20).plate(IVORY, '118,-154 160,-166 148,-140 162,-122 156,-100 118,-112', { hatch: 2 })
      } },
    ],
  },
  drone: {
    muzzle: [92, -168],
    layers: [
      { move: 'voa', draw: (pen, { near }) => {
        pen.plate(PLATE, rod(30, 96, 8, -168), { hatch: 0, dots: 0 })
        pen.plate(near, '-62,-196 -34,-214 38,-214 62,-192 50,-158 20,-144 -40,-144 -62,-164', { hatch: 6 }).visor('6,-198 44,-198 48,-180 6,-180', 7)
        pen.plate(METAL, rod(-8, 8, 12, -222), { hatch: 0 })
      } },
      { move: 'fura', pivot: [0, -238], draw: (pen) => pen.plate(IVORY, '-94,-246 0,-236 94,-232 94,-226 0,-240 -94,-238', { w: 6, hatch: 0, dots: 0 }) },
    ],
  },
  bobina: {
    muzzle: [0, -176],
    layers: [{ move: 'fixa', draw: (pen, { near }) => {
      pen.plate(METAL, '-58,20 -46,-16 46,-16 58,20', { hatch: 4 }).plate(PLATE, rod(-14, 14, 66, -84), { hatch: 0 })
      for (const [y, r] of [[-30, 52], [-62, 44], [-94, 36], [-126, 28]] as const) pen.path(INK, disc(0, y, r + 6, 19)).path(near.base, disc(0, y, r, 13)).path(near.light, disc(-r * 0.2, y - 5, r * 0.6, 4))
      pen.core(0, -170, 34)
    } }],
  },
  sino: {
    muzzle: [30, -90],
    layers: [
      { move: 'fixa', draw: (pen) => {
        pen.plate(METAL, '-84,20 -78,-20 80,-20 86,20', { hatch: 3 })
        pen.stroke(INK, -66, -10, -66, -186, 24).stroke(STEEL, -66, -10, -66, -186, 11).stroke(INK, 70, -10, 70, -186, 24).stroke(STEEL, 70, -10, 70, -186, 11)
        pen.plate(PLATE, '-86,-206 90,-206 90,-180 -86,-180', { hatch: 3 })
      } },
      { move: 'bate', pivot: [2, -184], draw: (pen, { near }) => {
        pen.path(INK, disc(2, -46, 15)).path(STEEL, disc(2, -46, 9))
        pen.plate(near, '-22,-178 26,-178 40,-144 48,-88 66,-62 -62,-62 -44,-88 -36,-144', { hatch: 7 }).stroke(CREAM, -40, -82, 44, -82, 6)
      } },
    ],
  },
  satelite: {
    muzzle: [20, -170],
    layers: [
      { move: 'fixa', draw: mast },
      { move: 'coice', draw: (pen, { near }) => {
        pen.plate(near, '-104,-172 100,-116 86,-84 44,-62 -10,-58 -64,-86 -100,-132', { hatch: 7 })
        pen.path(INK, 'M-108 -178Q0 -178 106 -112Q-2 -112 -108 -178Z').path(IVORY.base, 'M-90 -172Q0 -168 86 -118Q-6 -122 -90 -172Z')
        pen.stroke(INK, 0, -142, 36, -204, 16).stroke(STEEL, 0, -142, 36, -204, 7).core(38, -206, 20)
      } },
    ],
  },
} as const satisfies Readonly<Record<string, WeaponArt>>
