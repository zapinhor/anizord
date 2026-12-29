import { disc } from '../geometry'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'
import { rod, type WeaponArt } from './types'

/** Armas de mão que atiram. */
export const GUNS = {
  metralhadora: {
    muzzle: [236, -4],
    layers: [
      { move: 'coice', draw: (pen, { near }) => {
        for (const y of [-20, -4, 12]) pen.plate(PLATE, rod(96, 226, 6, y), { w: 6, hatch: 0, dots: 0 })
        pen.plate(METAL, '206,-32 228,-32 228,24 206,24', { hatch: 0 }).plate(METAL, '136,-32 152,-32 152,24 136,24', { hatch: 0 })
        pen.plate(near, '-6,-34 96,-42 112,-28 112,24 96,34 -6,28', { hatch: 6 }).slit(30, -10, 78, -12, 8)
      } },
      { move: 'coice', draw: (pen) => {
        pen.plate(PLATE, '34,30 76,30 92,84 50,92', { hatch: 3 })
        for (const y of [46, 60, 74]) pen.stroke('#FFC01C', 50, y, 76, y - 2, 6)
      } },
    ],
  },
  escopeta: {
    muzzle: [214, -4],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(PLATE, '84,-32 206,-34 206,-2 84,0', { hatch: 3, dots: 0 }).plate(PLATE, '84,0 206,-2 206,28 84,28', { hatch: 4, dots: 0 })
      pen.path(INK, disc(206, -18, 9, 15)).path(INK, disc(206, 13, 9, 15))
      pen.plate(near, '104,20 164,20 158,50 110,50', { hatch: 3 }).plate(near, '-10,-40 86,-44 98,-28 98,32 80,40 -10,32', { hatch: 6 })
      pen.stroke(CREAM, 18, -16, 70, -18, 6)
    } }],
  },
  lancaChamas: {
    muzzle: [212, 0],
    layers: [
      { move: 'coice', draw: (pen, { near }) => {
        pen.path(INK, disc(44, 52, 50, 32)).path(near.base, disc(44, 52, 43, 25)).path(near.light, disc(34, 43, 24, 9)).stroke(INK, 44, 28, 44, 76, 6)
        pen.plate(METAL, '-6,-26 120,-26 132,-14 132,14 120,24 -6,24', { hatch: 4 })
        pen.plate(near, '28,-38 90,-40 100,-24 28,-20', { hatch: 2 }).plate(PLATE, '128,-16 186,-28 206,-28 206,28 186,28 128,16', { hatch: 4 })
      } },
      { move: 'chama', pivot: [206, 0], draw: (pen) => pen.path('#FF5924', 'M206 -14Q240 -20 256 0Q240 18 206 14Z', 5).path('#FFE672', 'M208 -6Q226 -8 236 0Q226 7 208 6Z') },
    ],
  },
  bumerangue: {
    muzzle: [90, -10],
    layers: [
      { move: 'sai', pivot: [92, 0], draw: (pen, { near }) => {
        pen.plate(near, '22,-88 62,-104 128,-28 136,0 128,28 62,104 22,88 74,0', { hatch: 7 })
        pen.plate(IVORY, '22,-88 62,-104 72,-92 38,-66', { hatch: 0, dots: 0 }).plate(IVORY, '22,88 62,104 72,92 38,66', { hatch: 0, dots: 0 }).core(100, 0, 18)
      } },
    ],
  },
  canhaoLaser: {
    muzzle: [250, -4],
    layers: [{ move: 'coice', draw: (pen, { near }) => {
      pen.plate(METAL, '92,-34 214,-26 214,18 92,28', { hatch: 5 })
      for (const x of [116, 148, 180]) pen.plate(near, `${x},-46 ${x + 18},-44 ${x + 18},36 ${x},40`, { hatch: 0, dots: 0.4, w: 7 })
      pen.plate(IVORY, '210,-44 242,-52 250,-30 250,22 242,42 210,36', { hatch: 3 }).path(ENERGY.light, disc(246, -4, 9, 20), 5)
      pen.plate(near, '-14,-50 76,-58 100,-40 100,34 76,50 -14,42', { hatch: 7 }).core(44, -6, 27)
    } }],
  },
  arpao: {
    muzzle: [200, 0],
    layers: [
      { move: 'sai', pivot: [180, 0], draw: (pen) => {
        pen.plate(PLATE, rod(70, 196, 8), { hatch: 0, dots: 0 })
        pen.plate(IVORY, '186,-34 262,0 186,34 204,8 204,-8', { hatch: 3 })
      } },
      { move: 'coice', draw: (pen, { near }) => {
        pen.plate(near, '-10,-34 96,-38 126,-22 126,22 96,38 -10,32', { hatch: 6 }).joint(34, 34, 28)
        pen.stroke(CREAM, 40, -10, 96, -10, 6)
      } },
    ],
  },
  punhoFoguete: {
    muzzle: [130, 0],
    layers: [
      { move: 'coice', draw: (pen) => pen.plate(METAL, '-10,-40 52,-46 60,-30 60,30 52,46 -10,40', { hatch: 4 }) },
      { move: 'sai', pivot: [130, 0], draw: (pen, { near }) => {
        pen.plate(near, '58,-54 122,-62 134,-48 134,48 122,62 58,54', { hatch: 6 }).plate(IVORY, '132,-58 196,-62 218,-40 218,38 196,58 132,54', { hatch: 6 })
        for (const y of [-32, -4, 24]) pen.stroke(INK, 172, y, 216, y, 7)
        pen.plate(PLATE, '128,30 168,34 176,58 150,72 126,62', { hatch: 2 }).slit(80, 0, 112, 0, 10, '#FFC01C')
      } },
    ],
  },
  punho: {
    muzzle: [80, 0],
    layers: [{ move: 'estoca', draw: (pen) => {
      pen.path(INK, disc(8, 0, 12)).path(STEEL, disc(8, 0, 7))
    } }],
  },
} as const satisfies Readonly<Record<string, WeaponArt>>
